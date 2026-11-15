import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { averageDay, daysWithinGoal, type GoalRing, goalRing, splitRange, weekSplit } from '@/helpers/dashboard';
import { formatCalories, isSameDay } from '@/helpers/format';
import { colors, fonts, sizes, type } from '@/theme';

import { Card, Dot, MACROS } from './cards';

const TILE_HEIGHT = 116;
const AVERAGE_ROW = 28;
const RING_STROKE = 2.6;
const NO_GOAL_STROKE = 1.5;
const DONUT_STROKE = 8;
const DONUT_GAP = 2.4;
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

function AverageTile({ summaries, today }: { summaries: readonly DaySummary[]; today: Date }) {
  const average = averageDay(summaries, today, sizes.averageBars);
  const spoken =
    average.kcal === null
      ? 'An average day: nothing yet, after the first full day'
      : `An average day: ${formatCalories(average.kcal)} kcal, ${average.caption}`;
  return (
    <Tile label="An average day" spoken={spoken}>
      {average.kcal === null ? (
        <EmptyValue>Nothing yet</EmptyValue>
      ) : (
        <Value number={formatCalories(average.kcal)} unit="kcal" />
      )}
      <View
        style={{
          height: AVERAGE_ROW,
          marginTop: 9,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}>
        {average.bars.map((bar, index) => (
          <View
            key={index}
            style={{
              width: 12,
              height: bar.height,
              borderTopLeftRadius: bar.kind === 'none' ? 1.5 : 3,
              borderTopRightRadius: bar.kind === 'none' ? 1.5 : 3,
              borderBottomLeftRadius: 1.5,
              borderBottomRightRadius: 1.5,
              backgroundColor:
                bar.kind === 'counted'
                  ? colors.averageBar
                  : bar.kind === 'today'
                    ? colors.averageBarToday
                    : colors.averageBarEmpty,
            }}
          />
        ))}
        {average.line !== null ? (
          <View style={{ position: 'absolute', left: -2, right: -2, bottom: average.line, height: 2 }}>
            <Svg width="100%" height={2}>
              <Line x1={0} y1={0.8} x2="100%" y2={0.8} stroke={colors.green} strokeWidth={1.6} strokeDasharray="3.2 2.2" />
            </Svg>
          </View>
        ) : null}
      </View>
      <Caption>{average.caption}</Caption>
    </Tile>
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

function Donut({ split }: { split: ReturnType<typeof weekSplit> }) {
  const size = sizes.donut;
  const r = (size - DONUT_STROKE) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const arcs =
    split === null
      ? []
      : MACROS.filter((macro) => split[macro.key] > 0).map((macro) => {
          const length = Math.max(0, (circumference * split[macro.key]) / 100 - DONUT_GAP);
          const arc = { key: macro.key, color: macro.color, length, offset };
          offset += length + DONUT_GAP;
          return arc;
        });
  return (
    <Svg width={size} height={size}>
      {split === null ? (
        <Circle cx={center} cy={center} r={r} fill="none" stroke={colors.soft} strokeWidth={DONUT_STROKE} />
      ) : (
        <G rotation={-90} origin={`${center}, ${center}`}>
          {arcs.map((arc) => (
            <Circle
              key={arc.key}
              cx={center}
              cy={center}
              r={r}
              fill="none"
              stroke={arc.color}
              strokeWidth={DONUT_STROKE}
              strokeDasharray={`${arc.length.toFixed(2)} ${circumference.toFixed(2)}`}
              strokeDashoffset={-arc.offset}
            />
          ))}
        </G>
      )}
    </Svg>
  );
}

function SplitTile({ summaries, today }: { summaries: readonly DaySummary[]; today: Date }) {
  const split = weekSplit(summaries, today);
  const range = splitRange(summaries, today);
  const spoken =
    split === null
      ? 'Where the kcal came from: nothing logged yet'
      : `Where the kcal came from, ${range}: ${MACROS.map((macro) => `${macro.label} ${split[macro.key]} percent`).join(', ')}`;
  return (
    <Card
      style={{
        marginTop: 10,
        height: 76,
        paddingTop: 12,
        paddingRight: 14,
        paddingBottom: 12,
        paddingLeft: 13,
      }}>
      <View accessible accessibilityLabel={spoken} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <Donut split={split} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 }}>
            <Text numberOfLines={1} style={[type.tileLabel, { flexShrink: 1 }]}>
              Where the kcal came from
            </Text>
            {split === null ? null : <Text style={type.tileRange}>{range}</Text>}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            {MACROS.map((macro) => (
              <View key={macro.key}>
                <Text style={type.splitValue}>{split === null ? '–' : `${split[macro.key]}%`}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Dot color={macro.color} size={6} />
                  <Text style={type.tileCaption}>{macro.label}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Card>
  );
}

export function DashboardTiles({ summaries, today }: { summaries: readonly DaySummary[]; today: Date }) {
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <AverageTile summaries={summaries} today={today} />
        <WithinTile summaries={summaries} today={today} />
      </View>
      <SplitTile summaries={summaries} today={today} />
    </>
  );
}
