import { useId, useState } from 'react';
import { type LayoutChangeEvent, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import type { WeightTrend } from '@/domain/weight-entry/WeightTrend';
import {
  availableWeightRanges,
  rangeDays,
  rangeTitle,
  spokenWeights,
  WEIGHT_RANGE_NAMES,
  WEIGHT_RANGES,
  type WeightDay,
  type WeightRange,
  weightChart,
  weightDays,
  weightSparkline,
} from '@/helpers/body-weight';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Card } from './cards';

const CHART = sizes.weightChart;
const AREA_OPACITY = 0.17;
const SPARK_INSET = { left: 3, right: 4, top: 4, bottom: 3 };
const LABEL_WIDTH = 64;
const TICK_HALF = 6;
const MONTH_MARK = 4;
const GUTTER = 3;
const TODAY_PILL = { width: 36, height: 15 };
const WEIGHT_STROKE = 3.4;
const TREND_STROKE = { line: 2.8, halo: 6 };

function useSvgId(): string {
  return `w${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

function useWidth(): [number, (event: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0);
  return [width, (event) => setWidth(Math.round(event.nativeEvent.layout.width))];
}

export function WeightSparkline({ days, height }: { days: readonly WeightDay[]; height: number }) {
  const id = useSvgId();
  const [width, onLayout] = useWidth();
  const box = { left: SPARK_INSET.left, right: width - SPARK_INSET.right, top: SPARK_INSET.top, bottom: height - SPARK_INSET.bottom };
  const line = width > 0 ? weightSparkline(days, box) : null;

  return (
    <View onLayout={onLayout} style={{ height }} pointerEvents="none">
      {line !== null ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={`${id}area`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.green} stopOpacity={AREA_OPACITY} />
              <Stop offset="1" stopColor={colors.green} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {line.area !== null ? <Path d={line.area} fill={`url(#${id}area)`} /> : null}
          <Path d={line.line} fill="none" stroke={colors.green} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={line.end.x} cy={line.end.y} r={2.8} fill={colors.green} stroke={colors.surface} strokeWidth={1.4} />
        </Svg>
      ) : null}
    </View>
  );
}

