import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  type AnimatedRef,
  FadeIn,
  FadeOut,
  LinearTransition,
  measure,
  ReduceMotion,
  scrollTo,
  type SharedValue,
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  dropLayout,
  type Layout,
  type ModuleKey,
  moduleOf,
  moduleUnder,
  moduleWidth,
  offModules,
  placeModules,
  removeModule,
  stepModule,
} from '@/helpers/dashboard-layout';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Bowl } from './bowl';
import { PressableScale } from './buttons';
import { Icon } from './icon';
import { MinusGlyph } from './swipe-to-remove';

const LIFT_SCALE = 0.03;
const LIFT_TILT = 1.4;

const SHIFT = LinearTransition.duration(motion.moduleShift).reduceMotion(ReduceMotion.System);
const APPEAR = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);
const ARRIVE = FadeIn.delay(motion.moduleShift).duration(motion.fade).reduceMotion(ReduceMotion.System);
const LEAVE = FadeOut.duration(motion.press).reduceMotion(ReduceMotion.System);
const POP = ZoomIn.duration(motion.moduleLift).reduceMotion(ReduceMotion.System);

type Drag = { key: ModuleKey; x: number; y: number; width: number; heldToEdit: boolean };

export type Scroller = {
  ref: AnimatedRef<Animated.ScrollView>;
  offset: SharedValue<number>;
  contentHeight: SharedValue<number>;
  coveredTop: number;
  coveredBottom: number;
};

type Live = {
  key: ModuleKey;
  from: Layout;
  layout: Layout;
  x: number;
  y: number;
  grabX: number;
  grabY: number;
  settling: boolean;
};

export function dashboardWidth(windowWidth: number): number {
  return windowWidth - 2 * spacing.screen;
}

export function ModuleBody({ moduleKey, width, children }: { moduleKey: ModuleKey; width: number; children: ReactNode }) {
  const half = moduleOf(moduleKey).size === 'half';
  return <View style={{ width, flexDirection: half ? 'row' : 'column' }}>{children}</View>;
}

function Grip({ lifted }: { lifted?: boolean }) {
  const { tile, radius: corner, dot, gap, inset } = sizes.editGrip;
  return (
    <View
      style={{
        position: 'absolute',
        top: inset,
        right: inset,
        width: tile,
        height: tile,
        borderRadius: corner,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: lifted ? colors.greenSoft : colors.editGripTile,
        pointerEvents: 'none',
      }}>
      <View style={{ width: 2 * dot + gap, flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <View
            key={index}
            style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: lifted ? colors.green : colors.editGrip }}
          />
        ))}
      </View>
    </View>
  );
}

