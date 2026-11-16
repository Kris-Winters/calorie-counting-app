import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { cubicBezier, FadeIn, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { type ChartBar, chartBars, dayHeading, type Metric, showsNoGoalNote } from '@/helpers/dashboard';
import { formatCalories, formatLongDay, formatWholeGrams, isSameDay, startOfWeek, toDayKey } from '@/helpers/format';
import { macroSplit } from '@/helpers/macro-split';
import { useLoader } from '@/helpers/use-loader';
import { sameWeekdayOnPage } from '@/helpers/week-pages';
import { mealService } from '@/setup/meal-service';
import { colors, motion, radius, sizes, type } from '@/theme';

import { Card, Dash, Dot, MACROS } from './cards';
import { GoalStrip } from './goal-card';
import { WeekPager } from './week-pager';

const CHART = sizes.dashboardChart;
const VALUE_GAP = 6;
const SEPARATOR = 1.5;
const HATCH = { stroke: 1.6, period: 4.2 } as const;
const BAR_EASING = cubicBezier(0.23, 1, 0.32, 1);
const BAR_DURATION = 260;
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const LABEL = { gap: 5, top: 3, bottom: 2, note: 11 } as const;
const COLUMN_HEIGHT =
  CHART.area + LABEL.gap + LABEL.top + type.dashboardLetter.lineHeight + type.chartDate.lineHeight + LABEL.note + LABEL.bottom;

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

function Header({ day, today }: { day: Date; today: Date }) {
  const heading = dayHeading(day, today);
  return (
    <View
      style={{
        height: 24,
        marginBottom: 9,
        paddingLeft: 2,
        flexDirection: 'row',
        alignItems: 'center',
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
          gap: 3,
          borderRadius: 14,
          borderCurve: 'continuous',
          backgroundColor: selected ? tint : pressed ? colors.soft : colors.chipTrack,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: motion.press,
          transitionTimingFunction: BAR_EASING,
        }}>
        <Dash color={color} />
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
        borderColor: colors.chartMark,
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
              borderBottomColor: colors.line,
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
          <View
            style={{
              marginTop: LABEL.gap,
              marginHorizontal: 3,
              paddingTop: LABEL.top,
              paddingBottom: LABEL.bottom,
              alignItems: 'center',
            }}>
            {/* Android draws square corners when a mounted view gets its first background, so the backdrop remounts. The label must not: removing the view under the finger cancels the tap. */}
            {selected || pressed ? (
              <View
                key={selected ? 'selected' : 'pressed'}
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  borderRadius: radius.chartLabel,
                  borderCurve: 'continuous',
                  backgroundColor: selected ? colors.greenSoft : colors.soft,
                }}
              />
            ) : null}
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
            <View style={{ height: LABEL.note, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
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

function WeekBars({
  monday,
  thisWeek,
  today,
  chosen,
  metric,
  onChoose,
  onLoaded,
}: {
  monday: Date;
  thisWeek: readonly DaySummary[];
  today: Date;
  chosen: Date;
  metric: Metric;
  onChoose: (day: Date) => void;
  onLoaded: (monday: string, summaries: readonly DaySummary[]) => void;
}) {
  const mondayKey = toDayKey(monday);
  const isThisWeek = isSameDay(monday, startOfWeek(today));
  const own = useLoader(`dashboard week ${mondayKey}`, () => mealService.weekOverview(monday));
  const summaries = isThisWeek ? thisWeek : own.data;

  useEffect(() => {
    if (!isThisWeek && own.data !== undefined) onLoaded(mondayKey, own.data);
  }, [isThisWeek, own.data, mondayKey, onLoaded]);

  if (summaries === undefined) return <View style={{ height: COLUMN_HEIGHT }} />;
  const bars = chartBars(summaries, today, metric, CHART.barSpace);
  return (
    <View style={{ flexDirection: 'row' }}>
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
  );
}

export function DashboardWeek({
  summaries,
  today,
  chosen,
  metric,
  paging = true,
  onChoose,
  onMetric,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  chosen: Date;
  metric: Metric;
  paging?: boolean;
  onChoose: (day: Date) => void;
  onMetric: (metric: Metric) => void;
}) {
  const [pastWeeks, setPastWeeks] = useState<Readonly<Record<string, readonly DaySummary[]>>>({});
  const chosenWeek = isSameDay(startOfWeek(chosen), startOfWeek(today))
    ? summaries
    : pastWeeks[toDayKey(startOfWeek(chosen))];
  const chosenSummary = chosenWeek?.find((summary) => isSameDay(summary.day, chosen));

  const remember = (monday: string, week: readonly DaySummary[]) => {
    setPastWeeks((known) => (known[monday] === week ? known : { ...known, [monday]: week }));
  };

  return (
    <Card style={{ paddingTop: 11, paddingHorizontal: 14, paddingBottom: 12 }}>
      <Header day={chosen} today={today} />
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
      <WeekPager
        shown={chosen}
        today={today}
        enabled={paging}
        style={{ marginTop: 6, marginHorizontal: -4 }}
        renderWeek={(monday) => (
          <WeekBars
            monday={monday}
            thisWeek={summaries}
            today={today}
            chosen={chosen}
            metric={metric}
            onChoose={onChoose}
            onLoaded={remember}
          />
        )}
        onSettle={(page) => onChoose(sameWeekdayOnPage(chosen, page, today))}
      />
      {chosenSummary !== undefined ? (
        <View style={{ marginTop: 8 }}>
          <GoalStrip summary={chosenSummary} isToday={isSameDay(chosen, today)} />
        </View>
      ) : null}
    </Card>
  );
}
