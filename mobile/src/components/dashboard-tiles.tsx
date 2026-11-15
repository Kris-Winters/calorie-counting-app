import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import type { DaySummary } from '@/domain/shared/DaySummary';
import { daysWithinGoal, type GoalRing, goalRing } from '@/helpers/dashboard';
import { isSameDay } from '@/helpers/format';
import type { Loaded } from '@/helpers/use-loader';
import { colors, fonts, sizes, type } from '@/theme';

import { CaffeineTile } from './caffeine-tile';
import { CaloriesTrendTile } from './calories-trend-tile';
import { Card } from './cards';
import { MicrosTile } from './micros-tile';

const TILE_HEIGHT = 116;
const RING_STROKE = 2.6;
const NO_GOAL_STROKE = 1.5;
const RING_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const RING_SPOKEN: Record<GoalRing, string> = {
  none: 'nothing to count',
  noGoal: 'no goal',
  within: 'within the goal',
  over: 'over the goal',
};

function Tile({ label, spoken, children }: { label: string; spoken: string; children: ReactNode }) {
  return (
    <Card
      style={{
        flex: 1,
        minWidth: 0,
        height: TILE_HEIGHT,
        paddingTop: 11,
        paddingRight: 13,
        paddingBottom: 10,
        paddingLeft: 14,
      }}>
      <View accessible accessibilityLabel={spoken} style={{ flex: 1 }}>
        <Text numberOfLines={1} style={type.tileLabel}>
          {label}
        </Text>
        {children}
      </View>
    </Card>
  );
}

function TrendSlot({ trend, today, onOpen }: { trend: Loaded<readonly DaySummary[]>; today: Date; onOpen: () => void }) {
  if (trend.data !== undefined) {
    return (
      <View style={{ flex: 1, minWidth: 0 }}>
        <CaloriesTrendTile summaries={trend.data} today={today} onPress={onOpen} />
      </View>
    );
  }
  if (trend.error !== undefined) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Calories trend: couldn't load"
        accessibilityHint="Tries to load the calories trend again"
        onPress={trend.reload}
        style={{ flex: 1, minWidth: 0 }}>
        <Tile label="Calories trend" spoken="Calories trend: couldn't load">
          <EmptyValue>Couldn&apos;t load</EmptyValue>
          <Caption>Tap to try again</Caption>
        </Tile>
      </Pressable>
    );
  }
  return (
    <Tile label="Calories trend" spoken="Calories trend: loading">
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.green} />
      </View>
    </Tile>
  );
}

function Value({ number, unit }: { number: string; unit: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
      <Text numberOfLines={1} style={type.tileValue}>
        {number}
      </Text>
      <Text numberOfLines={1} style={[type.tileUnit, { flexShrink: 1 }]}>
        {unit}
      </Text>
    </View>
  );
}

function EmptyValue({ children }: { children: string }) {
  return (
    <Text numberOfLines={1} style={[type.tileEmpty, { marginTop: 6 }]}>
      {children}
    </Text>
  );
}

function Caption({ children }: { children: string }) {
  return (
    <Text numberOfLines={1} style={[type.tileCaption, { marginTop: 'auto' }]}>
      {children}
    </Text>
  );
}

function Ring({ ring }: { ring: GoalRing }) {
  const size = sizes.tileRing;
  const r = (size - RING_STROKE) / 2 - 0.3;
  const center = size / 2;
  if (ring === 'noGoal') {
    const step = (2 * Math.PI * r) / 10;
    return (
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={r}
          fill="none"
          stroke={colors.ringNoGoalDashed}
          strokeWidth={NO_GOAL_STROKE}
          strokeDasharray={`${(step * 0.55).toFixed(2)} ${(step * 0.45).toFixed(2)}`}
        />
      </Svg>
    );
  }
  const stroke = ring === 'within' ? colors.green : ring === 'over' ? colors.over : colors.insetStripTrack;
  return (
    <Svg width={size} height={size}>
      <Circle cx={center} cy={center} r={r} fill="none" stroke={stroke} strokeWidth={RING_STROKE} />
    </Svg>
  );
}

function WithinTile({ summaries, today }: { summaries: readonly DaySummary[]; today: Date }) {
  const days = daysWithinGoal(summaries, today);
  const rings = summaries.map((summary) => goalRing(summary, today));
  const spokenDays = summaries
    .map((summary, index) => ({ summary, ring: rings[index] }))
    .filter(({ summary }) => summary.day.getTime() <= today.getTime())
    .map(({ summary, ring }) => `${DAY_NAMES[summary.day.getDay()]} ${RING_SPOKEN[ring]}`)
    .join(', ');
  const spoken =
    days.emptyLine === null
      ? `Days within goal: ${days.within} of ${days.counted} ${days.counted === 1 ? 'day' : 'days'}. ${spokenDays}`
      : `Days within goal: ${days.emptyLine.toLowerCase()}`;
  return (
    <Tile label="Days within goal" spoken={spoken}>
      {days.emptyLine === null ? (
        <Value number={String(days.within)} unit={`of ${days.counted} ${days.counted === 1 ? 'day' : 'days'}`} />
      ) : (
        <EmptyValue>{days.emptyLine}</EmptyValue>
      )}
      <View style={{ marginTop: 9, marginLeft: -1, flexDirection: 'row', justifyContent: 'space-between' }}>
        {summaries.map((summary, index) => {
          const isToday = isSameDay(summary.day, today);
          return (
            <View key={summary.day.getTime()} style={{ width: sizes.tileRing, alignItems: 'center', gap: 2 }}>
              <Ring ring={rings[index]} />
              <Text style={[type.tileRingLetter, isToday ? { color: colors.greenInk, fontFamily: fonts.bold } : null]}>
                {RING_LETTERS[summary.day.getDay()]}
              </Text>
            </View>
          );
        })}
      </View>
      <Caption>Days that had a goal</Caption>
    </Tile>
  );
}

export function DashboardTiles({
  summaries,
  today,
  now,
  trend,
  caffeine,
  bedtime,
  onOpenTrend,
  onOpenMicros,
  onOpenCaffeine,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  now: Date;
  trend: Loaded<readonly DaySummary[]>;
  caffeine: Loaded<CaffeineCurve>;
  bedtime: number | null;
  onOpenTrend: () => void;
  onOpenMicros: () => void;
  onOpenCaffeine: () => void;
}) {
  const todaySummary = summaries.find((summary) => isSameDay(summary.day, today));
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <TrendSlot trend={trend} today={today} onOpen={onOpenTrend} />
        <WithinTile summaries={summaries} today={today} />
      </View>
      <MicrosTile total={todaySummary?.total ?? null} onPress={onOpenMicros} />
      <CaffeineTile curve={caffeine} bedtime={bedtime} day={today} now={now} onPress={onOpenCaffeine} />
    </>
  );
}
