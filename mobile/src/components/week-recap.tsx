import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { formatCalories, formatWholeGrams } from '@/helpers/format';
import { type StreakDot, type WeekBudget, weekBudget, weekHighlights } from '@/helpers/week-recap';
import { colors, radius, sizes, spacing, type } from '@/theme';

import { Card } from './cards';
import { Flame } from './icon';

const RING = sizes.weekBudgetRing;
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

function shortDay(day: Date): string {
  return `${WEEKDAY_SHORT[day.getDay()]} ${day.getDate()}`;
}

function SectionHeader({ title, aside }: { title: string; aside?: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: spacing.lg,
        marginBottom: 9,
        marginHorizontal: 6,
      }}>
      <Text accessibilityRole="header" style={type.section}>
        {title}
      </Text>
      {aside !== undefined ? <Text style={[type.section, { fontFamily: type.smallLabel.fontFamily }]}>{aside}</Text> : null}
    </View>
  );
}

function BudgetRing({ budget }: { budget: WeekBudget }) {
  const center = RING.size / 2;
  const circumference = 2 * Math.PI * RING.radius;
  const letterRadius = RING.radius + RING.stroke / 2 + RING.letterGap;

  const pieces = budget.pieces.map((piece, index) => {
    const before = budget.pieces.slice(0, index).reduce((sum, other) => sum + other.share, 0);
    const start = RING.gap / 2 + before * circumference;
    const length = Math.max(0, piece.share * circumference - RING.gap);
    const middle = ((start + length / 2) / circumference) * 2 * Math.PI - Math.PI / 2;
    return {
      piece,
      length,
      rotation: (start / circumference) * 360,
      letter: { x: center + Math.cos(middle) * letterRadius, y: center + Math.sin(middle) * letterRadius },
    };
  });

  const arc = (key: string, rotation: number, length: number, color: string) => (
    <G key={key} rotation={rotation} origin={`${center}, ${center}`}>
      <Circle
        cx={center}
        cy={center}
        r={RING.radius}
        fill="none"
        stroke={color}
        strokeWidth={RING.stroke}
        strokeDasharray={`${length} ${circumference}`}
      />
    </G>
  );

  const value = budget.result.kind === 'over' ? 'kcal over' : budget.result.kind === 'under' ? 'kcal under' : 'kcal left';

  return (
    <View style={{ width: RING.size, height: RING.size }}>
      <Svg width={RING.size} height={RING.size} accessible={false}>
        <G rotation={-90} origin={`${center}, ${center}`}>
          {pieces.map(({ piece, length, rotation }) => [
            arc(`track${piece.day.getTime()}`, rotation, length, colors.soft),
            piece.filled > 0 ? arc(`fill${piece.day.getTime()}`, rotation, length * piece.filled, colors.green) : null,
            piece.over
              ? arc(
                  `over${piece.day.getTime()}`,
                  rotation + ((length - RING.overTip) / circumference) * 360,
                  RING.overTip,
                  colors.over,
                )
              : null,
          ])}
        </G>
      </Svg>
      {pieces.map(({ piece, letter }) => (
        <Text
          key={piece.day.getTime()}
          style={[
            type.weekdayLetter,
            {
              position: 'absolute',
              left: letter.x - 8,
              top: letter.y - 7,
              width: 16,
              textAlign: 'center',
            },
            piece.today ? { color: colors.greenInk, fontFamily: type.weekLineLabel.fontFamily } : null,
          ]}>
          {WEEKDAY_LETTERS[piece.day.getDay()]}
        </Text>
      ))}
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={type.recapRingValue}>{formatCalories(budget.result.kcal)}</Text>
        <Text style={[type.recapRingUnit, { marginTop: 3 }]}>{value}</Text>
      </View>
    </View>
  );
}

function BudgetRow({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View>
      <Text style={type.smallLabel}>{label}</Text>
      <Text numberOfLines={1} style={[type.recapValue, { marginTop: 1 }]}>
        {value} <Text style={type.tileUnit}>{unit}</Text>
      </Text>
    </View>
  );
}

function spokenBudget(budget: WeekBudget): string {
  const result =
    budget.result.kind === 'over'
      ? `${formatCalories(budget.result.kcal)} kcal over`
      : budget.result.kind === 'under'
        ? `${formatCalories(budget.result.kcal)} kcal under`
        : `${formatCalories(budget.result.kcal)} kcal left`;
  const days = budget.daysLeft === null ? '' : `, ${budget.daysLeft.count} days left: ${budget.daysLeft.names}`;
  return `Week budget, ${formatCalories(budget.eaten)} of ${formatCalories(budget.budget)} kcal eaten, ${result}${days}`;
}

