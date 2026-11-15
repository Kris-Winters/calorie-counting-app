import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { addDays, formatCalories, formatWeek, isSameDay, startOfWeek } from '@/helpers/format';
import { type MacroSplit, macroSplit } from '@/helpers/macro-split';
import { colors, motion, radius, shadows, sizes, type } from '@/theme';

import { Card, MACROS } from './cards';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const CENTER = sizes.ring / 2;
const RADIUS = CENTER - 3;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 1.5;
const OVER_GAP = 1.2;
const MIN_ARC = 2;
const FULL = CIRCUMFERENCE - GAP;
const DASHES = 16;
const DASH = (CIRCUMFERENCE / DASHES) * 0.45;
const MEASURE_WIDTH = 1000;
const SPARK = sizes.weekSpark;
const LINE_PADDING = { left: 11, right: 9 };
const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);

export function fullDayName(day: Date): string {
  return DAY_NAMES[day.getDay()];
}

function shortMonth(day: Date): string {
  return MONTH_NAMES[day.getMonth()].slice(0, 3);
}

type Arc = { from: number; to: number; color: string };

function point(at: number): string {
  const angle = at / RADIUS;
  return `${(CENTER + RADIUS * Math.sin(angle)).toFixed(2)} ${(CENTER - RADIUS * Math.cos(angle)).toFixed(2)}`;
}

