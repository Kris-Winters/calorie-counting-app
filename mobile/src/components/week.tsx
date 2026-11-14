import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { addDays, formatCalories, formatWeek, formatWholeGrams, gramsAgainstGoal, isSameDay } from '@/helpers/format';
import { type MacroSplit, macroSplit } from '@/helpers/macro-split';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { PressableScale } from './buttons';
import { Card, Dot, MACROS, OverPill } from './cards';

const CHART = sizes.weekChart;
const VALUE_GAP = 6;
const SEPARATOR = 1.5;
const HATCH = { bar: { stroke: 1.7, period: 4.6 }, swatch: { stroke: 1.5, period: 4 } } as const;

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

type MacroKey = (typeof MACROS)[number]['key'];

function formatLongDay(day: Date): string {
  const base = `${WEEKDAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
  return day.getFullYear() === new Date().getFullYear() ? base : `${base} ${day.getFullYear()}`;
}

function isLogged(summary: DaySummary): boolean {
  const { calories, protein, carbs, fat } = summary.total;
  return calories > 0 || protein > 0 || carbs > 0 || fat > 0;
}

function isAfter(day: Date, today: Date): boolean {
  return day.getTime() > today.getTime();
}

function overCalories(summary: DaySummary): number {
  return summary.goal === null ? 0 : Math.max(0, summary.total.calories - summary.goal.calories);
}

function describeDay(summary: DaySummary): string {
  const name = formatLongDay(summary.day);
  if (!isLogged(summary)) return `${name}, nothing logged`;
  const kcal = `${formatCalories(summary.total.calories)} kcal`;
  if (summary.goal === null) return `${name}, ${kcal}, no goal`;
  const over = overCalories(summary);
  const left = summary.goal.calories - summary.total.calories;
  return `${name}, ${kcal} of ${formatCalories(summary.goal.calories)}, ${
    over > 0 ? `${formatCalories(over)} over` : `${formatCalories(left)} left`
  }`;
}

export function weekSpeech(summaries: readonly DaySummary[], today: Date): string {
  const counted = summaries.filter((summary) => !isAfter(summary.day, today));
  const thisWeek = summaries.some((summary) => isSameDay(summary.day, today));
  const logged = counted.filter(isLogged);
  const withGoal = logged.filter((summary) => summary.goal !== null);
  const within = withGoal.filter((summary) => overCalories(summary) === 0).length;
  const over = withGoal.length - within;
  const days = (count: number) => `${COUNT_WORDS[count]} ${count === 1 ? 'day' : 'days'}`;

  if (logged.length === 0) {
    return thisWeek
      ? 'A fresh week! Log a meal and its bar shows up here.'
      : "Nothing was logged that week. Let's make this week count!";
  }
  if (withGoal.length === 0) {
    if (!counted.some((summary) => summary.goal !== null)) {
      return 'Want something to aim for? A daily goal can help.';
    }
    return thisWeek
      ? 'Your goal is set. Log a meal and see how today measures up.'
      : "Nothing was logged on the days with a goal. Let's make this week count!";
  }
  if (over === 0) {
    const every = withGoal.length === counted.length && withGoal.length > 1;
    if (thisWeek) {
      return every
        ? 'Every day within your goal so far. Keep it going!'
        : `${days(within)} within your goal so far. Keep it going!`;
    }
    return every
      ? "Every day within your goal that week. Let's do it again!"
      : `${days(within)} within your goal that week. Let's do it again!`;
  }
  if (within === 0) {
    return thisWeek
      ? "No days within your goal yet. Let's aim for the next one."
      : "No days within your goal that week. Let's aim for it this week.";
  }
  return thisWeek
    ? `${days(within)} within your goal. Let's finish the week strong!`
    : `${days(within)} within your goal that week. Let's build on that.`;
}

export function WeekTopBar({
  weekStart,
  onBack,
  onPrevious,
  onNext,
  canGoNext,
}: {
  weekStart: Date;
  onBack: () => void;
  onPrevious: () => void;
  onNext: () => void;
  canGoNext: boolean;
}) {
  const label = formatWeek(weekStart);
  return (
    <View style={{ height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <PressableScale
        label="Back"
        onPress={onBack}
        style={{
          width: sizes.pill,
          height: sizes.pill,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
          boxShadow: shadows.card,
        }}>
        <Text style={type.close}>‹</Text>
      </PressableScale>
      <View
        style={{
          height: sizes.pill,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: radius.full,
          backgroundColor: colors.surface,
          boxShadow: shadows.card,
        }}>
        <Chevron glyph="‹" label="Previous week" onPress={onPrevious} />
        <Text
          accessibilityRole="header"
          accessibilityLabel={`Week of ${label}`}
          style={[type.label, { minWidth: 72, textAlign: 'center' }]}>
          {label}
        </Text>
        <Chevron glyph="›" label="Next week" onPress={onNext} disabled={!canGoNext} />
      </View>
      <View style={{ width: sizes.pill }} />
    </View>
  );
}

function Chevron({
  glyph,
  label,
  onPress,
  disabled,
}: {
  glyph: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 5, bottom: 5 }}
      style={({ pressed }) => ({
        width: 40,
        height: sizes.pill,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.5 : 1,
      })}>
      <Text style={type.chevron}>{glyph}</Text>
    </Pressable>
  );
}