export function WeekBudgetCard({ summaries, today }: { summaries: readonly DaySummary[]; today: Date }) {
  const budget = weekBudget(summaries, today);
  if (budget === null) return null;

  return (
    <>
      <SectionHeader title="Week budget" aside={budget.range} />
      <Card style={{ paddingVertical: spacing.md, paddingHorizontal: spacing.md }}>
        <View
          accessible
          accessibilityLabel={spokenBudget(budget)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <BudgetRing budget={budget} />
          <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
            <BudgetRow label="Eaten" value={formatCalories(budget.eaten)} unit="kcal" />
            <BudgetRow label="Week budget" value={formatCalories(budget.budget)} unit="kcal" />
            {budget.daysLeft !== null ? (
              <BudgetRow label="Days left" value={String(budget.daysLeft.count)} unit={budget.daysLeft.names} />
            ) : (
              <BudgetRow label="Days with a goal" value={String(budget.goalDays)} unit="of 7" />
            )}
          </View>
        </View>
      </Card>
    </>
  );
}

function StreakDots({ dots, days }: { dots: readonly StreakDot[]; days: readonly Date[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5, marginTop: spacing.sm }}>
      {dots.map((dot, index) => (
        <View key={days[index].getTime()} style={{ alignItems: 'center', gap: 3 }}>
          <View
            style={{
              width: sizes.streakDot,
              height: sizes.streakDot,
              borderRadius: sizes.streakDot / 2,
              backgroundColor: dot === 'logged' ? colors.green : dot === 'missed' ? colors.soft : 'transparent',
              borderWidth: dot === 'future' ? 1.5 : 0,
              borderStyle: 'dashed',
              borderColor: colors.chevron,
            }}
          />
          <Text style={type.tileRingLetter}>{WEEKDAY_LETTERS[days[index].getDay()]}</Text>
        </View>
      ))}
    </View>
  );
}

function HighlightTile({
  label,
  day,
  detail,
  spoken,
  onOpen,
}: {
  label: string;
  day: Date;
  detail: ReactNode;
  spoken: string;
  onOpen: (day: Date) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityHint="Opens this day"
      onPress={() => onOpen(day)}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, opacity: pressed ? 0.6 : 1 })}>
      <Card style={{ paddingTop: 13, paddingHorizontal: 14, paddingBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text numberOfLines={1} style={[type.tileLabel, { flex: 1 }]}>
            {label}
          </Text>
          <Text style={type.itemChevron}>›</Text>
        </View>
        <Text numberOfLines={1} style={[type.highlightValue, { marginTop: 2 }]}>
          {shortDay(day)}
        </Text>
        <Text numberOfLines={1} style={[type.tileUnit, { marginTop: 3 }]}>
          {detail}
        </Text>
      </Card>
    </Pressable>
  );
}

export function WeekHighlights({
  summaries,
  today,
  onOpen,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  onOpen: (day: Date) => void;
}) {
  const { streak, closest, mostProtein } = weekHighlights(summaries, today);
  if (streak === null && closest === null && mostProtein === null) return null;
  const days = summaries.map((summary) => summary.day);

  return (
    <>
      <SectionHeader title="Highlights" />
      <View style={{ gap: 10 }}>
        {streak !== null ? (
          <Card style={{ paddingVertical: 13, paddingHorizontal: 14 }}>
            <View
              accessible
              accessibilityLabel={`${COUNT_WORDS[streak.days]} days in a row with something logged`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View
                style={{
                  width: sizes.flameTile,
                  height: sizes.flameTile,
                  borderRadius: radius.weekDay,
                  backgroundColor: colors.flameTile,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Flame size={24} />
              </View>
              <View>
                <Text style={type.highlightValue}>{streak.days} days in a row</Text>
                <StreakDots dots={streak.dots} days={days} />
              </View>
            </View>
          </Card>
        ) : null}
        {closest !== null || mostProtein !== null ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {closest !== null ? (
              <HighlightTile
                label="Closest to goal"
                day={closest.day}
                spoken={`Closest to goal: ${WEEKDAY_NAMES[closest.day.getDay()]} ${closest.day.getDate()}, ${formatCalories(closest.eaten)} of ${formatCalories(closest.goal)} kcal`}
                detail={
                  <>
                    <Text style={{ color: colors.ink, fontFamily: type.label.fontFamily }}>
                      {formatCalories(closest.eaten)}
                    </Text>{' '}
                    of {formatCalories(closest.goal)} kcal
                  </>
                }
                onOpen={onOpen}
              />
            ) : null}
            {mostProtein !== null ? (
              <HighlightTile
                label="Most protein"
                day={mostProtein.day}
                spoken={`Most protein: ${WEEKDAY_NAMES[mostProtein.day.getDay()]} ${mostProtein.day.getDate()}, ${formatWholeGrams(mostProtein.protein)} grams`}
                detail={
                  <>
                    <Text style={{ color: colors.ink, fontFamily: type.label.fontFamily }}>
                      {formatWholeGrams(mostProtein.protein)} g
                    </Text>
                    {mostProtein.goal !== null ? ` of ${formatWholeGrams(mostProtein.goal)} g` : ''}
                  </>
                }
                onOpen={onOpen}
              />
            ) : null}
          </View>
        ) : null}
      </View>
    </>
  );
}
