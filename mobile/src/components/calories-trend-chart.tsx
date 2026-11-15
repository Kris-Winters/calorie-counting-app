import { useId, useState } from 'react';
import { type LayoutChangeEvent, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import {
  type DayStatus,
  nearestPick,
  pickBubble,
  spokenTrend,
  stepPick,
  type TrendChart,
  trendChart,
  type TrendDay,
  type TrendRange,
} from '@/helpers/calories-trend';
import { formatCalories, formatLongDay } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, type } from '@/theme';

import { OverPill } from './cards';

const CHART = sizes.trendChart;
const PICK = sizes.trendPick;
const AREA_OPACITY = 0.17;
const LABEL_WIDTH = 64;
const TICK_HALF = 6;
const X_LABEL_TOP = 185.5;
const MONTH_MARK = 4;

type Stroke = {
  line: number;
  lineHalo: number;
  goal: number;
  goalHalo: number;
  hatch: number;
  hatchPeriod: number;
};

const DETAIL_STROKE: Stroke = { line: 2.2, lineHalo: 4.6, goal: 2, goalHalo: 4.5, hatch: 1.5, hatchPeriod: 4.2 };
const TILE_STROKE: Stroke = { line: 1.9, lineHalo: 4.3, goal: 1.6, goalHalo: 3.4, hatch: 1.2, hatchPeriod: 3.2 };
const TILE_END = { r: 2.6, ring: 1.3 };

function hatchLines(width: number, height: number, period: number): string {
  const step = period * Math.SQRT2;
  const lines: string[] = [];
  for (let x = -height; x < width + step; x += step) {
    lines.push(`M${x.toFixed(2)} ${height}L${(x + height).toFixed(2)} 0`);
  }
  return lines.join('');
}

function useSvgId(): string {
  return `t${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

function useWidth(): [number, (event: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0);
  return [width, (event) => setWidth(Math.round(event.nativeEvent.layout.width))];
}

function Layers({
  chart,
  id,
  width,
  height,
  stroke,
}: {
  chart: TrendChart;
  id: string;
  width: number;
  height: number;
  stroke: Stroke;
}) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}area`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.green} stopOpacity={AREA_OPACITY} />
          <Stop offset="1" stopColor={colors.green} stopOpacity={0} />
        </LinearGradient>
        <ClipPath id={`${id}above`}>
          {chart.hatch.map((column) => (
            <Rect key={column.x} x={column.x} y={-height} width={column.width} height={column.y + height} />
          ))}
        </ClipPath>
        <ClipPath id={`${id}under`}>
          {chart.areas.map((area) => (
            <Path key={area} d={area} />
          ))}
        </ClipPath>
      </Defs>
      {chart.areas.map((area) => (
        <Path key={area} d={area} fill={`url(#${id}area)`} />
      ))}
      {chart.hatch.length > 0 && chart.areas.length > 0 ? (
        <G clipPath={`url(#${id}above)`}>
          <Path
            d={hatchLines(width, height, stroke.hatchPeriod)}
            stroke={colors.over}
            strokeWidth={stroke.hatch}
            clipPath={`url(#${id}under)`}
          />
        </G>
      ) : null}
    </>
  );
}

function GoalAndLine({ chart, stroke }: { chart: TrendChart; stroke: Stroke }) {
  return (
    <>
      {chart.goals.map((goal) => (
        <G key={goal}>
          <Path d={goal} fill="none" stroke={colors.surface} strokeWidth={stroke.goalHalo} strokeLinecap="round" strokeLinejoin="round" />
          <Path d={goal} fill="none" stroke={colors.green} strokeWidth={stroke.goal} strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ))}
      {chart.lines.map((line) => (
        <G key={line}>
          <Path
            d={line}
            fill="none"
            stroke={colors.surface}
            strokeOpacity={0.9}
            strokeWidth={stroke.lineHalo}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path d={line} fill="none" stroke={colors.trendLine} strokeWidth={stroke.line} strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ))}
    </>
  );
}