function arcPath(from: number, to: number): string {
  const large = to - from > CIRCUMFERENCE / 2 ? 1 : 0;
  return `M ${point(from)} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${point(to)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function indexOfMax(values: number[]): number {
  return values.reduce((best, value, index) => (value > values[best] ? index : best), 0);
}

type Part = { color: string; share: number };

function partsOf(split: MacroSplit): Part[] {
  return MACROS.map((macro) => ({ color: macro.color, share: split[macro.key] })).filter((part) => part.share > 0);
}

function fitLengths(shares: number[], room: number): number[] {
  const lengths = shares.map(() => MIN_ARC);
  const pinned = new Set<number>();
  for (;;) {
    const free = shares.map((_, index) => index).filter((index) => !pinned.has(index));
    const freeShare = free.reduce((sum, index) => sum + shares[index], 0);
    const freeRoom = room - pinned.size * MIN_ARC;
    const short = free.filter((index) => (shares[index] / freeShare) * freeRoom < MIN_ARC);
    if (short.length === 0) {
      for (const index of free) lengths[index] = (shares[index] / freeShare) * freeRoom;
      return lengths;
    }
    for (const index of short) pinned.add(index);
  }
}

function macroArcs(split: MacroSplit | null, length: number): Arc[] {
  if (split === null) return [{ from: 0, to: length, color: colors.green }];
  let parts = partsOf(split);
  while (parts.length > 1 && length < parts.length * MIN_ARC + (parts.length - 1) * GAP) {
    const smallest = parts.reduce((min, part) => (part.share < min.share ? part : min));
    parts = parts.filter((part) => part !== smallest);
  }
  const lengths = fitLengths(
    parts.map((part) => part.share),
    length - (parts.length - 1) * GAP,
  );
  let from = 0;
  return parts.map((part, index) => {
    const arc = { from, to: from + lengths[index], color: part.color };
    from = arc.to + GAP;
    return arc;
  });
}

function dashCounts(shares: number[]): number[] {
  const exact = shares.map((share) => (share / 100) * DASHES);
  const counts = exact.map((value) => (value > 0 ? Math.max(1, Math.floor(value)) : 0));
  const total = () => counts.reduce((sum, count) => sum + count, 0);
  while (total() < DASHES) counts[indexOfMax(exact.map((value, index) => value - counts[index]))] += 1;
  while (total() > DASHES) counts[indexOfMax(counts)] -= 1;
  return counts;
}

function dashPath(first: number, count: number): string {
  return Array.from({ length: count }, (_, step) => {
    const from = ((first + step) * CIRCUMFERENCE) / DASHES;
    return arcPath(from, from + DASH);
  }).join(' ');
}

function dashedPaths(split: MacroSplit | null): { color: string; d: string }[] {
  if (split === null) return [{ color: colors.ringNoGoal, d: dashPath(0, DASHES) }];
  const parts = partsOf(split);
  const counts = dashCounts(parts.map((part) => part.share));
  let first = 0;
  return parts.map((part, index) => {
    const path = { color: part.color, d: dashPath(first, counts[index]) };
    first += counts[index];
    return path;
  });
}

function goalArcs(split: MacroSplit | null, ratio: number): { macros: Arc[]; over: Arc | null } {
  if (ratio <= 1) return { macros: macroArcs(split, clamp(ratio * CIRCUMFERENCE, MIN_ARC, FULL)), over: null };
  const overFrom = FULL - clamp(((ratio - 1) / ratio) * FULL, MIN_ARC, FULL - OVER_GAP - MIN_ARC);
  return {
    macros: macroArcs(split, overFrom - OVER_GAP),
    over: { from: overFrom, to: FULL, color: colors.over },
  };
}

type RingState =
  | { kind: 'empty' }
  | { kind: 'noGoal'; split: MacroSplit | null }
  | { kind: 'goal'; split: MacroSplit | null; ratio: number };

function ringState(summary: DaySummary | undefined, future: boolean): RingState {
  if (future || summary === undefined || !(summary.total.calories > 0)) return { kind: 'empty' };
  const split = macroSplit(summary.total);
  if (summary.goal === null || summary.goal.calories <= 0) return { kind: 'noGoal', split };
  return { kind: 'goal', split, ratio: summary.total.calories / summary.goal.calories };
}

function ringLabel(day: Date, summary: DaySummary | undefined, future: boolean, selected: boolean): string {
  const parts = [`${DAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTH_NAMES[day.getMonth()]}`];
  if (future) {
    parts.push('still to come');
  } else if (summary !== undefined) {
    const eaten = formatCalories(summary.total.calories);
    if (summary.goal === null) {
      parts.push(`${eaten} kcal, no goal`);
    } else {
      const left = summary.goal.calories - summary.total.calories;
      parts.push(
        `${eaten} of ${formatCalories(summary.goal.calories)} kcal`,
        left < 0 ? `${formatCalories(-left)} kcal over` : `${formatCalories(left)} kcal left`,
      );
    }
    const split = macroSplit(summary.total);
    if (split !== null) {
      parts.push(MACROS.map((macro) => `${split[macro.key]}% ${macro.label.toLowerCase()}`).join(', '));
    }
  }
  if (selected) parts.push('shown');
  return parts.join(', ');
}

function Ring({ state, selected }: { state: RingState; selected: boolean }) {
  const goal = state.kind === 'goal' ? goalArcs(state.split, state.ratio) : null;
  return (
    <Svg width={sizes.ring} height={sizes.ring}>
      <Circle
        cx={CENTER}
        cy={CENTER}
        r={RADIUS}
        fill={selected ? colors.surface : 'none'}
        stroke={state.kind === 'noGoal' ? 'none' : selected ? colors.surface : colors.soft}
        strokeWidth={sizes.ringStroke}
      />
      {state.kind === 'noGoal'
        ? dashedPaths(state.split).map((path) => (
            <Path
              key={path.color}
              d={path.d}
              fill="none"
              stroke={path.color}
              strokeWidth={sizes.ringNoGoalStroke}
            />
          ))
        : null}
      {goal?.macros.map((arc) => (
        <Path
          key={arc.color}
          d={arcPath(arc.from, arc.to)}
          fill="none"
          stroke={arc.color}
          strokeWidth={sizes.ringStroke}
        />
      ))}
      {goal?.over ? (
        <>
          <Path
            d={arcPath(goal.over.from - OVER_GAP, goal.over.from)}
            fill="none"
            stroke={colors.surface}
            strokeWidth={sizes.ringOverStroke}
          />
          <Path
            d={arcPath(goal.over.from, goal.over.to)}
            fill="none"
            stroke={goal.over.color}
            strokeWidth={sizes.ringOverStroke}
          />
        </>
      ) : null}
    </Svg>
  );
}

function DayCell({
  day,
  letter,
  summary,
  future,
  selected,
  onPress,
}: {
  day: Date;
  letter: string;
  summary: DaySummary | undefined;
  future: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={ringLabel(day, summary, future, selected)}
      accessibilityHint={future ? undefined : 'Opens this day'}
      accessibilityState={{ selected, disabled: future }}
      disabled={future}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        gap: 3,
        paddingTop: 4,
        paddingBottom: 5,
        borderRadius: radius.weekDay,
        borderCurve: 'continuous',
        backgroundColor: selected ? colors.greenSoft : pressed ? colors.soft : 'transparent',
      })}>
      <Text style={[type.weekdayLetter, selected ? { color: colors.greenInk } : null]}>{letter}</Text>
      <View style={{ width: sizes.ring, height: sizes.ring }}>
        <Ring state={ringState(summary, future)} selected={selected} />
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={[type.ringDay, future ? { color: colors.mute } : null]}>{day.getDate()}</Text>
        </View>
      </View>
    </Pressable>
  );
}

type SparkBar = { height: number; color: string };

function sparkBars(
  cells: readonly { day: Date; summary: DaySummary | undefined; future: boolean }[],
  today: Date,
): SparkBar[] {
  const kcal = cells.map((cell) => (cell.future ? 0 : Math.max(cell.summary?.total.calories ?? 0, 0)));
  const max = Math.max(...kcal);
  return cells.map((cell, index) => {
    const logged = kcal[index] > 0 && max > 0;
    const height = logged
      ? Math.max(SPARK.stub + 2, Math.round((kcal[index] / max) * SPARK.height * 10) / 10)
      : SPARK.stub;
    const color = isSameDay(cell.day, today) ? colors.green : logged ? colors.weekSpark : colors.weekSparkStub;
    return { height, color };
  });
}

function Spark({ bars, duration }: { bars: SparkBar[]; duration: number }) {
  return (
    <View style={{ height: SPARK.height, flexDirection: 'row', alignItems: 'flex-end', gap: SPARK.gap }}>
      {bars.map((bar, index) => (
        <Animated.View
          key={index}
          style={{
            width: SPARK.bar,
            height: bar.height,
            borderRadius: radius.weekSpark,
            backgroundColor: bar.color,
            transitionProperty: ['height', 'backgroundColor'],
            transitionDuration: duration,
            transitionTimingFunction: PRESS_EASING,
          }}
        />
      ))}
    </View>
  );
}

function WeekArrow({
  glyph,
  label,
  onPress,
  disabled,
  side,
}: {
  glyph: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  side: 'left' | 'right';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={side === 'left' ? { left: 10 } : { right: 10 }}
      style={({ pressed }) => ({
        width: sizes.weekArrow,
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingBottom: 12,
        opacity: disabled ? 0.35 : pressed ? 0.5 : 1,
      })}>
      <Text style={type.weekArrow}>{glyph}</Text>
    </Pressable>
  );
}

function TodayChip({ onPress, duration }: { onPress: () => void; duration: number }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Today"
      accessibilityHint="Opens today"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 8 }}
      style={{ marginLeft: 2 }}>
      <Animated.View
        style={{
          height: sizes.todayChip,
          justifyContent: 'center',
          paddingHorizontal: 8,
          borderRadius: radius.full,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor: colors.todayChipRing,
          backgroundColor: pressed ? colors.greenSoft : colors.surface,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: duration,
          transitionTimingFunction: PRESS_EASING,
        }}>
        <Text style={type.todayChip}>Today</Text>
      </Animated.View>
    </Pressable>
  );
}

type Line = { name: string; date: string; spark: boolean };

function lines(day: Date, isToday: boolean): Line[] {
  const texts = isToday
    ? [
        { name: 'Today', date: `${DAY_NAMES[day.getDay()]} ${day.getDate()} ${shortMonth(day)}` },
        { name: 'Today', date: `${day.getDate()} ${shortMonth(day)}` },
        { name: 'Today', date: '' },
      ]
    : [
        { name: `${DAY_NAMES[day.getDay()].slice(0, 3)} ${day.getDate()} ${shortMonth(day)}`, date: '' },
        { name: `${day.getDate()} ${shortMonth(day)}`, date: '' },
      ];
  return [{ ...texts[0], spark: true }, ...texts.map((text) => ({ ...text, spark: false }))];
}

function LineContent({
  line,
  spoken,
  bars,
  showToday,
  onToday,
  duration,
  natural,
}: {
  line: Line;
  spoken: string;
  bars: SparkBar[];
  showToday: boolean;
  onToday: () => void;
  duration: number;
  natural?: boolean;
}) {
  return (
    <View
      style={{
        alignSelf: natural ? 'flex-start' : 'stretch',
        flexGrow: natural ? 0 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        pointerEvents: 'box-none',
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1, pointerEvents: 'box-none' }}>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={spoken}
          style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, flexShrink: 1, pointerEvents: 'none' }}>
          <Text numberOfLines={1} style={[type.weekDayName, { flexShrink: 1 }]}>
            {line.name}
          </Text>
          {line.date === '' ? null : (
            <Text numberOfLines={1} style={[type.weekDayDate, { flexShrink: 1 }]}>
              {line.date}
            </Text>
          )}
        </View>
        {showToday ? <TodayChip onPress={onToday} duration={duration} /> : null}
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 7, pointerEvents: 'none' }}>
        {line.spark ? <Spark bars={bars} duration={duration} /> : null}
        <Text style={type.weekLineLabel}>Week</Text>
        <Text style={[type.weekLineChevron, { marginLeft: -1, marginTop: -2 }]}>›</Text>
      </View>
    </View>
  );
}

function pickLine(widths: readonly (number | undefined)[], room: number | null, count: number): number {
  if (room === null) return 0;
  for (let index = 0; index < count; index++) {
    const width = widths[index];
    if (width === undefined) return 0;
    if (width <= room + 0.5) return index;
  }
  return count - 1;
}

export function WeekStrip({
  day,
  today,
  week,
  onOpenDay,
  onMoveWeek,
  onOpenWeek,
}: {
  day: Date;
  today: Date;
  week: readonly DaySummary[] | undefined;
  onOpenDay: (day: Date) => void;
  onMoveWeek: (weeks: -1 | 1) => void;
  onOpenWeek: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const duration = reduceMotion ? 0 : motion.press;
  const monday = startOfWeek(day);
  const cells = LETTERS.map((letter, index) => {
    const cellDay = addDays(monday, index);
    return {
      letter,
      day: cellDay,
      summary: week?.find((summary) => isSameDay(summary.day, cellDay)),
      future: cellDay.getTime() > today.getTime(),
    };
  });
  const bars = sparkBars(cells, today);
  const isCurrentWeek = isSameDay(monday, startOfWeek(today));
  const isToday = isSameDay(day, today);
  const options = lines(day, isToday);
  const key = options.map((option) => `${option.name}|${option.date}|${option.spark}`).join('/');
  const spoken = `${isToday ? 'Today, ' : ''}${DAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTH_NAMES[day.getMonth()]}`;

  const [pressed, setPressed] = useState(false);
  const [room, setRoom] = useState<number | null>(null);
  const [measured, setMeasured] = useState<{ key: string; widths: (number | undefined)[] }>({ key: '', widths: [] });
  const widths = measured.key === key ? measured.widths : [];
  const line = options[pickLine(widths, room, options.length)];

  const measure = (index: number) => (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setMeasured((previous) => {
      const known = previous.key === key ? previous.widths : [];
      if (known[index] === width) return previous;
      const next = [...known];
      next[index] = width;
      return { key, widths: next };
    });
  };

  const content = (option: Line, natural?: boolean) => (
    <LineContent
      line={option}
      spoken={spoken}
      bars={bars}
      showToday={!isToday}
      onToday={() => onOpenDay(today)}
      duration={duration}
      natural={natural}
    />
  );

  return (
    <Card style={{ marginTop: 4, paddingTop: 7, paddingHorizontal: 8, paddingBottom: 8 }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, left: 0, width: MEASURE_WIDTH, opacity: 0, pointerEvents: 'none' }}>
        {options.map((option, index) => (
          <View key={index} onLayout={measure(index)} style={{ alignSelf: 'flex-start' }}>
            {content(option, true)}
          </View>
        ))}
      </View>
      <Animated.View
        style={{
          height: sizes.weekLine,
          marginBottom: 4,
          borderRadius: radius.weekLine,
          borderCurve: 'continuous',
          backgroundColor: pressed ? colors.greenSoft : colors.weekLine,
          boxShadow: pressed ? shadows.weekLinePressed : undefined,
          transform: [{ scale: pressed ? 0.985 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: duration,
          transitionTimingFunction: PRESS_EASING,
        }}>
        <View
          onLayout={(event) => setRoom(event.nativeEvent.layout.width - LINE_PADDING.left - LINE_PADDING.right)}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: LINE_PADDING.left,
            paddingRight: LINE_PADDING.right,
            zIndex: 1,
            pointerEvents: 'box-none',
          }}>
          {content(line)}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open the week of ${formatWeek(day)}`}
          onPress={onOpenWeek}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          hitSlop={{ top: 7, left: 8, right: 8, bottom: 0 }}
          pressRetentionOffset={16}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View style={{ flexDirection: 'row' }}>
        <WeekArrow glyph="‹" label="Previous week" side="left" onPress={() => onMoveWeek(-1)} />
        {cells.map((cell) => (
          <DayCell
            key={cell.day.getTime()}
            day={cell.day}
            letter={cell.letter}
            summary={cell.summary}
            future={cell.future}
            selected={isSameDay(cell.day, day)}
            onPress={() => onOpenDay(cell.day)}
          />
        ))}
        <WeekArrow
          glyph="›"
          label="Next week"
          side="right"
          onPress={() => onMoveWeek(1)}
          disabled={isCurrentWeek}
        />
      </View>
    </Card>
  );
}
