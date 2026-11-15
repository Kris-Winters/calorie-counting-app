import { type ReactNode, useState, useSyncExternalStore } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import type { DaySummary } from '@/domain/shared/DaySummary';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatCalories, formatWholeGrams, gramsAgainstGoal } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { PressableScale, TextButton } from './buttons';
import { MACROS, OverPill } from './cards';
import { Icon } from './icon';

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

let showingNow: Showing = 'left';
const showingListeners = new Set<() => void>();

function subscribeShowing(listener: () => void): () => void {
  showingListeners.add(listener);
  return () => showingListeners.delete(listener);
}

function useShowing(): [Showing, (next: Showing) => void] {
  const showing = useSyncExternalStore(subscribeShowing, () => showingNow);
  const show = (next: Showing) => {
    if (next === showingNow) return;
    showingNow = next;
    showingListeners.forEach((listener) => listener());
  };
  return [showing, show];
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

function GoalChip({ goal, isToday, onPress }: { goal: Nutrition | null; isToday: boolean; onPress: () => void }) {
  const reach = (sizes.touch - sizes.goalChip) / 2;
  const sets = goal === null && isToday;
  let spoken = 'Daily goal';
  if (goal !== null) spoken = `Daily goal, ${formatCalories(goal.calories)} kcal`;
  else if (sets) spoken = 'Set a daily goal';
  return (
    <PressableScale
      label={spoken}
      onPress={onPress}
      hitSlop={{ top: reach, bottom: reach, left: spacing.xs, right: spacing.xs }}
      style={{
        height: sizes.goalChip,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingLeft: sets ? 12 : 9,
        paddingRight: 9,
        borderRadius: radius.full,
        backgroundColor: colors.greenSoft,
      }}>
      {sets ? null : <Icon name="target" size={15} color={colors.green} />}
      <Text numberOfLines={1} style={sets ? type.goalChipStrong : type.goalChip}>
        {sets ? 'Set a goal' : 'Goal'}
        {goal === null ? null : <Text style={type.goalChipStrong}> {formatCalories(goal.calories)}</Text>}
      </Text>
      <Text style={type.goalChipChevron}>›</Text>
    </PressableScale>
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

function Strip({
  summary,
  isToday,
  onOpenGoal,
  inset = false,
}: {
  summary: DaySummary;
  isToday: boolean;
  onOpenGoal: () => void;
  inset?: boolean;
}) {
  const [showing, show] = useShowing();
  const { total, goal } = summary;
  const padding = inset ? PADDING.inset : PADDING.card;
  const pillTrack = inset ? colors.surface : colors.goalPillTrack;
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
          <KcalFigure kcal={kcalOf(total, goal, isToday, showing)} />
        </View>
        {goal === null ? null : <ShowingSwitch showing={showing} onShow={show} track={pillTrack} />}
      </View>
      {goal === null ? (
        <View style={{ height: NO_BAR_GAP }} />
      ) : (
        <Static>
          <Bar value={total.calories} goal={goal.calories} track={inset ? colors.insetStripTrack : colors.soft} />
        </Static>
      )}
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
        <GoalChip goal={goal} isToday={isToday} onPress={onOpenGoal} />
      </View>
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
  onOpenGoal,
}: {
  summary: DaySummary | undefined;
  error: string | undefined;
  isToday: boolean;
  onRetry: () => void;
  onOpenGoal: () => void;
}) {
  const [held, setHeld] = useState(summary);
  if (summary !== undefined && summary !== held) setHeld(summary);

  const shown = summary ?? (error === undefined ? held : undefined);
  const stale = summary === undefined && shown !== undefined;

  let content: ReactNode;
  if (shown !== undefined) content = <Strip summary={shown} isToday={isToday} onOpenGoal={onOpenGoal} />;
  else if (error !== undefined) content = <Failed error={error} onRetry={onRetry} />;
  else content = <Loading />;

  return (
    <View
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
    </View>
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
  return (
    <View style={{ backgroundColor: colors.insetStrip, borderRadius: radius.insetStrip, borderCurve: 'continuous' }}>
      <Strip summary={summary} isToday={isToday} onOpenGoal={onOpenGoal} inset />
    </View>
  );
}