export function TrendSparkline({ days, empty }: { days: readonly TrendDay[]; empty: boolean }) {
  const id = useSvgId();
  const [width, onLayout] = useWidth();
  const [height, setHeight] = useState(0);
  const box = sizes.trendTileChart;

  const measure = (event: LayoutChangeEvent) => {
    onLayout(event);
    setHeight(Math.round(event.nativeEvent.layout.height));
  };

  const ready = width > 0 && height > 0;
  const chart = ready
    ? trendChart(days, '1M', { width, left: box.left, right: width - box.right, top: box.top, bottom: height - box.bottom }, 'fit')
    : null;

  return (
    <View onLayout={measure} style={{ flex: 1 }} pointerEvents="none">
      {ready && empty ? (
        <Svg width={width} height={height}>
          <Line
            x1={box.left}
            x2={width - box.right}
            y1={height / 2}
            y2={height / 2}
            stroke={colors.trendGhost}
            strokeWidth={1.6}
            strokeDasharray="3 4"
            strokeLinecap="round"
          />
        </Svg>
      ) : null}
      {chart !== null && !empty ? (
        <Svg width={width} height={height}>
          <Layers chart={chart} id={id} width={width} height={height} stroke={TILE_STROKE} />
          <GoalAndLine chart={chart} stroke={TILE_STROKE} />
          {chart.lineEnd !== null ? (
            <Circle
              cx={chart.lineEnd.x}
              cy={chart.lineEnd.y}
              r={TILE_END.r}
              fill={colors.trendLine}
              stroke={colors.surface}
              strokeWidth={TILE_END.ring}
            />
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}

function dotColor(status: DayStatus, anyGoal: boolean): string {
  if (status === 'within') return colors.trendWithin;
  if (status === 'over') return colors.over;
  return anyGoal ? colors.trendNoGoalFaint : colors.trendNoGoal;
}

function describeDay(day: TrendDay, today: Date): string {
  const name = day.isToday ? 'Today so far' : formatLongDay(day.day, today);
  const over = day.status === 'over' && day.goal !== null ? `, ${formatCalories(day.kcal - day.goal)} over the goal` : '';
  return `${name}, ${formatCalories(day.kcal)} kcal${over}`;
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={type.trendLegend}>{label}</Text>
    </View>
  );
}

function LegendLine({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 14, height: 2.5, borderRadius: 2, backgroundColor: color }} />
      <Text style={type.trendLegend}>{label}</Text>
    </View>
  );
}

function Legend({ anyGoal }: { anyGoal: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 12, rowGap: 4, marginTop: 7 }}>
      {anyGoal ? (
        <>
          <LegendDot color={colors.trendWithin} label="Within" />
          <LegendDot color={colors.over} label="Over" />
        </>
      ) : (
        <LegendDot color={colors.trendNoGoal} label="A day" />
      )}
      <LegendLine color={colors.trendLine} label="7-day average" />
      {anyGoal ? <LegendLine color={colors.green} label="Goal" /> : null}
    </View>
  );
}

