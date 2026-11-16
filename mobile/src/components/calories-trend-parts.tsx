import { type ReactNode, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import {
  RANGE_NAMES,
  rangeLabel,
  shortDay,
  TREND_RANGES,
  type TrendRange,
  type TrendSummary,
} from '@/helpers/calories-trend';
import { formatCalories } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

const SLIDE_EASING = cubicBezier(0.23, 1, 0.32, 1);
const SEGMENT_PADDING = 4;
const BIG_NUMBER_INSET = 3;

export function RangeSwitch({
  range,
  available,
  onChange,
}: {
  range: TrendRange;
  available: readonly TrendRange[];
  onChange: (range: TrendRange) => void;
}) {
  const [width, setWidth] = useState(0);
  const reduceMotion = useReducedMotion();
  const itemWidth = (width - SEGMENT_PADDING * 2) / TREND_RANGES.length;
  const index = TREND_RANGES.indexOf(range);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{
        height: sizes.segment,
        marginTop: spacing.xxs,
        padding: SEGMENT_PADDING,
        flexDirection: 'row',
        borderRadius: radius.segment,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: SEGMENT_PADDING,
            bottom: SEGMENT_PADDING,
            left: SEGMENT_PADDING,
            width: itemWidth,
            borderRadius: radius.segmentItem,
            borderCurve: 'continuous',
            backgroundColor: colors.greenSoft,
            transform: [{ translateX: index * itemWidth }],
            transitionProperty: 'transform',
            transitionDuration: reduceMotion ? 0 : motion.sheetClose,
            transitionTimingFunction: SLIDE_EASING,
          }}
        />
      ) : null}
      {TREND_RANGES.map((item) => {
        const selected = item === range;
        const disabled = !available.includes(item);
        return (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityLabel={RANGE_NAMES[item]}
            accessibilityHint={disabled ? 'Not enough days logged yet' : undefined}
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(item)}
            hitSlop={{ top: 6, bottom: 6 }}
            style={({ pressed }) => ({
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.segmentItem,
              borderCurve: 'continuous',
              backgroundColor: pressed && !selected ? colors.soft : 'transparent',
            })}>
            <Text style={[selected ? type.segmentOn : type.segment, disabled ? { color: colors.segmentOff } : null]}>
              {item}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function TrendHeader({ summary, today }: { summary: TrendSummary; today: Date }) {
  if (summary.average === null || summary.from === null || summary.to === null) return null;
  const range = rangeLabel(summary.from, summary.to, today);
  return (
    <View
      accessible
      accessibilityLabel={`An average day: ${formatCalories(summary.average)} kcal, ${range.replace('–', 'to')}`}
      style={{ paddingTop: spacing.md - BIG_NUMBER_INSET, paddingHorizontal: spacing.xs, paddingBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7 }}>
        <Text numberOfLines={1} style={type.bigNumber}>
          {formatCalories(summary.average)}
        </Text>
        <Text style={type.trendUnit}>kcal</Text>
      </View>
      <Text numberOfLines={1} style={[type.weekDayDate, { marginTop: 7 - BIG_NUMBER_INSET }]}>
        An average day · {range}
      </Text>
    </View>
  );
}

export function EmptyTrendHeader({ todayLogged }: { todayLogged: boolean }) {
  return (
    <View accessible style={{ paddingTop: spacing.md, paddingHorizontal: spacing.xs, paddingBottom: 12 }}>
      <Text accessibilityRole="header" style={type.introTitle}>
        Your trend starts here
      </Text>
      <Text style={[type.introText, { marginTop: spacing.xs }]}>
        {todayLogged
          ? 'Today becomes your first dot once the day is done.'
          : 'Log what you eat and every day becomes a dot.'}
      </Text>
    </View>
  );
}

function Cell({
  label,
  spoken,
  right,
  bottom,
  children,
}: {
  label: string;
  spoken: string;
  right?: boolean;
  bottom?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{
        flex: 1,
        minWidth: 0,
        paddingTop: 11,
        paddingRight: 12,
        paddingBottom: 10,
        paddingLeft: spacing.md,
        borderRightWidth: right ? 1 : 0,
        borderBottomWidth: bottom ? 1 : 0,
        borderColor: colors.line,
      }}>
      <Text numberOfLines={1} style={type.tileLabel}>
        {label}
      </Text>
      {children}
    </View>
  );
}

function Value({ number, unit, color }: { number: string; unit: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
      <Text numberOfLines={1} style={[type.trendStat, color !== undefined ? { color } : null]}>
        {number}
      </Text>
      <Text numberOfLines={1} style={[type.tileUnit, { flexShrink: 1 }]}>
        {unit}
      </Text>
    </View>
  );
}

function Sub({ children }: { children: string }) {
  return (
    <Text numberOfLines={1} style={[type.trendStatSub, { marginTop: 3 }]}>
      {children}
    </Text>
  );
}

function SetGoalPill({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Set a goal"
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => ({
        alignSelf: 'flex-start',
        height: sizes.trendStatPill,
        marginTop: 2,
        paddingHorizontal: 9,
        justifyContent: 'center',
        borderRadius: radius.trendStatPill,
        backgroundColor: colors.greenSoft,
        opacity: pressed ? 0.7 : 1,
      })}>
      <Text style={type.trendSetGoal}>Set a goal ›</Text>
    </Pressable>
  );
}

function AgainstGoal({
  summary,
  todayHasGoal,
  onSetGoal,
}: {
  summary: TrendSummary;
  todayHasGoal: boolean;
  onSetGoal: () => void;
}) {
  const against = summary.againstGoal;
  if (against === null) {
    return (
      <View
        style={{
          flex: 1,
          minWidth: 0,
          paddingTop: 11,
          paddingRight: 12,
          paddingBottom: 10,
          paddingLeft: spacing.md,
        }}>
        <View accessible accessibilityLabel={`Against the goal: ${todayHasGoal ? 'no days yet, counts from tomorrow' : 'no goal yet'}`}>
          <Text numberOfLines={1} style={type.tileLabel}>
            Against the goal
          </Text>
          <Text numberOfLines={1} style={[type.trendStatEmpty, { marginTop: 4 }]}>
            {todayHasGoal ? 'No days yet' : 'No goal yet'}
          </Text>
        </View>
        {todayHasGoal ? <Sub>Counts from tomorrow</Sub> : <SetGoalPill onPress={onSetGoal} />}
      </View>
    );
  }
  if (against.side === 'on') {
    return (
      <Cell label="Against the goal" spoken="Against the goal: right on it, a day on average">
        <Text numberOfLines={1} style={[type.trendStat, { color: colors.green, marginTop: 4 }]}>
          Right on it
        </Text>
        <Sub>A day, on average</Sub>
      </Cell>
    );
  }
  return (
    <Cell
      label="Against the goal"
      spoken={`Against the goal: ${formatCalories(against.kcal)} kcal ${against.side}, a day on average`}>
      <Value
        number={formatCalories(against.kcal)}
        unit={`kcal ${against.side}`}
        color={against.side === 'under' ? colors.green : colors.ink}
      />
      <Sub>A day, on average</Sub>
    </Cell>
  );
}

export function TrendStats({
  summary,
  today,
  todayHasGoal,
  onSetGoal,
}: {
  summary: TrendSummary;
  today: Date;
  todayHasGoal: boolean;
  onSetGoal: () => void;
}) {
  const { highest, lowest } = summary;
  if (highest === null || lowest === null) return null;
  return (
    <View
      style={{
        marginTop: 10,
        overflow: 'hidden',
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <View style={{ flexDirection: 'row' }}>
        <Cell
          label="Highest day"
          spoken={`Highest day: ${formatCalories(highest.kcal)} kcal, ${shortDay(highest.day, today)}`}
          right
          bottom>
          <Value number={formatCalories(highest.kcal)} unit="kcal" />
          <Sub>{shortDay(highest.day, today)}</Sub>
        </Cell>
        <Cell
          label="Lowest day"
          spoken={`Lowest day: ${formatCalories(lowest.kcal)} kcal, ${shortDay(lowest.day, today)}`}
          bottom>
          <Value number={formatCalories(lowest.kcal)} unit="kcal" />
          <Sub>{shortDay(lowest.day, today)}</Sub>
        </Cell>
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Cell
          label="Days logged"
          spoken={`Days logged: ${summary.logged} of ${summary.counted}. Today not counted yet`}
          right>
          <Value number={String(summary.logged)} unit={`of ${summary.counted}`} />
          <Sub>Today not counted yet</Sub>
        </Cell>
        <AgainstGoal summary={summary} todayHasGoal={todayHasGoal} onSetGoal={onSetGoal} />
      </View>
    </View>
  );
}
