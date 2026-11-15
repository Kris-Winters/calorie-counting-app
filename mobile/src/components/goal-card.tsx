import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  cubicBezier,
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatCalories, formatWholeGrams, gramsAgainstGoal } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Burger } from './burger';
import { PressableScale, TextButton } from './buttons';
import { MACROS, OverPill } from './cards';

type Macro = (typeof MACROS)[number];
type Showing = 'left' | 'eaten';

const TINTS: Record<Macro['key'], string> = {
  protein: colors.proteinTint,
  carbs: colors.carbsTint,
  fat: colors.fatTint,
};

const STRIP = { left: 16, right: 10, edgeRoom: 5 } as const;
const CARD = { top: 12, right: 10, bottom: 13, left: 16 } as const;
const EDGE = { left: 16, right: 46, bottom: 7, height: 3 } as const;
const CHEVRON_TOP = {
  strip: (sizes.goalStrip - STRIP.edgeRoom - sizes.goalChevron) / 2,
  stripWithoutEdge: (sizes.goalStrip - sizes.goalChevron) / 2,
  card: CARD.top + 1,
} as const;
const CHEVRON_REACH = 10;
const PRESSED_SCALE = 0.985;
const STALE_OPACITY = 0.45;
const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);
const INSET = { height: 48, left: 14, right: 10, edge: 14, edgeBottom: 6, radius: 18 } as const;

let showingNow: Showing = 'left';
const showingListeners = new Set<() => void>();

function subscribeShowing(listener: () => void): () => void {
  showingListeners.add(listener);
  return () => showingListeners.delete(listener);
}

function useShowing(): [Showing, () => void] {
  const showing = useSyncExternalStore(subscribeShowing, () => showingNow);
  const flip = () => {
    showingNow = showingNow === 'left' ? 'eaten' : 'left';
    showingListeners.forEach((listener) => listener());
  };
  return [showing, flip];
}

type Kcal =
  | { kind: 'left'; number: string; eaten: string; goal: string }
  | { kind: 'over'; number: string; eaten: string; goal: string }
  | { kind: 'within'; number: string; goal: string }
  | { kind: 'eaten'; number: string };

function kcalOf(total: Nutrition, goal: Nutrition | null, isToday: boolean, showing: Showing = 'left'): Kcal {
  if (goal === null || showing === 'eaten') return { kind: 'eaten', number: formatCalories(total.calories) };
  const left = goal.calories - total.calories;
  const eaten = formatCalories(total.calories);
  const target = formatCalories(goal.calories);
  if (left < 0) return { kind: 'over', number: formatCalories(-left), eaten, goal: target };
  if (isToday) return { kind: 'left', number: formatCalories(left), eaten, goal: target };
  return { kind: 'within', number: eaten, goal: target };
}

function Static({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ pointerEvents: 'none' }, style]}>
      {children}
    </View>
  );
}

