import { useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { addDays, formatCalories, formatWeek, isSameDay, startOfWeek } from '@/helpers/format';
import { type MacroSplit, macroSplit } from '@/helpers/macro-split';
import { colors, radius, sizes, type } from '@/theme';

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

export function fullDayName(day: Date): string {
  return DAY_NAMES[day.getDay()];
}

function shortMonth(day: Date): string {
  return MONTH_NAMES[day.getMonth()].slice(0, 3);
}

function weekWithoutYear(day: Date): string {
  const monday = startOfWeek(day);
  const sunday = addDays(monday, 6);
  const end = `${sunday.getDate()} ${shortMonth(sunday)}`;
  return monday.getMonth() === sunday.getMonth()
    ? `${monday.getDate()} – ${end}`
    : `${monday.getDate()} ${shortMonth(monday)} – ${end}`;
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

function Arrow({
  glyph,
  label,
  onPress,
  disabled,
  slopLeft = 10,
}: {
  glyph: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  slopLeft?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 12, bottom: 12, left: slopLeft, right: 10 }}
      style={({ pressed }) => ({ opacity: disabled ? 0.4 : pressed ? 0.5 : 1 })}>
      <Text style={type.weekRange}>{glyph}</Text>
    </Pressable>
  );
}

function TodayChip({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Today"
      accessibilityHint="Opens today"
      onPress={onPress}
      hitSlop={{ top: 11, bottom: 11, left: 8, right: 2 }}
      style={({ pressed }) => ({
        height: sizes.todayChip,
        justifyContent: 'center',
        paddingHorizontal: 8,
        borderRadius: radius.full,
        borderCurve: 'continuous',
        backgroundColor: colors.greenSoft,
        opacity: pressed ? 0.6 : 1,
      })}>
      <Text style={type.todayChip}>Today</Text>
    </Pressable>
  );
}

type Heading = { name: string; date: string; range: string };

function headings(day: Date, isToday: boolean): Heading[] {
  const name = isToday ? 'Today' : DAY_NAMES[day.getDay()];
  const dates = isToday
    ? [`${DAY_NAMES[day.getDay()]} ${day.getDate()} ${shortMonth(day)}`, `${day.getDate()} ${shortMonth(day)}`, '']
    : [`${day.getDate()} ${shortMonth(day)}`, String(day.getDate()), ''];
  const range = formatWeek(day);
  const short = weekWithoutYear(day);
  const list = dates.map((date) => ({ name, date, range }));
  if (short !== range) list.push({ name, date: '', range: short });
  return list;
}

function Header({
  heading,
  spoken,
  showToday,
  isCurrentWeek,
  onToday,
  onMoveWeek,
  natural,
}: {
  heading: Heading;
  spoken: string;
  showToday: boolean;
  isCurrentWeek: boolean;
  onToday: () => void;
  onMoveWeek: (weeks: -1 | 1) => void;
  natural?: boolean;
}) {
  return (
    <View
      style={{
        alignSelf: natural ? 'flex-start' : 'stretch',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingTop: 1,
        paddingHorizontal: 6,
        paddingBottom: 6,
      }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={spoken}
        style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, flexShrink: 1 }}>
        <Text numberOfLines={1} style={[type.weekDayName, { flexShrink: 1 }]}>
          {heading.name}
        </Text>
        {heading.date === '' ? null : (
          <Text numberOfLines={1} style={[type.weekDayDate, { flexShrink: 1 }]}>
            {heading.date}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {showToday ? <TodayChip onPress={onToday} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <Arrow glyph="‹" label="Previous week" onPress={() => onMoveWeek(-1)} slopLeft={showToday ? 6 : 10} />
          <Text accessibilityLabel={`Week of ${heading.range}`} numberOfLines={1} style={type.weekRange}>
            {heading.range}
          </Text>
          <Arrow glyph="›" label="Next week" onPress={() => onMoveWeek(1)} disabled={isCurrentWeek} />
        </View>
      </View>
    </View>
  );
}

function pickHeading(widths: readonly (number | undefined)[], room: number | null, count: number): number {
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
}: {
  day: Date;
  today: Date;
  week: readonly DaySummary[] | undefined;
  onOpenDay: (day: Date) => void;
  onMoveWeek: (weeks: -1 | 1) => void;
}) {
  const monday = startOfWeek(day);
  const days = LETTERS.map((letter, index) => ({ letter, day: addDays(monday, index) }));
  const isCurrentWeek = isSameDay(monday, startOfWeek(today));
  const isToday = isSameDay(day, today);
  const options = headings(day, isToday);
  const key = options.map((option) => `${option.name}|${option.date}|${option.range}`).join('/');
  const spoken = `${isToday ? 'Today, ' : ''}${DAY_NAMES[day.getDay()]} ${day.getDate()} ${MONTH_NAMES[day.getMonth()]}`;

  const [room, setRoom] = useState<number | null>(null);
  const [measured, setMeasured] = useState<{ key: string; widths: (number | undefined)[] }>({ key: '', widths: [] });
  const widths = measured.key === key ? measured.widths : [];
  const heading = options[pickHeading(widths, room, options.length)];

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

  const header = (option: Heading, natural?: boolean) => (
    <Header
      heading={option}
      spoken={spoken}
      showToday={!isToday}
      isCurrentWeek={isCurrentWeek}
      onToday={() => onOpenDay(today)}
      onMoveWeek={onMoveWeek}
      natural={natural}
    />
  );

  return (
    <Card style={{ marginTop: 4, paddingTop: 9, paddingHorizontal: 10, paddingBottom: 10 }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ position: 'absolute', top: 0, left: 0, width: MEASURE_WIDTH, opacity: 0, pointerEvents: 'none' }}>
        {options.map((option, index) => (
          <View key={index} onLayout={measure(index)} style={{ alignSelf: 'flex-start' }}>
            {header(option, true)}
          </View>
        ))}
      </View>
      <View onLayout={(event) => setRoom(event.nativeEvent.layout.width)}>{header(heading)}</View>
      <View style={{ flexDirection: 'row' }}>
        {days.map(({ letter, day: weekDay }) => (
          <DayCell
            key={weekDay.getTime()}
            day={weekDay}
            letter={letter}
            summary={week?.find((summary) => isSameDay(summary.day, weekDay))}
            future={weekDay.getTime() > today.getTime()}
            selected={isSameDay(weekDay, day)}
            onPress={() => onOpenDay(weekDay)}
          />
        ))}
      </View>
    </Card>
  );
}
