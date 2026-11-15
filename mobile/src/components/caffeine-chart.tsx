import { useId, useState } from 'react';
import { type LayoutChangeEvent, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import type { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import { bedtimeMoment, type CaffeineChart, caffeineChart, formatBedtime, formatMg } from '@/helpers/caffeine';
import { colors, radius, sizes, type } from '@/theme';

import { Icon } from './icon';

const CHART = sizes.caffeineChart;
const TILE = sizes.caffeineTileChart;
const PILL = sizes.caffeineBedtimePill;
const TICK_HALF = 6;
const HOUR_WIDTH = 28;
const LABEL_WIDTH = 44;
const LABEL_GAP = 8;
const PREDICTION_DASH = '1 5';
const TILE_PREDICTION_DASH = '1 4';

type Strokes = { line: number; prediction: number; dash: string };

const DETAIL: Strokes = { line: 2.4, prediction: 2.2, dash: PREDICTION_DASH };
const SMALL: Strokes = { line: 2, prediction: 1.8, dash: TILE_PREDICTION_DASH };

function useSvgId(): string {
  return `c${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

function Curve({ chart, id, strokes }: { chart: CaffeineChart; id: string; strokes: Strokes }) {
  return (
    <>
      <Defs>
        <LinearGradient id={`${id}past`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.green} stopOpacity={0.24} />
          <Stop offset="1" stopColor={colors.green} stopOpacity={0.02} />
        </LinearGradient>
        <LinearGradient id={`${id}future`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.green} stopOpacity={0.1} />
          <Stop offset="1" stopColor={colors.green} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={chart.pastArea} fill={`url(#${id}past)`} />
      <Path d={chart.futureArea} fill={`url(#${id}future)`} />
      <Path
        d={chart.past}
        fill="none"
        stroke={colors.green}
        strokeWidth={strokes.line}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d={chart.future}
        fill="none"
        stroke={colors.green}
        strokeWidth={strokes.prediction}
        strokeLinecap="round"
        strokeDasharray={strokes.dash}
      />
    </>
  );
}

export function CaffeineSparkline({
  curve,
  day,
  bedtime,
  now,
}: {
  curve: CaffeineCurve;
  day: Date;
  bedtime: number | null;
  now: Date;
}) {
  const id = useSvgId();
  const chart = caffeineChart(curve, day, bedtime, now, {
    left: TILE.left,
    right: TILE.width - TILE.right,
    top: TILE.top,
    bottom: TILE.bottom,
  });

  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={TILE.width} height={TILE.height}>
        <Line
          x1={TILE.left}
          x2={TILE.width - TILE.right}
          y1={TILE.bottom + 0.5}
          y2={TILE.bottom + 0.5}
          stroke={colors.soft}
          strokeWidth={1}
        />
        {chart.empty ? (
          <Line
            x1={TILE.left}
            x2={TILE.width - TILE.right}
            y1={(TILE.top + TILE.bottom) / 2}
            y2={(TILE.top + TILE.bottom) / 2}
            stroke={colors.trendGhost}
            strokeWidth={1.6}
            strokeDasharray="3 4"
            strokeLinecap="round"
          />
        ) : (
          <Curve chart={chart} id={id} strokes={SMALL} />
        )}
        {chart.bedtime !== null ? (
          <>
            <Line
              x1={chart.bedtime.x}
              x2={chart.bedtime.x}
              y1={TILE.top - 2}
              y2={TILE.bottom}
              stroke={colors.ink}
              strokeWidth={1.4}
              strokeLinecap="round"
            />
            {chart.empty ? null : (
              <Circle
                cx={chart.bedtime.x}
                cy={chart.bedtime.y}
                r={2.8}
                fill={colors.ink}
                stroke={colors.surface}
                strokeWidth={1.4}
              />
            )}
          </>
        ) : null}
        {chart.empty ? null : (
          <Circle cx={chart.now.x} cy={chart.now.y} r={3.2} fill={colors.surface} stroke={colors.green} strokeWidth={2} />
        )}
      </Svg>
    </View>
  );
}

function BedtimePill({ x, width, label }: { x: number; width: number; label: string }) {
  const left = Math.min(Math.max(x - PILL.width / 2, 0), width - PILL.width);
  return (
    <View
      style={{
        position: 'absolute',
        left,
        top: PILL.top,
        width: PILL.width,
        height: PILL.height,
        borderRadius: radius.full,
        backgroundColor: colors.ink,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
      }}>
      <Icon name="moon" size={11} color={colors.onOver} filled />
      <Text numberOfLines={1} style={type.caffeinePill}>
        {label}
      </Text>
    </View>
  );
}

function PointLabel({
  x,
  y,
  children,
  style,
}: {
  x: number;
  y: number;
  children: string;
  style: typeof type.chartValue | typeof type.trendTodayLabel;
}) {
  return (
    <Text
      numberOfLines={1}
      style={[
        style,
        {
          position: 'absolute',
          top: Math.max(y - 21, 0),
          left: x + LABEL_GAP,
          width: LABEL_WIDTH,
        },
      ]}>
      {children}
    </Text>
  );
}

export function CaffeineChartView({
  curve,
  day,
  bedtime,
  now,
}: {
  curve: CaffeineCurve;
  day: Date;
  bedtime: number | null;
  now: Date;
}) {
  const id = useSvgId();
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(Math.round(event.nativeEvent.layout.width));
  const chart =
    width > 0
      ? caffeineChart(curve, day, bedtime, now, {
          left: CHART.left,
          right: width - CHART.right,
          top: CHART.top,
          bottom: CHART.bottom,
        })
      : null;
  const bedtimeAt = bedtimeMoment(day, bedtime, now);
  const nowLevel = curve.levelAt(now);
  const spoken =
    bedtime !== null && bedtimeAt !== null
      ? `Caffeine through the day. ${formatMg(nowLevel)} milligrams now, ${formatMg(curve.levelAt(bedtimeAt))} milligrams at bedtime, ${formatBedtime(bedtime)}.`
      : `Caffeine through the day. ${formatMg(nowLevel)} milligrams now.`;
  const nowLabelFits =
    chart !== null && (chart.bedtime === null || Math.abs(chart.bedtime.x - chart.now.x) >= LABEL_GAP + LABEL_WIDTH);

  return (
    <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={spoken} style={{ height: CHART.height }}>
      {chart !== null ? (
        <>
          <Svg width={width} height={CHART.height}>
            {chart.ticks.map((tick) => (
              <Line
                key={tick.label}
                x1={CHART.left}
                x2={width - CHART.right}
                y1={tick.y}
                y2={tick.y}
                stroke={colors.soft}
                strokeWidth={1}
              />
            ))}
            <Line
              x1={CHART.left}
              x2={width - CHART.right}
              y1={CHART.bottom + 0.5}
              y2={CHART.bottom + 0.5}
              stroke={colors.weekSparkStub}
              strokeWidth={1}
            />
            <Curve chart={chart} id={id} strokes={DETAIL} />
            {chart.bedtime !== null ? (
              <>
                <Line
                  x1={chart.bedtime.x}
                  x2={chart.bedtime.x}
                  y1={PILL.top + PILL.height}
                  y2={CHART.bottom}
                  stroke={colors.ink}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
                <Circle
                  cx={chart.bedtime.x}
                  cy={chart.bedtime.y}
                  r={4}
                  fill={colors.ink}
                  stroke={colors.surface}
                  strokeWidth={2}
                />
              </>
            ) : null}
            <Circle cx={chart.now.x} cy={chart.now.y} r={4.6} fill={colors.surface} stroke={colors.green} strokeWidth={2.6} />
          </Svg>
          {chart.ticks.map((tick) => (
            <Text
              key={tick.label}
              numberOfLines={1}
              style={[
                type.trendAxis,
                { position: 'absolute', left: 0, width: CHART.left - 6, top: tick.y - TICK_HALF, textAlign: 'right' },
              ]}>
              {tick.label}
            </Text>
          ))}
          {chart.hours.map((hour) => (
            <Text
              key={hour.x}
              numberOfLines={1}
              style={[
                type.caffeineHour,
                hour.current ? { color: colors.ink } : null,
                { position: 'absolute', left: hour.x - HOUR_WIDTH / 2, top: CHART.hours, width: HOUR_WIDTH, textAlign: 'center' },
              ]}>
              {hour.label}
            </Text>
          ))}
          {nowLabelFits ? (
            <PointLabel x={chart.now.x} y={chart.now.y} style={type.trendTodayLabel}>
              Now
            </PointLabel>
          ) : null}
          {chart.bedtime !== null && bedtime !== null && bedtimeAt !== null ? (
            <>
              <PointLabel x={chart.bedtime.x} y={chart.bedtime.y} style={type.chartValue}>
                {`${formatMg(curve.levelAt(bedtimeAt))} mg`}
              </PointLabel>
              <BedtimePill x={chart.bedtime.x} width={width} label={formatBedtime(bedtime)} />
            </>
          ) : null}
        </>
      ) : null}
    </View>
  );
}
