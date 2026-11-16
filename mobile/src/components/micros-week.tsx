import { Pressable, Text, View } from 'react-native';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { formatDayAmount, formatLongDay, isSameDay } from '@/helpers/format';
import { type MicroBar, MICRONUTRIENTS, microWeekBars, spokenUnit } from '@/helpers/micronutrients';
import { colors, radius, sizes, spacing, type } from '@/theme';

import { Card, Dot } from './cards';

const SPARK = sizes.microSpark;
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function MicrosDayPicker({
  summaries,
  today,
  picked,
  onPick,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  picked: Date;
  onPick: (day: Date) => void;
}) {
  return (
    <Card style={{ marginTop: 2, padding: 5, flexDirection: 'row', gap: 2 }}>
      {summaries.map((summary) => {
        const day = summary.day;
        const selected = isSameDay(day, picked);
        const future = day.getTime() > today.getTime();
        return (
          <Pressable
            key={day.getTime()}
            accessibilityRole="button"
            accessibilityLabel={future ? `${formatLongDay(day, today)}, not yet` : formatLongDay(day, today)}
            accessibilityState={{ selected, disabled: future }}
            disabled={future}
            onPress={() => onPick(day)}
            hitSlop={{ top: 6, bottom: 6 }}
            style={{ flex: 1 }}>
            {({ pressed }) => (
              <View style={{ alignItems: 'center', paddingTop: 4, paddingBottom: 3 }}>
                {/* Android draws square corners when a mounted view gets its first background, so the backdrop remounts. The day must not: removing the view under the finger cancels the tap. */}
                {selected || pressed ? (
                  <View
                    key={selected ? 'selected' : 'pressed'}
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      bottom: 0,
                      left: 0,
                      borderRadius: radius.microDay,
                      borderCurve: 'continuous',
                      backgroundColor: selected ? colors.greenSoft : colors.soft,
                    }}
                  />
                ) : null}
                <Text style={[type.dashboardLetter, selected ? { color: colors.greenInk } : null]}>
                  {WEEKDAY_LETTERS[day.getDay()]}
                </Text>
                <Text
                  style={[
                    type.chartDate,
                    selected ? { color: colors.greenInk } : future ? { color: colors.chartFutureDate } : null,
                  ]}>
                  {day.getDate()}
                </Text>
                <View style={{ height: 6, paddingTop: 2, alignItems: 'center' }}>
                  {isSameDay(day, today) ? <Dot color={colors.green} size={4} /> : null}
                </View>
              </View>
            )}
          </Pressable>
        );
      })}
    </Card>
  );
}

function Spark({ bars, pickedIndex }: { bars: readonly MicroBar[]; pickedIndex: number }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: 44, height: SPARK.height, flexDirection: 'row', alignItems: 'flex-end', gap: SPARK.gap }}>
      {bars.map((bar, index) => {
        const height = bar.kind === 'known' ? bar.height : bar.kind === 'future' ? SPARK.stub : 0;
        const color =
          bar.kind === 'future'
            ? colors.weekSparkStub
            : index === pickedIndex
              ? colors.green
              : colors.weekSpark;
        return (
          <View
            key={index}
            style={{ width: SPARK.bar, height, borderRadius: radius.weekSpark, backgroundColor: color }}
          />
        );
      })}
    </View>
  );
}

export function MicrosList({
  summaries,
  today,
  picked,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  picked: Date;
}) {
  const pickedIndex = summaries.findIndex((summary) => isSameDay(summary.day, picked));
  const pickedTotal = summaries[pickedIndex]?.total;

  return (
    <Card style={{ marginTop: 10, paddingVertical: 2 }}>
      {MICRONUTRIENTS.map((item, index) => {
        const amount = pickedTotal?.micros[item.key] ?? null;
        const bars = microWeekBars(summaries, today, item.key, SPARK.height, SPARK.least);
        return (
          <View
            key={item.key}
            accessible
            accessibilityLabel={
              amount === null
                ? `${item.label}, not known`
                : `${item.label}, ${formatDayAmount(amount)} ${spokenUnit(item.unit)}`
            }
            style={{
              minHeight: 34,
              paddingLeft: spacing.md,
              paddingRight: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.line,
            }}>
            <Text numberOfLines={1} style={[type.microRowName, { flex: 1 }]}>
              {item.label}
            </Text>
            <Spark bars={bars} pickedIndex={pickedIndex} />
            <Text numberOfLines={1} style={[type.microRowAmountStrong, { width: 78, textAlign: 'right' }]}>
              <Text style={amount === null ? { color: colors.microNone } : null}>
                {amount === null ? '–' : formatDayAmount(amount)}
              </Text>
              <Text style={[type.microRowUnit, amount === null ? { color: colors.microNoneUnit } : null]}>
                {' '}
                {item.unit}
              </Text>
            </Text>
          </View>
        );
      })}
    </Card>
  );
}