function TodayLabel({ x }: { x: number }) {
  const pill = sizes.trendTodayPill;
  return (
    <View
      style={{
        position: 'absolute',
        left: x - pill.width / 2,
        top: pill.top,
        width: pill.width,
        height: pill.height,
        borderRadius: radius.full,
        backgroundColor: colors.greenSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text numberOfLines={1} style={type.trendTodayLabel}>
        Today
      </Text>
    </View>
  );
}

function Bubble({
  day,
  today,
  left,
  top,
  onOpen,
}: {
  day: TrendDay;
  today: Date;
  left: number;
  top: number;
  onOpen: () => void;
}) {
  const over = day.status === 'over' && day.goal !== null ? day.kcal - day.goal : null;
  return (
    <Animated.View
      entering={FadeIn.duration(motion.popover).reduceMotion(ReduceMotion.System)}
      style={{ position: 'absolute', left, top, width: PICK.width, height: PICK.height }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${describeDay(day, today)}`}
        accessibilityHint="Opens this day"
        onPress={onOpen}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingLeft: 11,
          paddingRight: 8,
          borderRadius: radius.trendPick,
          borderCurve: 'continuous',
          backgroundColor: pressed ? colors.soft : colors.surface,
          boxShadow: shadows.trendPick,
        })}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={[type.trendPickDate, { marginBottom: 2 }]}>
            {day.isToday ? 'Today so far' : formatLongDay(day.day, today)}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text numberOfLines={1} style={type.trendPickValue}>
              {formatCalories(day.kcal)}
            </Text>
            <Text numberOfLines={1} style={[type.trendPickUnit, { marginLeft: 3, marginTop: 2 }]}>
              kcal
            </Text>
            {over !== null ? (
              <View style={{ marginLeft: 6 }}>
                <OverPill label={`${formatCalories(over)} over`} />
              </View>
            ) : null}
          </View>
        </View>
        <Text style={type.trendPickChevron}>›</Text>
      </Pressable>
    </Animated.View>
  );
}

export function TrendChartView({
  days,
  range,
  today,
  picked,
  onPick,
  onOpenDay,
}: {
  days: readonly TrendDay[];
  range: TrendRange;
  today: Date;
  picked: number | null;
  onPick: (index: number | null) => void;
  onOpenDay: (day: Date) => void;
}) {
  const id = useSvgId();
  const [width, onLayout] = useWidth();
  const anyGoal = days.some((day) => day.goal !== null);
  const dot = sizes.trendDot[range];
  const left = range === '1W' ? CHART.leftWeek : CHART.left;
  const chart =
    width > 0
      ? trendChart(days, range, { width, left, right: width - CHART.axis, top: CHART.top, bottom: CHART.bottom })
      : null;
  const pickedPoint = chart?.pickable.find((point) => point.index === picked) ?? null;
  const pickedDay = picked !== null ? days[picked] : undefined;
  const bubble = pickedPoint !== null && chart !== null ? pickBubble(pickedPoint, width, PICK) : null;

  const pick = (x: number) => {
    if (chart === null) return;
    const index = nearestPick(chart.pickable, x);
    onPick(index === picked ? null : index);
  };

  const step = (direction: 1 | -1) => {
    if (chart !== null) onPick(stepPick(chart.pickable, picked, direction));
  };

  return (
    <View
      style={{
        paddingTop: 12,
        paddingHorizontal: 10,
        paddingBottom: 10,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <View onLayout={onLayout} style={{ height: CHART.height }}>
        {chart !== null ? (
          <Animated.View
            key={range}
            entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
            style={{ position: 'absolute', left: 0, top: 0, width, height: CHART.height }}
            pointerEvents="none">
            <Svg width={width} height={CHART.height}>
              {chart.ticks.map((tick) => (
                <Line
                  key={tick.label}
                  x1={left - CHART.gutter}
                  x2={width - CHART.axis + CHART.gutter}
                  y1={tick.y}
                  y2={tick.y}
                  stroke={colors.trendGrid}
                  strokeWidth={1}
                  strokeDasharray="2 3"
                />
              ))}
              <Line
                x1={left - CHART.gutter}
                x2={width - CHART.axis + CHART.gutter}
                y1={CHART.bottom + 0.5}
                y2={CHART.bottom + 0.5}
                stroke={colors.trendBase}
                strokeWidth={1}
              />
              {chart.monthMarks.map((x) => (
                <Line key={x} x1={x} x2={x} y1={CHART.bottom + 1} y2={CHART.bottom + 1 + MONTH_MARK} stroke={colors.divider} strokeWidth={1} />
              ))}
              {bubble !== null && pickedPoint !== null ? (
                <Line
                  x1={pickedPoint.x}
                  x2={pickedPoint.x}
                  y1={bubble.lineFrom}
                  y2={CHART.bottom}
                  stroke={colors.trendPickLine}
                  strokeWidth={1.2}
                />
              ) : null}
              <Layers chart={chart} id={id} width={width} height={CHART.height} stroke={DETAIL_STROKE} />
              {chart.dots.map((point) => (
                <Circle
                  key={point.index}
                  cx={point.x}
                  cy={point.y}
                  r={dot.r}
                  fill={dotColor(point.status, anyGoal)}
                  stroke={colors.surface}
                  strokeWidth={dot.ring}
                />
              ))}
              <GoalAndLine chart={chart} stroke={DETAIL_STROKE} />
              <Circle
                cx={chart.today.x}
                cy={chart.today.y}
                r={dot.today}
                fill={colors.surface}
                stroke={colors.trendToday}
                strokeWidth={1.4}
                strokeDasharray="2 1.6"
              />
              {pickedPoint !== null && pickedDay !== undefined && pickedDay.status !== null ? (
                <Circle
                  cx={pickedPoint.x}
                  cy={pickedPoint.y}
                  r={sizes.trendPickDot.r}
                  fill={pickedDay.isToday ? colors.trendToday : dotColor(pickedDay.status, anyGoal)}
                  stroke={colors.surface}
                  strokeWidth={sizes.trendPickDot.ring}
                />
              ) : null}
            </Svg>
            {chart.ticks.map((tick) => (
              <Text
                key={tick.label}
                numberOfLines={1}
                style={[type.trendAxis, { position: 'absolute', right: 1, top: tick.y - TICK_HALF, textAlign: 'right' }]}>
                {tick.label}
              </Text>
            ))}
            {chart.goalPill !== null ? (
              <View
                style={{
                  position: 'absolute',
                  right: 0,
                  top: chart.goalPill.y - sizes.trendGoalPill.height / 2,
                  width: sizes.trendGoalPill.width,
                  height: sizes.trendGoalPill.height,
                  borderRadius: radius.full,
                  backgroundColor: colors.greenSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text numberOfLines={1} style={type.trendGoal}>
                  {chart.goalPill.label}
                </Text>
              </View>
            ) : null}
            {chart.labels.map((label) => (
              <Text
                key={label.text}
                numberOfLines={1}
                style={[
                  type.trendDate,
                  { position: 'absolute', left: label.x - LABEL_WIDTH / 2, top: X_LABEL_TOP, width: LABEL_WIDTH, textAlign: 'center' },
                ]}>
                {label.text}
              </Text>
            ))}
            <TodayLabel x={chart.today.x} />
          </Animated.View>
        ) : null}
        <Pressable
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`Calories chart. ${spokenTrend(days)}`}
          accessibilityHint="Swipe up or down to go through the days. Double tap to open the day."
          accessibilityValue={{ text: pickedDay !== undefined ? describeDay(pickedDay, today) : 'No day picked' }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
          onAccessibilityAction={(event) => {
            const action = event.nativeEvent.actionName;
            if (action === 'increment') step(1);
            else if (action === 'decrement') step(-1);
            else if (action === 'activate' && pickedDay !== undefined) onOpenDay(pickedDay.day);
          }}
          onPress={(event) => pick(event.nativeEvent.locationX)}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        />
        {bubble !== null && pickedDay !== undefined ? (
          <Bubble
            key={picked}
            day={pickedDay}
            today={today}
            left={bubble.left}
            top={bubble.top}
            onOpen={() => onOpenDay(pickedDay.day)}
          />
        ) : null}
      </View>
      <Legend anyGoal={anyGoal} />
    </View>
  );
}

export function GhostChartView({ today }: { today: boolean }) {
  const [width, onLayout] = useWidth();
  const right = width - CHART.axis;
  const middle = (CHART.top + CHART.bottom) / 2;
  return (
    <View
      style={{
        paddingTop: 12,
        paddingHorizontal: 10,
        paddingBottom: 10,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <View
        onLayout={onLayout}
        style={{ height: CHART.height }}
        accessible
        accessibilityLabel="Calories chart. Nothing logged before today yet.">
        {width > 0 ? (
          <>
            <Svg width={width} height={CHART.height}>
              <Line
                x1={CHART.left}
                x2={right - 14}
                y1={middle}
                y2={middle}
                stroke={colors.trendGhost}
                strokeWidth={2}
                strokeDasharray="3 5"
                strokeLinecap="round"
              />
              <Line
                x1={CHART.left - CHART.gutter}
                x2={right + CHART.gutter}
                y1={CHART.bottom + 0.5}
                y2={CHART.bottom + 0.5}
                stroke={colors.trendBase}
                strokeWidth={1}
              />
              <Circle
                cx={right}
                cy={today ? middle : CHART.bottom}
                r={sizes.trendDot['1W'].today}
                fill={colors.surface}
                stroke={colors.trendToday}
                strokeWidth={1.4}
                strokeDasharray="2 1.6"
              />
            </Svg>
            <TodayLabel x={right} />
          </>
        ) : null}
      </View>
    </View>
  );
}
