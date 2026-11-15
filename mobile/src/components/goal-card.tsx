import { type ReactNode, useState, useSyncExternalStore } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatCalories, formatWholeGrams, gramsAgainstGoal } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { TextButton } from './buttons';
import { MACROS, OverPill } from './cards';

type Macro = (typeof MACROS)[number];
type Showing = 'left' | 'eaten';

const TINTS: Record<Macro['key'], string> = {
  protein: colors.proteinTint,
  carbs: colors.carbsTint,
  fat: colors.fatTint,
};

const SHOWN = [
  { key: 'left', label: 'Left', spoken: 'What is left' },
  { key: 'eaten', label: 'Eaten', spoken: 'What you ate' },
] as const;

const PADDING = {
  card: { top: 10, right: 10, bottom: 10, left: 16 },
  inset: { top: 9, right: 9, bottom: 9, left: 14 },
} as const;
const BAR = { height: 4, top: 8, right: 6, bottom: 9 } as const;
const NO_BAR_GAP = 6;
const STALE_OPACITY = 0.45;
const OPEN_LAYOUT = LinearTransition.duration(motion.sheetOpen)
  .easing(motion.sheetEasing)
  .reduceMotion(ReduceMotion.System);

type ScreenState<T> = {
  get: () => T;
  set: (next: T) => void;
  subscribe: (listener: () => void) => () => void;
};

