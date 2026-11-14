import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, motion, radius, sizes } from '@/theme';

import { Icon } from './icon';

const SLOP = 10;
const REMOVE_AT = 0.4;
const TOSS = 0.05;
const ARMED_SCALE = 1.25;

type Phase = 'idle' | 'leaving' | 'removing';

type SwipeRow = {
  drag: SharedValue<number>;
  remove?: () => void;
};

const SwipeRowContext = createContext<SwipeRow | null>(null);

export function useSwipeRow(): SwipeRow {
  const row = use(SwipeRowContext);
  if (!row) throw new Error('useSwipeRow is used outside SwipeToRemove.');
  return row;
}

export function MinusGlyph({ fill, bar }: { fill: string; bar: string }) {
  return (
    <View
      style={{
        width: sizes.minus,
        height: sizes.minus,
        borderRadius: sizes.minus / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: fill,
      }}>
      <View
        style={{
          width: sizes.minusBar.width,
          height: sizes.minusBar.height,
          borderRadius: sizes.minusBar.height / 2,
          backgroundColor: bar,
        }}
      />
    </View>
  );
}

export function SwipeToRemove({
  disabled,
  onRemove,
  onOpen,
  style,
  children,
}: {
  disabled?: boolean;
  onRemove: () => Promise<boolean>;
  onOpen?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { width: screenWidth } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const latestOnRemove = useRef(onRemove);
  const latestOnOpen = useRef(onOpen);
  const opens = onOpen !== undefined;
  const drag = useSharedValue(0);
  const glyphScale = useSharedValue(1);
  const rowHeight = useSharedValue(0);
  const shown = useSharedValue(1);
  const canSwipe = !disabled && phase === 'idle' && rowWidth > 0;
  const threshold = rowWidth * REMOVE_AT;
  const settle = { duration: motion.swipeSettle, dampingRatio: 1, reduceMotion: ReduceMotion.System };
  const collapse = { duration: motion.rowCollapse, easing: motion.outEasing, reduceMotion: ReduceMotion.System };

  useEffect(() => {
    latestOnRemove.current = onRemove;
    latestOnOpen.current = onOpen;
  });

  const open = () => latestOnOpen.current?.();

  const finish = async () => {
    if (await latestOnRemove.current()) return;
    setPhase('idle');
    shown.set(withTiming(1, collapse));
    drag.set(withSpring(0, settle));
  };

  const leave = () => {
    setPhase('leaving');
    shown.set(
      withTiming(0, collapse, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(finish);
      }),
    );
  };

  const flyOut = (velocity: number) => {
    'worklet';
    drag.set(
      withSpring(screenWidth, { ...settle, velocity }, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(leave);
      }),
    );
  };

  const pan = usePanGesture({
    enabled: canSwipe,
    activeOffsetX: [-SLOP, SLOP],
    failOffsetY: [-SLOP, SLOP],
    onUpdate: (event) => {
      'worklet';
      drag.set(Math.min(Math.max(event.translationX, opens ? -screenWidth : 0), screenWidth));
    },
    onDeactivate: (event) => {
      'worklet';
      const thrown = event.translationX + TOSS * event.velocityX;
      if (!event.canceled && thrown > threshold) {
        flyOut(event.velocityX);
        return;
      }
      if (!event.canceled && opens && thrown < -threshold) scheduleOnRN(open);
      drag.set(withSpring(0, { ...settle, velocity: event.velocityX }));
    },
  });

  useAnimatedReaction(
    () => Math.abs(drag.get()) >= threshold,
    (armed, before) => {
      if (before !== null && armed !== before) {
        glyphScale.set(withTiming(armed ? ARMED_SCALE : 1, { duration: motion.press, reduceMotion: ReduceMotion.System }));
      }
    },
  );

  const collapseStyle = useAnimatedStyle(() => {
    const measured = rowHeight.get();
    return measured === 0
      ? { opacity: shown.get() }
      : { height: measured * shown.get(), opacity: shown.get() };
  });

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: drag.get() }] }));

  return (
    <Animated.View style={[{ overflow: phase === 'idle' ? 'visible' : 'hidden' }, collapseStyle]}>
      <View
        style={style}
        onLayout={(event) => {
          rowHeight.set(event.nativeEvent.layout.height);
          setRowWidth(event.nativeEvent.layout.width);
        }}>
        <View>
          <RemoveBehind drag={drag} rowWidth={rowWidth} glyphScale={glyphScale} />
          {opens ? <OpenBehind drag={drag} rowWidth={rowWidth} glyphScale={glyphScale} /> : null}
          <GestureDetector gesture={pan}>
            <Animated.View style={rowStyle}>
              <SwipeRowContext value={{ drag, remove: canSwipe ? () => flyOut(0) : undefined }}>
                {children}
              </SwipeRowContext>
            </Animated.View>
          </GestureDetector>
        </View>
      </View>
    </Animated.View>
  );
}

function RemoveBehind({
  drag,
  rowWidth,
  glyphScale,
}: {
  drag: SharedValue<number>;
  rowWidth: number;
  glyphScale: SharedValue<number>;
}) {
  const fillStyle = useAnimatedStyle(() => {
    const revealed = Math.min(Math.max(drag.get(), 0), rowWidth);
    return {
      opacity: revealed > 0.5 ? 1 : 0,
      width: Math.min(revealed + radius.card, rowWidth),
    };
  });

  const glyphStyle = useAnimatedStyle(() => {
    const revealed = Math.min(Math.max(drag.get(), 0), rowWidth);
    return {
      opacity: interpolate(revealed, [8, 36], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateX: revealed / 2 - sizes.minus / 2 }, { scale: glyphScale.get() }],
    };
  });

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            borderRadius: radius.card,
            borderCurve: 'continuous',
            backgroundColor: colors.danger,
          },
          fillStyle,
        ]}
      />
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, justifyContent: 'center' }, glyphStyle]}>
        <MinusGlyph fill={colors.onDanger} bar={colors.danger} />
      </Animated.View>
    </View>
  );
}

const PENCIL = 20;

function OpenBehind({
  drag,
  rowWidth,
  glyphScale,
}: {
  drag: SharedValue<number>;
  rowWidth: number;
  glyphScale: SharedValue<number>;
}) {
  const fillStyle = useAnimatedStyle(() => {
    const revealed = Math.min(Math.max(-drag.get(), 0), rowWidth);
    return {
      opacity: revealed > 0.5 ? 1 : 0,
      width: Math.min(revealed + radius.card, rowWidth),
    };
  });

  const glyphStyle = useAnimatedStyle(() => {
    const revealed = Math.min(Math.max(-drag.get(), 0), rowWidth);
    return {
      opacity: interpolate(revealed, [8, 36], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateX: PENCIL / 2 - revealed / 2 }, { scale: glyphScale.get() }],
    };
  });

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            borderRadius: radius.card,
            borderCurve: 'continuous',
            backgroundColor: colors.green,
          },
          fillStyle,
        ]}
      />
      <Animated.View style={[{ position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center' }, glyphStyle]}>
        <Icon name="pencil" size={PENCIL} color={colors.onGreen} />
      </Animated.View>
    </View>
  );
}