function Hatch({ width, height, stroke, period }: { width: number; height: number; stroke: number; period: number }) {
  const step = period * Math.SQRT2;
  const lines: string[] = [];
  for (let x = -height; x < width + step; x += step) {
    lines.push(`M${x.toFixed(2)} ${height}L${(x + height).toFixed(2)} 0`);
  }
  return (
    <Svg
      width={width}
      height={height}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Path d={lines.join('')} stroke={colors.over} strokeWidth={stroke} />
    </Svg>
  );
}

type Segment = { key: string; color: string; height: number };

function segmentsOf(split: MacroSplit | null, height: number): Segment[] {
  if (split === null) return [{ key: 'unknown', color: colors.chevron, height }];
  const parts = MACROS.filter((macro) => split[macro.key] > 0);
  const heights = parts.map((macro) => Math.round((height * split[macro.key]) / 100));
  const rest = height - heights.slice(0, -1).reduce((sum, value) => sum + value, 0);
  return parts.map((macro, index) => ({
    key: macro.key,
    color: macro.color,
    height: index === parts.length - 1 ? rest : heights[index],
  }));
}

function Bar({
  summary,
  height,
  goalHeight,
}: {
  summary: DaySummary;
  height: number;
  goalHeight: number | null;
}) {
  if (!isLogged(summary)) {
    return (
      <View
        style={{
          width: CHART.bar,
          height: CHART.stub,
          borderRadius: CHART.stub / 2,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: colors.divider,
        }}
      />
    );
  }
  const hatch =
    goalHeight !== null && overCalories(summary) > 0 ? Math.min(height, Math.max(2, height - goalHeight)) : 0;
  return (
    <View
      style={{
        width: CHART.bar,
        height,
        flexDirection: 'column-reverse',
        overflow: 'hidden',
        borderTopLeftRadius: radius.chartBarTop,
        borderTopRightRadius: radius.chartBarTop,
        borderBottomLeftRadius: radius.chartBarBase,
        borderBottomRightRadius: radius.chartBarBase,
      }}>
      {segmentsOf(macroSplit(summary.total), height).map((segment, index) => (
        <View
          key={segment.key}
          style={{
            height: segment.height,
            backgroundColor: segment.color,
            borderBottomWidth: index === 0 ? 0 : SEPARATOR,
            borderBottomColor: colors.surface,
          }}
        />
      ))}
      {hatch > 0 ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: hatch }}>
          <Hatch width={CHART.bar} height={hatch} {...HATCH.bar} />
        </View>
      ) : null}
    </View>
  );
}

function GoalTick({ bottom }: { bottom: number }) {
  const width = CHART.tick + CHART.tickRing * 2;
  const height = CHART.tickHeight + CHART.tickRing * 2;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: bottom - CHART.tickRing,
        left: '50%',
        marginLeft: -width / 2,
        width,
        height,
        borderRadius: height / 2,
        borderWidth: CHART.tickRing,
        borderColor: colors.surface,
        backgroundColor: colors.green,
      }}
    />
  );
}

function valueBottom(barHeight: number, goalHeight: number | null): number {
  const onBar = barHeight + VALUE_GAP;
  if (goalHeight === null) return onBar;
  const tickTop = goalHeight + CHART.tickHeight;
  const collides = onBar < tickTop + VALUE_GAP && onBar + type.chartValue.lineHeight + VALUE_GAP > goalHeight;
  return collides ? tickTop + VALUE_GAP : onBar;
}