function screenState<T>(first: T): ScreenState<T> {
  let now = first;
  const listeners = new Set<() => void>();
  return {
    get: () => now,
    set: (next) => {
      if (next === now) return;
      now = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function useScreenState<T>(state: ScreenState<T>): [T, (next: T) => void] {
  return [useSyncExternalStore(state.subscribe, state.get), state.set];
}

const showingState = screenState<Showing>('left');
const openState = screenState(false);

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

function Bar({ value, goal, track }: { value: number; goal: number; track: string }) {
  const over = value > goal;
  const filled = over ? goal / value : value > 0 && goal > 0 ? value / goal : 0;
  const end = BAR.height / 2;
  return (
    <View
      style={{
        flexDirection: 'row',
        height: BAR.height,
        marginTop: BAR.top,
        marginRight: BAR.right,
        marginBottom: BAR.bottom,
        borderRadius: end,
        overflow: 'hidden',
        backgroundColor: track,
      }}>
      {filled > 0 ? (
        <View
          style={{
            width: `${filled * 100}%`,
            backgroundColor: colors.green,
            borderTopRightRadius: over ? 0 : end,
            borderBottomRightRadius: over ? 0 : end,
          }}
        />
      ) : null}
      {over ? (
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

function KcalFigure({ kcal }: { kcal: Kcal }) {
  const green = kcal.kind === 'left' || kcal.kind === 'within';
  let after: ReactNode;
  if (kcal.kind === 'over') {
    after = (
      <View style={{ alignSelf: 'center', marginLeft: 5 }}>
        <OverPill label="kcal over" />
      </View>
    );
  } else {
    const unit = kcal.kind === 'left' ? 'kcal left' : kcal.kind === 'eaten' ? 'kcal eaten' : `/ ${kcal.goal} kcal`;
    after = (
      <Text
        numberOfLines={1}
        style={[kcal.kind === 'within' ? type.stripUnitGoal : type.stripUnit, { marginLeft: 5, flexShrink: 1 }]}>
        {unit}
      </Text>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text style={[type.stripKcal, green ? { color: colors.green } : null]}>{kcal.number}</Text>
      {after}
    </View>
  );
}

function ShowingSwitch({
  showing,
  onShow,
  track,
}: {
  showing: Showing;
  onShow: (next: Showing) => void;
  track: string;
}) {
  const reach = (sizes.touch - sizes.goalSwitch) / 2;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Show"
      style={{
        height: sizes.goalSwitch,
        flexDirection: 'row',
        padding: 3,
        borderRadius: radius.full,
        backgroundColor: track,
      }}>
      {SHOWN.map((option) => {
        const on = option.key === showing;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="radio"
            accessibilityLabel={option.spoken}
            accessibilityState={{ checked: on }}
            onPress={() => onShow(option.key)}
            hitSlop={{ top: reach, bottom: reach }}
            style={[
              { justifyContent: 'center', paddingHorizontal: 11, borderRadius: radius.full },
              on ? { backgroundColor: colors.surface, boxShadow: shadows.goalSwitchOn } : null,
            ]}>
            <Text style={on ? type.goalSwitchOn : type.goalSwitch}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function MacroPill({
  macro,
  total,
  goal,
  showing,
  track,
}: {
  macro: Macro;
  total: number;
  goal: number | null;
  showing: Showing;
  track: string;
}) {
  const shown = goal === null ? null : gramsAgainstGoal(total, goal);
  const over = shown !== null && shown.over;
  let number: string;
  if (shown === null) number = formatWholeGrams(total);
  else if (showing === 'eaten') number = formatWholeGrams(shown.eaten);
  else number = `${shown.over ? '+' : ''}${formatWholeGrams(shown.difference)}`;
  const filled = goal === null ? 0 : goal > 0 ? Math.min(1, total / goal) : 1;
  return (
    <View
      style={{
        height: sizes.goalPill,
        paddingHorizontal: 7,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        borderRadius: radius.full,
        overflow: 'hidden',
        backgroundColor: over ? macro.color : track,
      }}>
      {over || filled === 0 ? null : (
        <View
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${filled * 100}%`, backgroundColor: TINTS[macro.key] }}
        />
      )}
      <Text style={[type.stripPill, { color: over ? colors.ink : macro.color }]}>{macro.letter}</Text>
      <Text style={type.stripPill}>{number}</Text>
    </View>
  );
}

function OpenArrow({ open, onPress, track }: { open: boolean; onPress: () => void; track: string }) {
  const reach = (sizes.touch - sizes.goalArrow) / 2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={open ? 'Hide the goal per macro' : 'Show the goal per macro'}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      hitSlop={reach}
      style={{
        width: sizes.goalArrow,
        height: sizes.goalArrow,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: track,
      }}>
      <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
        <Path
          d={open ? 'M3 8.5l4-4 4 4' : 'M3 5.5l4 4 4-4'}
          stroke={colors.goalChevron}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

function MacroColumn({ macro, total, goal, track }: { macro: Macro; total: number; goal: number; track: string }) {
  const shown = gramsAgainstGoal(total, goal);
  const difference = formatWholeGrams(shown.difference);
  const filled = shown.goal > 0 ? Math.min(1, shown.eaten / shown.goal) : 1;
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <View style={{ width: 7, height: 7, borderRadius: radius.full, backgroundColor: macro.color }} />
        <Text numberOfLines={1} style={type.goalMacroName}>
          {macro.label}
        </Text>
      </View>
      <Text numberOfLines={1} style={[type.goalMacroEaten, { marginTop: 2 }]}>
        {formatWholeGrams(shown.eaten)}
        <Text style={type.goalMacroGoal}> / {formatWholeGrams(shown.goal)} g</Text>
      </Text>
      <View style={{ height: BAR.height, marginTop: 5, borderRadius: BAR.height / 2, overflow: 'hidden', backgroundColor: track }}>
        {filled > 0 ? (
          <View style={{ width: `${filled * 100}%`, height: '100%', borderRadius: BAR.height / 2, backgroundColor: macro.color }} />
        ) : null}
      </View>
      <View style={{ height: 18, marginTop: 6, flexDirection: 'row', alignItems: 'center' }}>
        {shown.over ? (
          <OverPill label={`${difference} g over`} color={macro.color} />
        ) : (
          <Text numberOfLines={1} style={type.goalMacroGoal}>
            {difference} g left
          </Text>
        )}
      </View>
    </View>
  );
}

function subline(kcal: Kcal, goal: Nutrition): string {
  if (kcal.kind === 'within') return 'Within the goal';
  if (kcal.kind === 'eaten') return `Goal ${formatCalories(goal.calories)} kcal`;
  return `${kcal.eaten} eaten of ${kcal.goal}`;
}

function describe(summary: DaySummary, isToday: boolean, showing: Showing): string {
  const { total, goal } = summary;
  if (goal === null) {
    const head = `${formatCalories(total.calories)} kcal eaten, ${isToday ? 'no daily goal yet' : 'no goal on this day'}`;
    return [head, ...MACROS.map((macro) => `${macro.label}, ${formatWholeGrams(total[macro.key])} grams`)].join('. ');
  }
  if (showing === 'eaten') {
    const head = `${formatCalories(total.calories)} of ${formatCalories(goal.calories)} kcal eaten`;
    const macros = MACROS.map((macro) => {
      const shown = gramsAgainstGoal(total[macro.key], goal[macro.key]);
      return `${macro.label}, ${formatWholeGrams(shown.eaten)} of ${formatWholeGrams(shown.goal)} grams`;
    });
    return [head, ...macros].join('. ');
  }
  const kcal = kcalOf(total, goal, isToday);
  const head =
    kcal.kind === 'within'
      ? `${kcal.number} of ${kcal.goal} kcal, within the goal`
      : kcal.kind === 'eaten'
        ? `${kcal.number} kcal eaten`
        : `${kcal.number} kcal ${kcal.kind}, ${kcal.eaten} of ${kcal.goal} eaten`;
  const macros = MACROS.map((macro) => {
    const shown = gramsAgainstGoal(total[macro.key], goal[macro.key]);
    return `${macro.label}, ${formatWholeGrams(shown.difference)} grams ${shown.over ? 'over' : 'left'}`;
  });
  return [head, ...macros].join('. ');
}

function Strip({ summary, isToday, inset = false }: { summary: DaySummary; isToday: boolean; inset?: boolean }) {
  const [showing, show] = useScreenState(showingState);
  const [open, setOpen] = useScreenState(openState);
  const { total, goal } = summary;
  const padding = inset ? PADDING.inset : PADDING.card;
  const pillTrack = inset ? colors.surface : colors.goalPillTrack;
  const barTrack = inset ? colors.insetStripTrack : colors.soft;
  const kcal = kcalOf(total, goal, isToday, showing);
  const opened = open && goal !== null;
  return (
    <View
      style={{
        paddingTop: padding.top,
        paddingRight: padding.right,
        paddingBottom: padding.bottom,
        paddingLeft: padding.left,
      }}>
      <View
        style={{
          height: sizes.goalSwitch,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}>
        <View
          accessible
          accessibilityLabel={describe(summary, isToday, showing)}
          style={{ flexShrink: 1, minWidth: 0 }}>
          <KcalFigure kcal={kcal} />
        </View>
        {goal === null ? null : <ShowingSwitch showing={showing} onShow={show} track={pillTrack} />}
      </View>
      {opened ? (
        <Static>
          <Text numberOfLines={1} style={[type.stripSub, { marginTop: 2 }]}>
            {subline(kcal, goal)}
          </Text>
        </Static>
      ) : null}
      {goal === null ? (
        <View style={{ height: NO_BAR_GAP }} />
      ) : (
        <Static>
          <Bar value={total.calories} goal={goal.calories} track={barTrack} />
        </Static>
      )}
      {opened ? (
        <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
          <Static style={{ flexDirection: 'row', gap: spacing.md, marginRight: BAR.right }}>
            {MACROS.map((macro) => (
              <MacroColumn key={macro.key} macro={macro} total={total[macro.key]} goal={goal[macro.key]} track={barTrack} />
            ))}
          </Static>
          <View style={{ alignItems: 'flex-end', marginTop: 2 }}>
            <OpenArrow open onPress={() => setOpen(false)} track={pillTrack} />
          </View>
        </Animated.View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Static style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: spacing.xs, overflow: 'hidden' }}>
            {MACROS.map((macro) => (
              <MacroPill
                key={macro.key}
                macro={macro}
                total={total[macro.key]}
                goal={goal === null ? null : goal[macro.key]}
                showing={showing}
                track={pillTrack}
              />
            ))}
          </Static>
          {goal === null ? null : <OpenArrow open={false} onPress={() => setOpen(true)} track={pillTrack} />}
        </View>
      )}
    </View>
  );
}

function Loading() {
  return (
    <View
      accessible
      accessibilityLabel="Adding up the day…"
      style={{ height: sizes.goalStrip, flexDirection: 'row', alignItems: 'center', paddingHorizontal: PADDING.card.left }}>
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
        paddingLeft: PADDING.card.left,
        paddingRight: PADDING.card.right,
      }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={type.label}>
          I couldn&apos;t add up this day.
        </Text>
        <Text selectable numberOfLines={1} style={type.stripSub}>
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
}: {
  summary: DaySummary | undefined;
  error: string | undefined;
  isToday: boolean;
  onRetry: () => void;
}) {
  const [held, setHeld] = useState(summary);
  if (summary !== undefined && summary !== held) setHeld(summary);

  const shown = summary ?? (error === undefined ? held : undefined);
  const stale = summary === undefined && shown !== undefined;

  let content: ReactNode;
  if (shown !== undefined) content = <Strip summary={shown} isToday={isToday} />;
  else if (error !== undefined) content = <Failed error={error} onRetry={onRetry} />;
  else content = <Loading />;

  return (
    <Animated.View
      layout={OPEN_LAYOUT}
      style={{
        marginTop: 12,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <Animated.View
        style={{
          opacity: stale ? STALE_OPACITY : 1,
          transitionProperty: 'opacity',
          transitionDuration: motion.fade,
          transitionDelay: stale ? motion.staleDelay : 0,
        }}>
        {content}
      </Animated.View>
    </Animated.View>
  );
}

export function GoalStrip({ summary, isToday }: { summary: DaySummary; isToday: boolean }) {
  return (
    <Animated.View
      layout={OPEN_LAYOUT}
      style={{ backgroundColor: colors.insetStrip, borderRadius: radius.insetStrip, borderCurve: 'continuous' }}>
      <Strip summary={summary} isToday={isToday} inset />
    </Animated.View>
  );
}
