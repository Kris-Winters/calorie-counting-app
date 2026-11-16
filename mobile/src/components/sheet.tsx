import { type ComponentRef, type ReactNode, useEffect, useEffectEvent, useRef } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { colors, motion, radius, sizes, spacing, type } from '@/theme';

import { useKeyboardShown } from './nav-bar';
import { useCoverTabs } from './tab-cover';

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 900;
const KEYBOARD_MARGIN = 24;

type SheetProps = {
  closing: boolean;
  locked?: boolean;
  compact?: boolean;
  onRequestClose: () => void;
  onClosed: () => void;
  header: ReactNode;
  children: ReactNode;
};

// A compact sheet is as high as what it holds and sits on the keyboard; the others fill the screen.
export function Sheet({ closing, locked, compact = false, onRequestClose, onClosed, header, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(height);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const canClose = !locked && !closing;
  const keyboardShown = useKeyboardShown();
  useCoverTabs(true);

  const requestClose = () => {
    if (canClose) onRequestClose();
  };

  const open = useEffectEvent(() => {
    offset.set(
      withTiming(0, { duration: motion.sheetOpen, easing: motion.sheetEasing, reduceMotion: ReduceMotion.System }),
    );
  });

  const close = useEffectEvent(() => {
    offset.set(
      withTiming(
        height,
        { duration: motion.sheetClose, easing: motion.outEasing, reduceMotion: ReduceMotion.System },
        () => {
          'worklet';
          scheduleOnRN(onClosed);
        },
      ),
    );
  });

  const back = useEffectEvent(() => {
    requestClose();
    return true;
  });

  useEffect(() => {
    open();
  }, []);

  useEffect(() => {
    if (closing) close();
  }, [closing]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => subscription.remove();
  }, []);

  const pan = usePanGesture({
    enabled: canClose,
    activeOffsetY: [-10, 10],
    onUpdate: (event) => {
      'worklet';
      offset.set(event.translationY > 0 ? event.translationY : event.translationY * 0.15);
    },
    onDeactivate: (event) => {
      'worklet';
      if (event.translationY > DISMISS_DISTANCE || event.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(onRequestClose);
      } else {
        offset.set(withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: event.velocityY }));
      }
    },
  });

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [0, height], [1, 0], Extrapolation.CLAMP),
  }));
  const panelStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));

  const keepFocusedInputVisible = () => {
    const input = TextInput.State.currentlyFocusedInput();
    const scroll = scrollRef.current?.getNativeScrollRef();
    if (!input || !scroll) return;
    scroll.measureInWindow((_x, top, _width, visibleHeight) => {
      input.measureInWindow((_ix, inputTop, _iw, inputHeight) => {
        const overflow = inputTop + inputHeight + KEYBOARD_MARGIN - (top + visibleHeight);
        if (overflow > 0) {
          scrollRef.current?.scrollTo({ y: scrollY.current + overflow, animated: true });
        }
      });
    });
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={requestClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={{ flex: 1, paddingTop: insets.top + sizes.sheetGap, justifyContent: compact ? 'flex-end' : undefined }}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            {
              flex: compact ? undefined : 1,
              maxHeight: compact ? '100%' : undefined,
              overflow: 'hidden',
              borderTopLeftRadius: radius.sheet,
              borderTopRightRadius: radius.sheet,
              backgroundColor: colors.sheet,
            },
            panelStyle,
          ]}>
          <GestureDetector gesture={pan}>
            <View style={{ paddingHorizontal: spacing.sheet }}>
              <View
                style={{
                  width: sizes.grab.width,
                  height: sizes.grab.height,
                  borderRadius: sizes.grab.height,
                  backgroundColor: colors.grab,
                  alignSelf: 'center',
                  marginTop: spacing.sm,
                  marginBottom: spacing.xs,
                }}
              />
              {header}
            </View>
          </GestureDetector>
          {compact ? (
            <View
              style={{
                paddingHorizontal: spacing.sheet,
                paddingBottom: spacing.sheetBottom + (keyboardShown ? 0 : insets.bottom),
              }}>
              {children}
            </View>
          ) : (
            <ScrollView
              ref={scrollRef}
              keyboardShouldPersistTaps="handled"
              onScroll={(event) => {
                scrollY.current = event.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={16}
              onLayout={keepFocusedInputVisible}
              contentContainerStyle={{
                flexGrow: 1,
                paddingHorizontal: spacing.sheet,
                paddingBottom: spacing.sheetBottom + insets.bottom,
              }}>
              {children}
            </ScrollView>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

export function SheetHeader({ left, title, right }: { left?: ReactNode; title?: string; right?: ReactNode }) {
  return (
    <View style={{ height: sizes.sheetHeader, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>{left}</View>
      {title ? (
        <Text accessibilityRole="header" style={type.sheetTitle}>
          {title}
        </Text>
      ) : null}
      <View style={{ flex: 1, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}