function RemoveBadge({ name, onPress }: { name: string; onPress: () => void }) {
  const { ring, overhang } = sizes.editBadge;
  const size = sizes.minus + 2 * ring;
  return (
    <Animated.View entering={POP} exiting={LEAVE} style={{ position: 'absolute', top: -overhang, left: -overhang }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${name} from the Dashboard`}
        onPress={onPress}
        hitSlop={10}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
        }}>
        <MinusGlyph fill={colors.danger} bar={colors.onDanger} />
      </Pressable>
    </Animated.View>
  );
}

function Module({
  moduleKey,
  width,
  place,
  count,
  editing,
  dragged,
  onHeight,
  onRemove,
  onStep,
  children,
}: {
  moduleKey: ModuleKey;
  width: number;
  place: number;
  count: number;
  editing: boolean;
  dragged: boolean;
  onHeight: (key: ModuleKey, height: number) => void;
  onRemove: (key: ModuleKey, spoken: boolean) => void;
  onStep: (key: ModuleKey, step: -1 | 1) => void;
  children: ReactNode;
}) {
  const { name } = moduleOf(moduleKey);

  const actions = [
    { name: 'remove', label: `Remove ${name}` },
    ...(place > 0 ? [{ name: 'up', label: 'Move up' }] : []),
    ...(place < count - 1 ? [{ name: 'down', label: 'Move down' }] : []),
  ];

  return (
    <Animated.View
      layout={editing ? SHIFT : undefined}
      entering={editing ? ARRIVE : undefined}
      exiting={editing ? LEAVE : undefined}
      accessible={editing}
      accessibilityLabel={editing ? `${name}, ${place + 1} of ${count}` : undefined}
      accessibilityActions={editing ? actions : undefined}
      onAccessibilityAction={(event) => {
        const action = event.nativeEvent.actionName;
        if (action === 'remove') onRemove(moduleKey, true);
        else if (action === 'up') onStep(moduleKey, -1);
        else if (action === 'down') onStep(moduleKey, 1);
      }}
      style={{ width }}>
      <View
        onLayout={(event) => onHeight(moduleKey, event.nativeEvent.layout.height)}
        accessibilityElementsHidden={editing}
        importantForAccessibility={editing ? 'no-hide-descendants' : 'auto'}
        style={{ opacity: dragged ? 0 : 1, pointerEvents: editing ? 'none' : 'auto' }}>
        <ModuleBody moduleKey={moduleKey} width={width}>
          {children}
        </ModuleBody>
      </View>
      {dragged ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: radius.card,
              borderCurve: 'continuous',
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.dropSlotBorder,
              backgroundColor: colors.dropSlotFill,
              pointerEvents: 'none',
            },
          ]}
        />
      ) : null}
      {editing && !dragged ? (
        <>
          <Animated.View entering={APPEAR} exiting={LEAVE} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
            <Grip />
          </Animated.View>
          <RemoveBadge name={name} onPress={() => onRemove(moduleKey, false)} />
        </>
      ) : null}
    </Animated.View>
  );
}

function Lifted({
  drag,
  dragX,
  dragY,
  lift,
  children,
}: {
  drag: Drag;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
  lift: SharedValue<number>;
  children: ReactNode;
}) {
  const moveStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dragX.get() },
      { translateY: dragY.get() },
      { scale: 1 + LIFT_SCALE * lift.get() },
      { rotate: `${LIFT_TILT * lift.get()}deg` },
    ],
  }));
  const shadowStyle = useAnimatedStyle(() => ({ opacity: lift.get() }));

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: 'absolute', left: drag.x, top: drag.y, width: drag.width, pointerEvents: 'none' }, moveStyle]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: radius.card, borderCurve: 'continuous', boxShadow: shadows.lifted },
          shadowStyle,
        ]}
      />
      <ModuleBody moduleKey={drag.key} width={drag.width}>
        {children}
      </ModuleBody>
      <Grip lifted />
    </Animated.View>
  );
}

function AddModuleCard({ width, moving, onPress }: { width: number; moving: boolean; onPress: () => void }) {
  return (
    <Animated.View layout={moving ? SHIFT : undefined} entering={APPEAR} exiting={LEAVE} style={{ width }}>
      <PressableScale
        label="Add a module"
        onPress={onPress}
        hitSlop={0}
        style={{
          height: sizes.addModule,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          borderRadius: radius.card,
          borderCurve: 'continuous',
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: colors.addModuleBorder,
          backgroundColor: colors.addModuleFill,
        }}>
        <View
          style={{
            width: sizes.addModulePlus,
            height: sizes.addModulePlus,
            borderRadius: sizes.addModulePlus / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.green,
          }}>
          <Icon name="plus" size={16} color={colors.onGreen} />
        </View>
        <Text style={type.addModule}>Add a module</Text>
      </PressableScale>
    </Animated.View>
  );
}

function EmptyBowl({ width }: { width: number }) {
  const bowl = sizes.bowlDashboard;
  return (
    <Animated.View
      entering={APPEAR}
      exiting={LEAVE}
      style={{ width, alignItems: 'center', paddingTop: bowl.top, pointerEvents: 'none' }}>
      <Bowl width={bowl.width} height={bowl.height} />
    </Animated.View>
  );
}

function announce(message: string) {
  AccessibilityInfo.announceForAccessibility(message);
}

export function DashboardModules({
  layout,
  editing,
  scroller,
  renderModule,
  onHold,
  onShow,
  onKeep,
  onAdd,
  onDragging,
}: {
  layout: Layout;
  editing: boolean;
  scroller: Scroller;
  renderModule: (key: ModuleKey) => ReactNode;
  onHold: () => void;
  onShow: (layout: Layout) => void;
  onKeep: (layout: Layout) => void;
  onAdd: () => void;
  onDragging: (dragging: boolean) => void;
}) {
  const { width: windowWidth } = useWindowDimensions();
  const width = dashboardWidth(windowWidth);
  const gap = sizes.dashboardGap;
  const [drag, setDrag] = useState<Drag | null>(null);
  const heights = useRef<Partial<Record<ModuleKey, number>>>({});
  const live = useRef<Live | null>(null);
  const latest = useRef({ layout, editing });
  const grid = useAnimatedRef<Animated.View>();
  const busy = useSharedValue(false);
  const held = useSharedValue(false);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const fingerX = useSharedValue(0);
  const fingerY = useSharedValue(0);
  const scrolled = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const lift = useSharedValue(0);
  const armed = useSharedValue(false);
  const edgeTop = useSharedValue(0);
  const edgeBottom = useSharedValue(0);
  const viewHeight = useSharedValue(0);
  const scrollAt = useSharedValue(0);
  const hold = editing && !drag?.heldToEdit ? motion.holdToDrag : motion.holdToEdit;
  const canAdd = offModules(layout).length > 0 && (editing || layout.length === 0);

  useEffect(() => {
    latest.current = { layout, editing };
  });

  const placed = (order: Layout) => placeModules(order, heights.current, width, gap);

  const move = (x: number, y: number) => {
    const now = live.current;
    if (now === null || now.settling) return;
    const atX = now.grabX + x;
    const atY = now.grabY + y;
    const over = moduleUnder(placed(now.layout), now.key, atX, atY);
    if (over === undefined) return;
    const next = dropLayout(now.layout, now.key, over.key, atY < over.y + over.height / 2);
    if (next.join() === now.layout.join()) return;
    now.layout = next;
    onShow(next);
  };

  const { zone, arm } = sizes.edgeScroll;
  const speed = motion.edgeScrollSpeed;
  const edgeScroll = useFrameCallback((frame) => {
    'worklet';
    if (!held.get()) return;
    const y = fingerY.get();
    if (!armed.get()) {
      if (Math.abs(y - startY.get()) < arm) return;
      const box = measure(scroller.ref);
      if (box === null) return;
      edgeTop.set(box.pageY + scroller.coveredTop);
      edgeBottom.set(box.pageY + box.height - scroller.coveredBottom);
      viewHeight.set(box.height);
      scrollAt.set(scroller.offset.get());
      armed.set(true);
    }
    let pull = 0;
    if (y < edgeTop.get() + zone) pull = -Math.min(1, (edgeTop.get() + zone - y) / zone);
    else if (y > edgeBottom.get() - zone) pull = Math.min(1, (y - edgeBottom.get() + zone) / zone);
    const from = scrollAt.get();
    let to = from;
    if (pull === 0) {
      const actual = scroller.offset.get();
      if (Math.abs(actual - from) < 1) return;
      to = actual;
    } else {
      const elapsed = Math.min(frame.timeSincePreviousFrame ?? 16, 34);
      const most = Math.max(0, scroller.contentHeight.get() - viewHeight.get());
      to = Math.min(most, Math.max(0, from + pull * Math.abs(pull) * speed * (elapsed / 1000)));
      if (to === from) return;
      scrollTo(scroller.ref, 0, to, false);
    }
    scrollAt.set(to);
    scrolled.set(scrolled.get() + to - from);
    const x = fingerX.get() - startX.get();
    const dragged = y - startY.get() + scrolled.get();
    dragY.set(dragged);
    scheduleOnRN(move, x, dragged);
  }, false);

  const pickUp = (x: number, y: number) => {
    const order = latest.current.layout;
    const at = placed(order).find(
      (module) => x >= module.x && x <= module.x + module.width && y >= module.y && y <= module.y + module.height,
    );
    if (at === undefined) {
      held.set(false);
      busy.set(false);
      return;
    }
    live.current = { key: at.key, from: order, layout: order, x: at.x, y: at.y, grabX: x, grabY: y, settling: false };
    lift.set(withTiming(1, { duration: motion.moduleLift, reduceMotion: ReduceMotion.System }));
    armed.set(false);
    edgeScroll.setActive(true);
    setDrag({ key: at.key, x: at.x, y: at.y, width: at.width, heldToEdit: !latest.current.editing });
    onDragging(true);
    onHold();
  };

  const settle = () => {
    live.current = null;
    busy.set(false);
    setDrag(null);
    onDragging(false);
  };

  const release = () => {
    edgeScroll.setActive(false);
    const now = live.current;
    if (now === null || now.settling) return;
    now.settling = true;
    if (now.layout.join() !== now.from.join()) onKeep(now.layout);
    const at = placed(now.layout).find((module) => module.key === now.key);
    const timing = { duration: motion.moduleDrop, easing: motion.outEasing, reduceMotion: ReduceMotion.System };
    lift.set(withTiming(0, timing));
    dragX.set(withTiming((at?.x ?? now.x) - now.x, timing));
    dragY.set(
      withTiming((at?.y ?? now.y) - now.y, timing, () => {
        'worklet';
        scheduleOnRN(settle);
      }),
    );
  };

  const pan = usePanGesture({
    activateAfterLongPress: hold,
    maxPointers: 1,
    onActivate: (event) => {
      'worklet';
      if (busy.get()) return;
      const box = measure(grid);
      if (box === null) return;
      busy.set(true);
      held.set(true);
      startX.set(event.absoluteX);
      startY.set(event.absoluteY);
      fingerX.set(event.absoluteX);
      fingerY.set(event.absoluteY);
      scrolled.set(0);
      dragX.set(0);
      dragY.set(0);
      scheduleOnRN(pickUp, event.absoluteX - box.pageX, event.absoluteY - box.pageY);
    },
    onUpdate: (event) => {
      'worklet';
      if (!held.get()) return;
      fingerX.set(event.absoluteX);
      fingerY.set(event.absoluteY);
      const x = event.absoluteX - startX.get();
      const y = event.absoluteY - startY.get() + scrolled.get();
      dragX.set(x);
      dragY.set(y);
      scheduleOnRN(move, x, y);
    },
    onFinalize: () => {
      'worklet';
      if (!held.get()) return;
      held.set(false);
      scheduleOnRN(release);
    },
  });

  const remove = (key: ModuleKey, spoken: boolean) => {
    onKeep(removeModule(layout, key));
    if (spoken) announce(`${moduleOf(key).name} removed`);
  };

  const step = (key: ModuleKey, by: -1 | 1) => {
    const next = stepModule(layout, key, by);
    onKeep(next);
    announce(`${moduleOf(key).name}, ${next.indexOf(key) + 1} of ${next.length}`);
  };

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        ref={grid}
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap, marginTop: spacing.xxs }}>
        {layout.map((key, place) => (
          <Module
            key={key}
            moduleKey={key}
            width={moduleWidth(key, width, gap)}
            place={place}
            count={layout.length}
            editing={editing}
            dragged={drag?.key === key}
            onHeight={(module, height) => {
              heights.current[module] = height;
            }}
            onRemove={remove}
            onStep={step}>
            {renderModule(key)}
          </Module>
        ))}
        {canAdd ? <AddModuleCard width={width} moving={editing} onPress={onAdd} /> : null}
        {layout.length === 0 ? <EmptyBowl width={width} /> : null}
        {drag !== null ? (
          <Lifted drag={drag} dragX={dragX} dragY={dragY} lift={lift}>
            {renderModule(drag.key)}
          </Lifted>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}