function DayColumn({
  day,
  summary,
  scale,
  selected,
  future,
  onPress,
}: {
  day: Date;
  summary: DaySummary | undefined;
  scale: number;
  selected: boolean;
  future: boolean;
  onPress: () => void;
}) {
  const logged = summary !== undefined && isLogged(summary) ? summary : null;
  const goalHeight =
    summary !== undefined && summary.goal !== null && !future ? Math.round(summary.goal.calories * scale) : null;
  const barHeight = logged !== null ? Math.max(CHART.minBar, Math.round(logged.total.calories * scale)) : 0;
  const noGoal = logged !== null && logged.goal === null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={summary === undefined ? formatLongDay(day) : describeDay(summary)}
      accessibilityHint={selected || future ? undefined : 'Shows this day below'}
      accessibilityState={{ selected, disabled: future || summary === undefined }}
      disabled={future || summary === undefined}
      onPress={onPress}
      style={{ flex: 1 }}>
      {({ pressed }) => (
        <>
          <View
            style={{
              height: CHART.area,
              alignItems: 'center',
              justifyContent: 'flex-end',
              borderBottomWidth: 1,
              borderBottomColor: colors.soft,
            }}>
            {summary !== undefined ? <Bar summary={summary} height={barHeight} goalHeight={goalHeight} /> : null}
            {goalHeight !== null ? <GoalTick bottom={goalHeight} /> : null}
            {selected && logged !== null ? (
              <Text
                numberOfLines={1}
                style={[
                  type.chartValue,
                  {
                    position: 'absolute',
                    bottom: valueBottom(barHeight, goalHeight),
                    left: -6,
                    right: -6,
                    textAlign: 'center',
                  },
                ]}>
                {formatCalories(logged.total.calories)}
              </Text>
            ) : null}
          </View>
          <View
            style={{
              marginTop: 6,
              paddingTop: 4,
              paddingBottom: 3,
              alignItems: 'center',
              borderRadius: radius.chartLabel,
              borderCurve: 'continuous',
              backgroundColor: selected ? colors.greenSoft : pressed ? colors.soft : 'transparent',
            }}>
            <Text style={[type.chartLetter, selected ? { color: colors.greenInk } : null]}>
              {WEEKDAY_LETTERS[day.getDay()]}
            </Text>
            <Text style={[type.chartDate, future ? { color: colors.chartFutureDate } : null]}>{day.getDate()}</Text>
            <View style={{ height: 12, marginTop: 1, justifyContent: 'center' }}>
              {noGoal ? (
                <Text
                  numberOfLines={1}
                  style={[type.chartNote, selected ? { color: colors.chartNoteSelected } : null]}>
                  no goal
                </Text>
              ) : null}
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

function LegendItem({ swatch, label }: { swatch: ReactNode; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {swatch}
      <Text style={type.chartLegend}>{label}</Text>
    </View>
  );
}

function Legend() {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        rowGap: 5,
        columnGap: 13,
        marginTop: 9,
      }}>
      {MACROS.map((macro) => (
        <LegendItem
          key={macro.key}
          label={macro.label}
          swatch={<View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: macro.color }} />}
        />
      ))}
      <LegendItem
        label="Goal"
        swatch={<View style={{ width: 15, height: 3, borderRadius: 2, backgroundColor: colors.green }} />}
      />
      <LegendItem
        label="Over the goal"
        swatch={
          <View
            style={{
              width: 11,
              height: 11,
              borderRadius: 3,
              overflow: 'hidden',
              backgroundColor: colors.chartHatchSwatch,
            }}>
            <Hatch width={11} height={11} {...HATCH.swatch} />
          </View>
        }
      />
    </View>
  );
}

export function WeekChart({
  weekStart,
  summaries,
  selected,
  today,
  loading,
  onSelect,
}: {
  weekStart: Date;
  summaries: readonly DaySummary[] | undefined;
  selected: Date;
  today: Date;
  loading: boolean;
  onSelect: (day: Date) => void;
}) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const counted = (summaries ?? []).filter((summary) => !isAfter(summary.day, today));
  const highest = Math.max(
    0,
    ...counted.map((summary) => Math.max(summary.total.calories, summary.goal?.calories ?? 0)),
  );
  const scale = highest > 0 ? CHART.barSpace / highest : 0;

  return (
    <Card style={{ paddingTop: 14, paddingHorizontal: 12, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row' }}>
        {days.map((day) => (
          <DayColumn
            key={day.getTime()}
            day={day}
            summary={summaries?.find((summary) => isSameDay(summary.day, day))}
            scale={scale}
            selected={isSameDay(day, selected)}
            future={isAfter(day, today)}
            onPress={() => onSelect(day)}
          />
        ))}
        {loading ? (
          <Animated.View
            entering={FadeIn.delay(motion.sheetOpen).duration(motion.fade)}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: CHART.area,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <ActivityIndicator color={colors.green} accessibilityLabel="Gathering your week…" />
          </Animated.View>
        ) : null}
      </View>
      <Legend />
    </Card>
  );
}

function OpenDayLink({ day, onPress, disabled }: { day: Date; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${formatLongDay(day)}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 12, bottom: 12, left: 16, right: 12 }}
      style={({ pressed }) => ({ opacity: disabled ? 0.35 : pressed ? 0.5 : 1 })}>
      <Text style={type.linkSmall}>Open day ›</Text>
    </Pressable>
  );
}