function Bar({
  value,
  goal,
  color,
  height,
  overTone = 'ink',
  track = colors.soft,
  style,
}: {
  value: number;
  goal: number;
  color: string;
  height: number;
  overTone?: 'ink' | 'same';
  track?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const over = value > goal;
  const split = over && overTone === 'ink';
  const filled = over ? (split ? goal / value : 1) : value > 0 && goal > 0 ? value / goal : 0;
  const end = height / 2;
  return (
    <View
      style={[
        { flexDirection: 'row', height, borderRadius: end, overflow: 'hidden', backgroundColor: track },
        style,
      ]}>
      {filled > 0 ? (
        <View
          style={{
            width: `${filled * 100}%`,
            backgroundColor: color,
            borderTopRightRadius: split ? 0 : end,
            borderBottomRightRadius: split ? 0 : end,
          }}
        />
      ) : null}
      {split ? (
        <View
          style={{
            flex: 1,
            marginLeft: filled > 0 ? 1.5 : 0,
            backgroundColor: colors.over,
            borderTopRightRadius: end,
            borderBottomRightRadius: end,
          }}
        />
      ) : null}
    </View>
  );
}

function KcalFigure({ kcal, size }: { kcal: Kcal; size: 'strip' | 'inset' | 'card' }) {
  const strip = size !== 'card';
  const numberStyle = size === 'inset' ? type.insetStripKcal : strip ? type.stripKcal : type.goalBig;
  const unitStyle = strip ? type.stripUnit : type.goalUnit;
  const green = kcal.kind === 'left' || kcal.kind === 'within';
  let after: ReactNode;
  if (kcal.kind === 'over') {
    after = (
      <View style={{ alignSelf: 'center', marginLeft: strip ? 5 : 9 }}>
        <OverPill label="kcal over" size={strip ? 'sm' : 'md'} />
      </View>
    );
  } else {
    const unit = kcal.kind === 'left' ? 'kcal left' : kcal.kind === 'eaten' ? 'kcal eaten' : `/ ${kcal.goal} kcal`;
    after = (
      <Text
        numberOfLines={1}
        style={[strip && kcal.kind === 'within' ? type.stripUnitGoal : unitStyle, { marginLeft: strip ? 5 : 6, flexShrink: 1 }]}>
        {unit}
      </Text>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text style={[numberStyle, green ? { color: colors.green } : null]}>{kcal.number}</Text>
      {after}
    </View>
  );
}

function GoalButton({
  label,
  spoken,
  size,
  onPress,
}: {
  label: string;
  spoken: string;
  size: 'strip' | 'card';
  onPress: () => void;
}) {
  const height = sizes.setGoal[size];
  const reach = Math.max(spacing.xs, (sizes.touch - height) / 2);
  return (
    <PressableScale
      label={spoken}
      onPress={onPress}
      hitSlop={{ top: reach, bottom: reach, left: spacing.xs, right: spacing.xs }}
      style={{
        height,
        paddingHorizontal: size === 'strip' ? 12 : 10,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.full,
        backgroundColor: colors.greenSoft,
      }}>
      <Text numberOfLines={1} style={size === 'strip' ? type.setGoal : type.setGoalSmall}>
        {label}
      </Text>
    </PressableScale>
  );
}

function MacroPill({
  macro,
  total,
  goal,
  showing,
  track = colors.goalPillTrack,
}: {
  macro: Macro;
  total: number;
  goal: number;
  showing: Showing;
  track?: string;
}) {
  const shown = gramsAgainstGoal(total, goal);
  const difference = formatWholeGrams(shown.difference);
  let number: string;
  if (showing === 'eaten') number = formatWholeGrams(shown.eaten);
  else number = shown.over ? `+${difference}` : difference;
  const filled = goal > 0 ? Math.min(1, total / goal) : 1;
  return (
    <View
      style={{
        height: sizes.goalPill,
        paddingHorizontal: 5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        borderRadius: radius.full,
        overflow: 'hidden',
        backgroundColor: shown.over ? macro.color : track,
      }}>
      {shown.over ? null : (
        <View
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${filled * 100}%`, backgroundColor: TINTS[macro.key] }}
        />
      )}
      <Text style={[type.stripPill, { color: shown.over ? colors.ink : macro.color }]}>{macro.letter}</Text>
      <Text style={type.stripPill}>{number}</Text>
    </View>
  );
}

function MacroColumn({ macro, total, goal }: { macro: Macro; total: number; goal: number }) {
  const shown = gramsAgainstGoal(total, goal);
  const difference = formatWholeGrams(shown.difference);
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ height: 18, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <Text style={[type.metaLetter, { color: macro.color, marginRight: 1 }]}>{macro.letter}</Text>
        <Text style={type.macroLeft}>{formatWholeGrams(shown.eaten)}</Text>
        <Text numberOfLines={1} style={[type.goalMacroGoal, { marginLeft: 3, flexShrink: 1 }]}>
          / {formatWholeGrams(shown.goal)} g
        </Text>
      </View>
      <Bar value={shown.eaten} goal={shown.goal} color={macro.color} overTone="same" height={4} style={{ marginTop: 5 }} />
      <View style={{ height: 18, marginTop: 6, flexDirection: 'row', alignItems: 'center' }}>
        {shown.over ? (
          <OverPill label={`${difference} g over`} color={macro.color} />
        ) : (
          <Text numberOfLines={1} style={type.goalMacroLeft}>
            {difference} g left
          </Text>
        )}
      </View>
    </View>
  );
}

function DayMacros({ total }: { total: Nutrition }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 18,
        marginTop: 12,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: colors.soft,
      }}>
      {MACROS.map((macro) => (
        <Text key={macro.key} style={type.dayMacro}>
          <Text style={[type.dayMacroLetter, { color: macro.color }]}>{macro.letter}</Text> {formatWholeGrams(total[macro.key])}
          <Text style={type.dayMacroUnit}>g</Text>
        </Text>
      ))}
    </View>
  );
}

function Closed({
  summary,
  isToday,
  showing,
  onOpenGoal,
  inset = false,
}: {
  summary: DaySummary;
  isToday: boolean;
  showing: Showing;
  onOpenGoal: () => void;
  inset?: boolean;
}) {
  const { total, goal } = summary;
  return (
    <View
      style={{
        height: inset ? INSET.height : sizes.goalStrip,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: inset ? INSET.left : STRIP.left,
        paddingRight: inset ? INSET.right : STRIP.right,
        paddingBottom: goal === null ? 0 : STRIP.edgeRoom,
      }}>
      <Static style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flexShrink: 0 }}>
          <KcalFigure kcal={kcalOf(total, goal, isToday, showing)} size={inset ? 'inset' : 'strip'} />
        </View>
        {goal === null ? null : (
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', justifyContent: 'flex-end', gap: 3 }}>
            {MACROS.map((macro) => (
              <MacroPill
                key={macro.key}
                macro={macro}
                total={total[macro.key]}
                goal={goal[macro.key]}
                showing={showing}
                track={inset ? colors.surface : undefined}
              />
            ))}
          </View>
        )}
      </Static>
      {goal === null && isToday ? (
        <GoalButton label="Set a goal ›" spoken="Set a daily goal" size="strip" onPress={onOpenGoal} />
      ) : null}
      {inset ? null : <View style={{ width: sizes.goalChevron }} />}
      {goal === null ? null : (
        <Static
          style={{
            position: 'absolute',
            left: inset ? INSET.edge : EDGE.left,
            right: inset ? INSET.edge : EDGE.right,
            bottom: inset ? INSET.edgeBottom : EDGE.bottom,
          }}>
          <Bar
            value={total.calories}
            goal={goal.calories}
            color={colors.green}
            height={EDGE.height}
            track={inset ? colors.insetStripTrack : undefined}
          />
        </Static>
      )}
    </View>
  );
}

function Open({ summary, isToday, onOpenGoal }: { summary: DaySummary; isToday: boolean; onOpenGoal: () => void }) {
  const { total, goal } = summary;
  const kcal = kcalOf(total, goal, isToday);
  let sub: string;
  if (kcal.kind === 'eaten') sub = isToday ? 'No daily goal yet' : 'No goal on this day';
  else if (kcal.kind === 'within') sub = 'Within the goal';
  else sub = `${kcal.eaten} eaten of ${kcal.goal}`;

  return (
    <View style={{ paddingTop: CARD.top, paddingRight: CARD.right, paddingBottom: CARD.bottom, paddingLeft: CARD.left }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Static>
            <KcalFigure kcal={kcal} size="card" />
          </Static>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 5 }}>
            <Static style={{ flexShrink: 1 }}>
              <Text numberOfLines={1} style={type.goalSub}>
                {sub}
              </Text>
            </Static>
            {isToday ? (
              goal === null ? (
                <GoalButton label="Set a goal ›" spoken="Set a daily goal" size="card" onPress={onOpenGoal} />
              ) : (
                <GoalButton label="Goal ›" spoken="Change the daily goal" size="card" onPress={onOpenGoal} />
              )
            ) : null}
          </View>
        </View>
        <Static style={{ marginTop: -4, marginRight: 2, marginBottom: -6 }}>
          <Burger size={sizes.burgerGoalCard} />
        </Static>
        <View style={{ width: sizes.goalChevron }} />
      </View>
      <Static>
        {goal === null ? (
          <DayMacros total={total} />
        ) : (
          <>
            <Bar
              value={total.calories}
              goal={goal.calories}
              color={colors.green}
              height={6}
              style={{ marginTop: 9, marginRight: 6, marginBottom: 9 }}
            />
            <View style={{ flexDirection: 'row', gap: 12, marginRight: 6 }}>
              {MACROS.map((macro) => (
                <MacroColumn key={macro.key} macro={macro} total={total[macro.key]} goal={goal[macro.key]} />
              ))}
            </View>
          </>
        )}
      </Static>
    </View>
  );
}

function describe(summary: DaySummary, isToday: boolean, open: boolean, showing: Showing): string {
  const { total, goal } = summary;
  if (goal !== null && !open && showing === 'eaten') {
    const head = `${formatCalories(total.calories)} of ${formatCalories(goal.calories)} kcal eaten`;
    const macros = MACROS.map((macro) => {
      const shown = gramsAgainstGoal(total[macro.key], goal[macro.key]);
      return `${macro.label}, ${formatWholeGrams(shown.eaten)} of ${formatWholeGrams(shown.goal)} grams`;
    });
    return [head, ...macros].join('. ');
  }
  const kcal = kcalOf(total, goal, isToday);
  if (goal === null || kcal.kind === 'eaten') {
    const head = `${kcal.number} kcal eaten, ${isToday ? 'no daily goal yet' : 'no goal on this day'}`;
    if (!open) return head;
    return [head, ...MACROS.map((macro) => `${macro.label}, ${formatWholeGrams(total[macro.key])} grams`)].join('. ');
  }
  const head =
    kcal.kind === 'within'
      ? `${kcal.number} of ${kcal.goal} kcal, within the goal`
      : `${kcal.number} kcal ${kcal.kind}, ${kcal.eaten} of ${kcal.goal} eaten`;
  const macros = MACROS.map((macro) => {
    const shown = gramsAgainstGoal(total[macro.key], goal[macro.key]);
    const status = `${formatWholeGrams(shown.difference)} grams ${shown.over ? 'over' : 'left'}`;
    return open
      ? `${macro.label}, ${formatWholeGrams(shown.eaten)} of ${formatWholeGrams(shown.goal)} grams, ${status}`
      : `${macro.label}, ${status}`;
  });
  return [head, ...macros].join('. ');
}

function Chevron() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9.5l6 6 6-6"
        stroke={colors.goalChevron}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Loading() {
  return (
    <View
      accessible
      accessibilityLabel="Adding up the day…"
      style={{ height: sizes.goalStrip, flexDirection: 'row', alignItems: 'center', paddingHorizontal: STRIP.left }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={[type.stripKcal, { color: colors.mute }]}>–</Text>
        <Text style={[type.stripUnit, { marginLeft: 5 }]}>Adding up the day…</Text>
      </View>
    </View>
  );
}

function Failed({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <View
      style={{
        height: sizes.goalStrip,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: STRIP.left,
        paddingRight: STRIP.right,
      }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={type.label}>
          I couldn&apos;t add up this day.
        </Text>
        <Text selectable numberOfLines={1} style={type.goalSub}>
          {error}
        </Text>
      </View>
      <TextButton label="Try again" size="sm" onPress={onRetry} />
    </View>
  );
}

export function GoalCard({
  summary,
  error,
  isToday,
  onRetry,
  onOpenGoal,
}: {
  summary: DaySummary | undefined;
  error: string | undefined;
  isToday: boolean;
  onRetry: () => void;
  onOpenGoal: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [showing, flip] = useShowing();
  const [held, setHeld] = useState(summary);
  if (summary !== undefined && summary !== held) setHeld(summary);

  const shown = summary ?? (error === undefined ? held : undefined);
  const stale = summary === undefined && shown !== undefined;
  const expanded = open && shown !== undefined;
  const canFlip = !expanded && shown !== undefined && shown.goal !== null;
  const toggleOpen = () => setOpen((value) => !value);

  const [openHeight, setOpenHeight] = useState(0);
  const [pressed, setPressed] = useState(false);
  const progress = useSharedValue(0);
  const height = useSharedValue<number>(sizes.goalStrip);
  const press = useSharedValue(1);

  useEffect(() => {
    const timing = {
      duration: expanded ? motion.sheetOpen : motion.sheetClose,
      easing: motion.sheetEasing,
      reduceMotion: ReduceMotion.System,
    };
    progress.set(withTiming(expanded ? 1 : 0, timing));
    height.set(withTiming(expanded && openHeight > 0 ? openHeight : sizes.goalStrip, timing));
  }, [expanded, openHeight, progress, height]);

  useEffect(() => {
    press.set(withTiming(pressed ? PRESSED_SCALE : 1, { duration: motion.press, easing: motion.outEasing }));
  }, [pressed, press]);

  const shellStyle = useAnimatedStyle(() => ({
    height: height.get(),
    borderRadius: interpolate(progress.get(), [0, 1], [radius.goalStrip, radius.card]),
    transform: [{ scale: press.get() }],
  }));
  const clipStyle = useAnimatedStyle(() => ({
    borderRadius: interpolate(progress.get(), [0, 1], [radius.goalStrip, radius.card]),
  }));
  const closedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 0.45], [1, 0], Extrapolation.CLAMP),
  }));
  const openStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.3, 1], [0, 1], Extrapolation.CLAMP),
  }));
  const chevronFrom = shown !== undefined && shown.goal === null ? CHEVRON_TOP.stripWithoutEdge : CHEVRON_TOP.strip;
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(progress.get(), [0, 1], [chevronFrom, CHEVRON_TOP.card]) },
      { rotate: `${interpolate(progress.get(), [0, 1], [0, 180])}deg` },
    ],
  }));

  let closed: ReactNode;
  if (shown !== undefined) closed = <Closed summary={shown} isToday={isToday} showing={showing} onOpenGoal={onOpenGoal} />;
  else if (error !== undefined) closed = <Failed error={error} onRetry={onRetry} />;
  else closed = <Loading />;

  return (
    <Animated.View
      style={[
        {
          marginTop: 12,
          backgroundColor: colors.surface,
          borderCurve: 'continuous',
          boxShadow: shadows.card,
        },
        shellStyle,
      ]}>
      {shown !== undefined ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={describe(shown, isToday, expanded, showing)}
          accessibilityHint={
            expanded
              ? 'Hides the details'
              : canFlip
                ? showing === 'left'
                  ? 'Shows what you ate'
                  : 'Shows what is left'
                : 'Shows the details'
          }
          accessibilityState={{ expanded }}
          onPress={canFlip ? flip : toggleOpen}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            pointerEvents: 'box-none',
            overflow: 'hidden',
            borderCurve: 'continuous',
            opacity: stale ? STALE_OPACITY : 1,
            transitionProperty: 'opacity',
            transitionDuration: motion.fade,
            transitionDelay: stale ? motion.staleDelay : 0,
          },
          clipStyle,
        ]}>
        <Animated.View
          accessibilityElementsHidden={expanded}
          importantForAccessibility={expanded ? 'no-hide-descendants' : 'auto'}
          style={[
            { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: expanded ? 'none' : 'box-none' },
            closedStyle,
          ]}>
          {closed}
        </Animated.View>
        {shown !== undefined ? (
          <Animated.View
            accessibilityElementsHidden={!expanded}
            importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
            onLayout={(event) => setOpenHeight(event.nativeEvent.layout.height)}
            style={[
              { position: 'absolute', top: 0, left: 0, right: 0, pointerEvents: expanded ? 'box-none' : 'none' },
              openStyle,
            ]}>
            <Open summary={shown} isToday={isToday} onOpenGoal={onOpenGoal} />
          </Animated.View>
        ) : null}
        {shown !== undefined ? (
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                right: STRIP.right,
                width: sizes.goalChevron,
                height: sizes.goalChevron,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.full,
                backgroundColor: colors.soft,
              },
              chevronStyle,
            ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={expanded ? 'Hide the details' : 'Show the details'}
              accessibilityState={{ expanded }}
              hitSlop={CHEVRON_REACH}
              onPress={toggleOpen}
              onPressIn={() => setPressed(true)}
              onPressOut={() => setPressed(false)}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Chevron />
            </Pressable>
          </Animated.View>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

export function GoalStrip({
  summary,
  isToday,
  onOpenGoal,
}: {
  summary: DaySummary;
  isToday: boolean;
  onOpenGoal: () => void;
}) {
  const [showing, flip] = useShowing();
  const [pressed, setPressed] = useState(false);
  const label = describe(summary, isToday, false, showing);
  return (
    <Animated.View
      style={{
        backgroundColor: colors.insetStrip,
        borderRadius: INSET.radius,
        borderCurve: 'continuous',
        overflow: 'hidden',
        transform: [{ scale: pressed ? PRESSED_SCALE : 1 }],
        transitionProperty: 'transform',
        transitionDuration: motion.press,
        transitionTimingFunction: PRESS_EASING,
      }}>
      {summary.goal !== null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityHint={showing === 'left' ? 'Shows what you ate' : 'Shows what is left'}
          onPress={flip}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View accessible accessibilityLabel={label} style={StyleSheet.absoluteFill} />
      )}
      <View style={{ pointerEvents: 'box-none' }}>
        <Closed summary={summary} isToday={isToday} showing={showing} onOpenGoal={onOpenGoal} inset />
      </View>
    </Animated.View>
  );
}