function RangeSwitch({
  range,
  available,
  onChange,
}: {
  range: WeightRange;
  available: readonly WeightRange[];
  onChange: (range: WeightRange) => void;
}) {
  const reach = (sizes.touch - sizes.weightSwitch) / 2;
  return (
    <View
      accessibilityRole="tablist"
      style={{
        height: sizes.weightSwitch,
        flexDirection: 'row',
        padding: 3,
        borderRadius: radius.full,
        backgroundColor: colors.chipTrack,
      }}>
      {WEIGHT_RANGES.map((item) => {
        const on = item === range;
        const disabled = !available.includes(item);
        return (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityLabel={WEIGHT_RANGE_NAMES[item]}
            accessibilityHint={disabled ? 'No weights that far back yet' : undefined}
            accessibilityState={{ selected: on, disabled }}
            disabled={disabled}
            onPress={() => onChange(item)}
            hitSlop={{ top: reach, bottom: reach }}
            style={[
              { minWidth: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: radius.full },
              on ? { backgroundColor: colors.surface, boxShadow: shadows.goalSwitchOn } : null,
            ]}>
            <Text style={[on ? type.goalSwitchOn : type.goalSwitch, disabled ? { color: colors.segmentOff } : null]}>{item}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Key() {
  return (
    <View style={{ position: 'absolute', top: 0, right: CHART.axis + GUTTER, flexDirection: 'row', gap: 10 }}>
      {[
        { label: 'Weight', color: colors.greenPale, thickness: WEIGHT_STROKE },
        { label: 'Trend', color: colors.green, thickness: TREND_STROKE.line },
      ].map((item) => (
        <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 13, height: item.thickness, borderRadius: 2, backgroundColor: item.color }} />
          <Text style={type.weightKey}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

function TodayLabel({ x }: { x: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x - TODAY_PILL.width / 2,
        top: CHART.labelTop - 2,
        width: TODAY_PILL.width,
        height: TODAY_PILL.height,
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

function Chart({ days, range }: { days: readonly WeightDay[]; range: WeightRange }) {
  const [width, onLayout] = useWidth();
  const right = width - CHART.axis;
  const chart = width > 0 ? weightChart(days, range, { left: CHART.left, right, top: CHART.top, bottom: CHART.bottom }) : null;
  const empty = chart !== null && chart.weightLine === null;

  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityLabel={`Body weight chart. ${spokenWeights(days)}`}
      style={{ height: CHART.height }}>
      {chart !== null ? (
        <Animated.View
          key={range}
          entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
          style={{ position: 'absolute', left: 0, top: 0, width, height: CHART.height }}
          pointerEvents="none">
          <Svg width={width} height={CHART.height}>
            {chart.ticks.slice(1).map((tick) => (
              <Line
                key={tick.label}
                x1={CHART.left - GUTTER}
                x2={right + GUTTER}
                y1={tick.y}
                y2={tick.y}
                stroke={colors.trendGrid}
                strokeWidth={1}
                strokeDasharray="2 3"
              />
            ))}
            <Line
              x1={CHART.left - GUTTER}
              x2={right + GUTTER}
              y1={CHART.bottom + 0.5}
              y2={CHART.bottom + 0.5}
              stroke={colors.trendBase}
              strokeWidth={1}
            />
            {chart.monthMarks.map((x) => (
              <Line key={x} x1={x} x2={x} y1={CHART.bottom + 1} y2={CHART.bottom + 1 + MONTH_MARK} stroke={colors.chartMark} strokeWidth={1} />
            ))}
            {empty ? (
              <Line
                x1={CHART.left}
                x2={right - 14}
                y1={(CHART.top + CHART.bottom) / 2}
                y2={(CHART.top + CHART.bottom) / 2}
                stroke={colors.trendGhost}
                strokeWidth={2}
                strokeDasharray="3 5"
                strokeLinecap="round"
              />
            ) : null}
            {chart.weightLine !== null ? (
              <Path
                d={chart.weightLine}
                fill="none"
                stroke={colors.greenPale}
                strokeWidth={WEIGHT_STROKE}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            {chart.trendLine !== null ? (
              <>
                <Path d={chart.trendLine} fill="none" stroke={colors.surface} strokeWidth={TREND_STROKE.halo} strokeLinecap="round" />
                <Path d={chart.trendLine} fill="none" stroke={colors.green} strokeWidth={TREND_STROKE.line} strokeLinecap="round" />
              </>
            ) : null}
            {chart.weightEnd !== null ? (
              <Circle
                cx={chart.weightEnd.x}
                cy={chart.weightEnd.y}
                r={sizes.weightEndDot.weight}
                fill={colors.greenPale}
                stroke={colors.surface}
                strokeWidth={sizes.weightEndDot.ring}
              />
            ) : null}
            {chart.trendEnd !== null ? (
              <Circle
                cx={chart.trendEnd.x}
                cy={chart.trendEnd.y}
                r={sizes.weightEndDot.trend}
                fill={colors.green}
                stroke={colors.surface}
                strokeWidth={sizes.weightEndDot.ring}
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
          {chart.labels.map((label) => (
            <Text
              key={label.text}
              numberOfLines={1}
              style={[
                type.trendDate,
                { position: 'absolute', left: label.x - LABEL_WIDTH / 2, top: CHART.labelTop, width: LABEL_WIDTH, textAlign: 'center' },
              ]}>
              {label.text}
            </Text>
          ))}
          {!empty ? <Key /> : null}
          <TodayLabel x={chart.todayX} />
        </Animated.View>
      ) : null}
    </View>
  );
}

export function WeightChartCard({ trend, today }: { trend: WeightTrend; today: Date }) {
  const [chosen, setChosen] = useState<WeightRange>('1M');
  const available = availableWeightRanges(trend.entries, today);
  const range = available.includes(chosen) ? chosen : '1M';
  const days = weightDays(trend, today, rangeDays(range));

  return (
    <Card style={{ marginTop: 12, paddingTop: 10, paddingHorizontal: 10, paddingBottom: 6 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
          paddingLeft: 5,
          marginBottom: 10,
        }}>
        <Text numberOfLines={1} style={[type.tileLabel, { flexShrink: 1 }]}>
          {rangeTitle(days, range, today)}
        </Text>
        <RangeSwitch range={range} available={available} onChange={setChosen} />
      </View>
      <Chart days={days} range={range} />
    </Card>
  );
}