function Chip({ label, tone }: { label: string; tone: 'mute' | 'left' }) {
  const left = tone === 'left';
  return (
    <View
      style={{
        paddingVertical: 2,
        paddingHorizontal: 10,
        borderRadius: radius.full,
        backgroundColor: left ? colors.greenSoft : colors.soft,
      }}>
      <Text numberOfLines={1} style={[type.smallLabel, left ? { color: colors.greenInk } : null]}>
        {label}
      </Text>
    </View>
  );
}

function MacroColumn({
  macro,
  summary,
  split,
}: {
  macro: (typeof MACROS)[number];
  summary: DaySummary;
  split: MacroSplit | null;
}) {
  const key: MacroKey = macro.key;
  const eaten = formatWholeGrams(summary.total[key]);
  const shown = summary.goal === null ? null : gramsAgainstGoal(summary.total[key], summary.goal[key]);
  const target = shown === null ? null : formatWholeGrams(shown.goal);
  const status =
    shown === null
      ? null
      : { text: `${formatWholeGrams(shown.difference)} g ${shown.over ? 'over' : 'left'}`, over: shown.over };
  const share = split === null ? null : split[key];

  return (
    <View
      accessible
      accessibilityLabel={[
        macro.label,
        share === null ? null : `${share} percent of the kcal`,
        target === null ? `${eaten} grams` : `${eaten} of ${target} grams`,
        status?.text ?? null,
      ]
        .filter((part) => part !== null)
        .join(', ')}
      style={{ flex: 1, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Dot color={macro.color} size={7} />
        <Text numberOfLines={1} style={[type.smallLabel, { flexShrink: 1 }]}>
          {macro.label} <Text style={type.weekDetailShare}>{share === null ? '–' : `${share}%`}</Text>
        </Text>
      </View>
      <Text numberOfLines={1} style={[type.weekDetailGrams, { marginTop: 3 }]}>
        {eaten} g{target !== null ? <Text style={type.weekDetailGoal}> / {target}</Text> : null}
      </Text>
      {status !== null ? (
        <View style={{ height: 18, marginTop: spacing.xs, flexDirection: 'row', alignItems: 'center' }}>
          {status.over ? (
            <OverPill label={status.text} />
          ) : (
            <Text numberOfLines={1} style={type.weekDetailLeft}>
              {status.text}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

export function DayDetail({
  summary,
  today,
  onOpen,
}: {
  summary: DaySummary;
  today: Date;
  onOpen: () => void;
}) {
  const day = summary.day;
  const { goal, total } = summary;
  const split = macroSplit(total);
  const over = overCalories(summary);

  return (
    <Card style={{ paddingTop: 13, paddingHorizontal: spacing.md, paddingBottom: 12, marginTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={type.section}>
          {formatLongDay(day)}
        </Text>
        <OpenDayLink day={day} onPress={onOpen} disabled={isAfter(day, today)} />
      </View>
      {isLogged(summary) ? (
        <>
          <View
            accessible
            accessibilityLabel={
              goal === null
                ? `${formatCalories(total.calories)} kcal, no goal`
                : `${formatCalories(total.calories)} of ${formatCalories(goal.calories)} kcal, ${
                    over > 0
                      ? `${formatCalories(over)} over`
                      : `${formatCalories(goal.calories - total.calories)} left`
                  }`
            }
            style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Text selectable style={type.weekDetailKcal}>
                {formatCalories(total.calories)}
              </Text>
              <Text numberOfLines={1} style={[type.weekDetailUnit, { flexShrink: 1 }]}>
                {goal === null ? 'kcal' : `/ ${formatCalories(goal.calories)} kcal`}
              </Text>
            </View>
            {goal === null ? (
              <Chip label="no goal" tone="mute" />
            ) : over > 0 ? (
              <OverPill size="md" label={`${formatCalories(over)} over`} />
            ) : (
              <Chip label={`${formatCalories(goal.calories - total.calories)} left`} tone="left" />
            )}
          </View>
          <View
            style={{
              flexDirection: 'row',
              gap: SEPARATOR,
              height: 8,
              marginTop: 12,
              borderRadius: 4,
              overflow: 'hidden',
              backgroundColor: split === null ? colors.soft : 'transparent',
            }}>
            {split === null
              ? null
              : MACROS.filter((macro) => split[macro.key] > 0).map((macro) => (
                  <View key={macro.key} style={{ flex: split[macro.key], backgroundColor: macro.color }} />
                ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            {MACROS.map((macro) => (
              <MacroColumn key={macro.key} macro={macro} summary={summary} split={split} />
            ))}
          </View>
        </>
      ) : (
        <Text style={[type.bodyMute, { marginTop: 6 }]}>
          {isSameDay(day, today) ? 'Nothing logged yet today.' : 'Nothing was logged on this day.'}
        </Text>
      )}
    </Card>
  );
}
