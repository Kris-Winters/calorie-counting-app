import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { cubicBezier, FadeIn, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { type ChartBar, chartBars, dayHeading, type Metric, showsNoGoalNote } from '@/helpers/dashboard';
import { formatCalories, formatLongDay, formatWholeGrams, isSameDay } from '@/helpers/format';
import { macroSplit } from '@/helpers/macro-split';
import { colors, motion, radius, sizes, type } from '@/theme';

import { PressableScale } from './buttons';
import { Card, Dot, MACROS } from './cards';
import { GoalStrip } from './goal-card';
import { Hatch } from './week';

const CHART = sizes.dashboardChart;
const VALUE_GAP = 6;
const SEPARATOR = 1.5;
const HATCH = { stroke: 1.6, period: 4.2 } as const;
const BAR_EASING = cubicBezier(0.23, 1, 0.32, 1);
const BAR_DURATION = 260;
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const METRICS: readonly { key: Metric; label: string; color: string; tint: string }[] = [
  { key: 'kcal', label: 'kcal', color: colors.green, tint: colors.greenSoft },
  { key: 'protein', label: 'Protein', color: colors.protein, tint: colors.proteinChip },
  { key: 'carbs', label: 'Carbs', color: colors.carbs, tint: colors.carbsChip },
  { key: 'fat', label: 'Fat', color: colors.fat, tint: colors.fatChip },
];

function formatValue(value: number, metric: Metric): string {
  return metric === 'kcal' ? formatCalories(value) : `${formatWholeGrams(value)} g`;
}

function spokenValue(value: number, metric: Metric): string {
  return metric === 'kcal' ? `${formatCalories(value)} kcal` : `${formatWholeGrams(value)} grams of ${metric}`;
}

function describeColumn(summary: DaySummary, bar: ChartBar, metric: Metric, today: Date): string {
  const name = formatLongDay(summary.day, today);
  if (summary.day.getTime() > today.getTime()) return `${name}, not yet`;
  if (bar.kind === 'none') return `${name}, nothing logged`;
  const value = spokenValue(bar.value, metric);
  if (summary.goal === null) return `${name}, ${value}, no goal`;
  const goal = metric === 'kcal' ? summary.goal.calories : summary.goal[metric];
  const shownGoal = metric === 'kcal' ? formatCalories(goal) : formatWholeGrams(goal);
  return `${name}, ${value}, goal ${shownGoal}${bar.hatch > 0 ? ', over the goal' : ''}`;
}

function Header({ day, today, onOpenWeek }: { day: Date; today: Date; onOpenWeek: () => void }) {
  const heading = dayHeading(day, today);
  return (
    <View
      style={{
        height: 24,
        marginBottom: 9,
        paddingLeft: 2,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={heading.name === 'Today' ? `Today, ${heading.date}` : formatLongDay(day, today)}
        style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'baseline', gap: 7 }}>
        <Text numberOfLines={1} style={type.weekDayName}>
          {heading.name}
        </Text>
        <Text numberOfLines={1} style={[type.weekDayDate, { flexShrink: 1 }]}>
          {heading.date}
        </Text>
      </View>
      <PressableScale
        label="Open the week"
        onPress={onOpenWeek}
        hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
        style={{
          height: 24,
          marginRight: -4,
          paddingLeft: 11,
          paddingRight: 9,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          borderRadius: 12,
          borderCurve: 'continuous',
          backgroundColor: colors.greenSoft,
        }}>
        <Text style={type.setGoal}>Week</Text>
        <Text style={[type.weekButtonChevron, { marginTop: -2 }]}>›</Text>
      </PressableScale>
    </View>
  );
}

function Chip({
  label,
  color,
  tint,
  selected,
  onPress,
}: {
  label: string;
  color: string;
  tint: string;
  selected: boolean;
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === 'kcal' ? 'Show kcal' : `Show ${label.toLowerCase()}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={{ top: 8, bottom: 8 }}
      pressRetentionOffset={16}>
      <Animated.View
        style={{
          height: 28,
          paddingLeft: 10,
          paddingRight: 11,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          borderRadius: 14,
          borderCurve: 'continuous',
          backgroundColor: selected ? tint : pressed ? colors.soft : colors.chipTrack,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: motion.press,
          transitionTimingFunction: BAR_EASING,
        }}>
        <Dot color={color} size={7} />
        <Text numberOfLines={1} style={selected ? type.chipOn : type.chip}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function Stub() {
  return (
    <View
      style={{
        width: CHART.bar,
        height: CHART.stub,
        borderRadius: 5,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.divider,
      }}
    />
  );
}

function Fill({ summary, metric }: { summary: DaySummary; metric: Metric }) {
  if (metric !== 'kcal') {
    const macro = MACROS.find((candidate) => candidate.key === metric);
    return <View style={{ flex: 1, backgroundColor: macro?.color }} />;
  }
  const split = macroSplit(summary.total);
  if (split === null) return <View style={{ flex: 1, backgroundColor: colors.chevron }} />;
  return (
    <>
      {MACROS.filter((macro) => split[macro.key] > 0).map((macro, index) => (
        <View
          key={macro.key}
          style={{
            flex: split[macro.key],
            backgroundColor: macro.color,
            borderBottomWidth: index === 0 ? 0 : SEPARATOR,
            borderBottomColor: colors.surface,
          }}
        />
      ))}
    </>
  );
}

function Column({
  summary,
  bar,
  metric,
  today,
  selected,
  noGoal,
  onPress,
}: {
  summary: DaySummary;
  bar: ChartBar;
  metric: Metric;
  today: Date;
  selected: boolean;
  noGoal: boolean;
  onPress: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const day = summary.day;
  const future = day.getTime() > today.getTime();
  const isToday = isSameDay(day, today);
  const duration = reduceMotion ? 0 : BAR_DURATION;
  const tickWidth = CHART.tick + CHART.tickRing * 2;
  const tickHeight = CHART.tickHeight + CHART.tickRing * 2;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describeColumn(summary, bar, metric, today)}
      accessibilityHint={selected || future ? undefined : 'Shows this day'}
      accessibilityState={{ selected, disabled: future }}
      disabled={future}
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
            {bar.kind === 'none' ? (
              <Stub />
            ) : (
              <Animated.View
                style={{
                  width: CHART.bar,
                  height: bar.height,
                  flexDirection: 'column-reverse',
                  overflow: 'hidden',
                  borderTopLeftRadius: 6,
                  borderTopRightRadius: 6,
                  borderBottomLeftRadius: 2,
                  borderBottomRightRadius: 2,
                  transitionProperty: 'height',
                  transitionDuration: duration,
                  transitionTimingFunction: BAR_EASING,
                }}>
                <Fill summary={summary} metric={metric} />
                {bar.hatch > 0 ? (
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bar.hatch }}>
                    <Hatch width={CHART.bar} height={bar.hatch} {...HATCH} />
                  </View>
                ) : null}
              </Animated.View>
            )}
            {bar.kind === 'bar' && bar.goalAt !== null ? (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  bottom: bar.goalAt - CHART.tickHeight / 2 - CHART.tickRing,
                  left: '50%',
                  marginLeft: -tickWidth / 2,
                  width: tickWidth,
                  height: tickHeight,
                  borderRadius: tickHeight / 2,
                  borderWidth: CHART.tickRing,
                  borderColor: colors.surface,
                  backgroundColor: colors.green,
                  transitionProperty: 'bottom',
                  transitionDuration: duration,
                  transitionTimingFunction: BAR_EASING,
                }}
              />
            ) : null}
            {selected && bar.kind === 'bar' ? (
              <Animated.Text
                key={metric}
                entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
                numberOfLines={1}
                style={[
                  type.chartValue,
                  { position: 'absolute', bottom: bar.top + VALUE_GAP, left: -12, right: -12, textAlign: 'center' },
                ]}>
                {formatValue(bar.value, metric)}
              </Animated.Text>
            ) : null}
          </View>
          {/* Android draws square corners when a mounted view gets its first background, so the label remounts. */}
          <View
            key={selected ? 'selected' : pressed ? 'pressed' : 'rest'}
            style={{
              marginTop: 5,
              marginHorizontal: 3,
              paddingTop: 3,
              paddingBottom: 2,
              alignItems: 'center',
              borderRadius: radius.chartLabel,
              borderCurve: 'continuous',
              backgroundColor: selected ? colors.greenSoft : pressed ? colors.soft : 'transparent',
            }}>
            <Text style={[type.dashboardLetter, selected ? { color: colors.greenInk } : null]}>
              {WEEKDAY_LETTERS[day.getDay()]}
            </Text>
            <Text
              style={[
                type.chartDate,
                selected ? { color: colors.greenInk } : future ? { color: colors.chartFutureDate } : null,
              ]}>
              {day.getDate()}
            </Text>
            <View style={{ height: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              {noGoal ? (
                <Text numberOfLines={1} style={type.dashboardNote}>
                  no goal
                </Text>
              ) : null}
              {isToday ? <Dot color={colors.green} size={4} /> : null}
            </View>
          </View>
        </>
      )}
    </Pressable>
  );
}

export function DashboardWeek({
  summaries,
  today,
  chosen,
  metric,
  onChoose,
  onMetric,
  onOpenWeek,
  onOpenGoal,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  chosen: Date;
  metric: Metric;
  onChoose: (day: Date) => void;
  onMetric: (metric: Metric) => void;
  onOpenWeek: () => void;
  onOpenGoal: () => void;
}) {
  const bars = chartBars(summaries, today, metric, CHART.barSpace);
  const chosenSummary = summaries.find((summary) => isSameDay(summary.day, chosen));

  return (
    <Card style={{ marginTop: 2, paddingTop: 11, paddingHorizontal: 14, paddingBottom: 12 }}>
      <Header day={chosen} today={today} onOpenWeek={onOpenWeek} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        {METRICS.map((item) => (
          <Chip
            key={item.key}
            label={item.label}
            color={item.color}
            tint={item.tint}
            selected={item.key === metric}
            onPress={() => onMetric(item.key)}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6, marginHorizontal: -4 }}>
        {summaries.map((summary, index) => (
          <Column
            key={summary.day.getTime()}
            summary={summary}
            bar={bars[index]}
            metric={metric}
            today={today}
            selected={isSameDay(summary.day, chosen)}
            noGoal={showsNoGoalNote(summaries, today, summary)}
            onPress={() => onChoose(summary.day)}
          />
        ))}
      </View>
      {chosenSummary !== undefined ? (
        <View style={{ marginTop: 8 }}>
          <GoalStrip summary={chosenSummary} isToday={isSameDay(chosen, today)} onOpenGoal={onOpenGoal} />
        </View>
      ) : null}
    </Card>
  );
}
