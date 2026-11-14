import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { addDays, formatCalories, formatWeek, isSameDay, startOfWeek } from '@/helpers/format';
import { colors, radius, sizes, type } from '@/theme';

import { Card } from './cards';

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
const RADIUS = CENTER - 2.5;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const NO_GOAL_DASH = '2.5 3.2';

export function fullDayName(day: Date): string {
  return DAY_NAMES[day.getDay()];
}

type RingState =
  | { kind: 'plain' }
  | { kind: 'noGoal' }
  | { kind: 'goal'; filled: number; over: number };

function ringState(summary: DaySummary | undefined, future: boolean): RingState {
  if (future || summary === undefined) return { kind: 'plain' };
  if (summary.goal === null || summary.goal.calories <= 0) return { kind: 'noGoal' };
  const ratio = summary.total.calories / summary.goal.calories;
  return { kind: 'goal', filled: Math.min(ratio, 1), over: Math.min(Math.max(ratio - 1, 0), 1) };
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
  }
  if (selected) parts.push('shown');
  return parts.join(', ');
}

function Ring({ state, selected }: { state: RingState; selected: boolean }) {
  const fill = selected ? colors.surface : 'none';
  const circle = { cx: CENTER, cy: CENTER, r: RADIUS };
  const arc = (length: number, color: string) => (
    <Circle
      {...circle}
      fill="none"
      stroke={color}
      strokeWidth={sizes.ringStroke}
      strokeLinecap="round"
      strokeDasharray={`${length * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
    />
  );
  return (
    <Svg width={sizes.ring} height={sizes.ring}>
      <G transform={`rotate(-90 ${CENTER} ${CENTER})`}>
        {state.kind === 'noGoal' ? (
          <Circle
            {...circle}
            fill={fill}
            stroke={colors.ringNoGoal}
            strokeWidth={sizes.ringNoGoalStroke}
            strokeDasharray={NO_GOAL_DASH}
          />
        ) : (
          <Circle
            {...circle}
            fill={fill}
            stroke={
              state.kind === 'goal' && state.over > 0 ? colors.green : selected ? colors.surface : colors.soft
            }
            strokeWidth={sizes.ringStroke}
          />
        )}
        {state.kind === 'goal' && state.over === 0 && state.filled > 0 ? arc(state.filled, colors.green) : null}
        {state.kind === 'goal' && state.over > 0 ? arc(state.over, colors.over) : null}
      </G>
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
      hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
      style={({ pressed }) => ({ opacity: disabled ? 0.4 : pressed ? 0.5 : 1 })}>
      <Text style={type.weekRange}>{glyph}</Text>
    </Pressable>
  );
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
  const monday = startOfWeek(day);
  const days = LETTERS.map((letter, index) => ({ letter, day: addDays(monday, index) }));
  const isCurrentWeek = isSameDay(monday, startOfWeek(today));
  const range = formatWeek(day);

  return (
    <Card style={{ marginTop: 4, paddingTop: 9, paddingHorizontal: 10, paddingBottom: 10 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 6,
          paddingBottom: 6,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Arrow glyph="‹" label="Previous week" onPress={() => onMoveWeek(-1)} />
          <Text accessibilityRole="header" accessibilityLabel={`Week of ${range}`} style={type.weekRange}>
            {range}
          </Text>
          <Arrow glyph="›" label="Next week" onPress={() => onMoveWeek(1)} disabled={isCurrentWeek} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Week overview"
          accessibilityHint="Opens the totals of this week"
          onPress={onOpenWeek}
          hitSlop={10}
          style={({ pressed }) => ({
            marginRight: -8,
            paddingVertical: 1,
            paddingHorizontal: 8,
            opacity: pressed ? 0.5 : 1,
          })}>
          <Text style={type.weekLink}>Week ›</Text>
        </Pressable>
      </View>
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
