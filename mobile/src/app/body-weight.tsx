import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { SoftPill } from '@/components/buttons';
import { Card, SectionLabel } from '@/components/cards';
import { BackButton } from '@/components/nav-bar';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { WeightChartCard } from '@/components/weight-chart';
import { WeightSheet } from '@/components/weight-sheet';
import type { WeightTrend } from '@/domain/weight-entry/WeightTrend';
import { formatWeight, weightOn } from '@/helpers/body-weight';
import { shortDay } from '@/helpers/calories-trend';
import { formatLongDay, startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { weightService } from '@/setup/weight-service';
import { colors, motion, sizes, spacing, type } from '@/theme';

function TodayCard({ weight, today, onLog }: { weight: number | null; today: Date; onLog: () => void }) {
  return (
    <Card style={{ marginTop: 2, paddingTop: 12, paddingHorizontal: 14, paddingBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 7, flexShrink: 1, minWidth: 0, paddingLeft: 2 }}>
          <Text style={type.weekDayName}>Today</Text>
          <Text numberOfLines={1} style={[type.weekDayDate, { flexShrink: 1 }]}>
            {formatLongDay(today, today)}
          </Text>
        </View>
        {weight === null ? (
          <SoftPill icon="plus" label="Log today" spoken="Log today's weight" onPress={onLog} />
        ) : (
          <SoftPill icon="pencil" label="Change" spoken={`Change today's weight, now ${formatWeight(weight)} kg`} onPress={onLog} />
        )}
      </View>
      <View
        accessible
        accessibilityLabel={weight === null ? 'No weight today yet' : `${formatWeight(weight)} kg today`}
        style={{ marginTop: 10, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 7 }}>
        <Text style={[type.weightToday, weight === null ? { color: colors.microNone } : null]}>
          {weight === null ? '–' : formatWeight(weight)}
        </Text>
        <Text style={[type.weightTodayUnit, weight === null ? { color: colors.microNoneUnit } : null]}>kg</Text>
      </View>
    </Card>
  );
}

function DayList({ trend, today }: { trend: WeightTrend; today: Date }) {
  const end = today.getTime();
  const earlier = trend.entries.filter((entry) => entry.day.getTime() < end).reverse();
  return (
    <>
      <SectionLabel>Days</SectionLabel>
      {earlier.length === 0 ? (
        <Card style={{ paddingVertical: 14, paddingHorizontal: spacing.md }}>
          <Text style={type.bodyMute}>Earlier days show up here.</Text>
        </Card>
      ) : (
        <Card style={{ paddingVertical: 2 }}>
          {earlier.map((entry, index) => (
            <View
              key={entry.day.getTime()}
              accessible
              accessibilityLabel={`${formatLongDay(entry.day, today)}, ${formatWeight(entry.weight)} kg`}
              style={{
                minHeight: sizes.weightRow,
                paddingHorizontal: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.line,
              }}>
              <Text numberOfLines={1} style={[type.microRowName, { flex: 1 }]}>
                {shortDay(entry.day, today)}
              </Text>
              <Text numberOfLines={1} style={type.microRowAmountStrong}>
                {formatWeight(entry.weight)}
                <Text style={type.microRowUnit}> kg</Text>
              </Text>
            </View>
          ))}
        </Card>
      )}
    </>
  );
}

export default function BodyWeightScreen() {
  const insets = useSafeAreaInsets();
  const today = startOfDay(new Date());
  const [logging, setLogging] = useState(false);
  const loaded = useLoader(`weights ${toDayKey(today)}`, () => weightService.weightTrend());
  const trend = loaded.data;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View
        style={{
          height: insets.top + sizes.screenTitleBar,
          paddingTop: insets.top,
          paddingHorizontal: spacing.screen,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}>
        <BackButton />
        <Text accessibilityRole="header" numberOfLines={1} style={[type.heading, { flex: 1 }]}>
          Body weight
        </Text>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + spacing.sm,
        }}>
        {trend === undefined ? (
          loaded.error !== undefined ? (
            <ErrorState title="I couldn't open your weights." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Gathering your weights…" />
          )
        ) : (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)} style={{ flexGrow: 1 }}>
            {loaded.error !== undefined ? (
              <ErrorState title="These weights may be out of date." message={loaded.error} onRetry={loaded.reload} />
            ) : null}
            <TodayCard weight={weightOn(trend.entries, today)} today={today} onLog={() => setLogging(true)} />
            <WeightChartCard trend={trend} today={today} />
            <DayList trend={trend} today={today} />
            <View style={{ flex: 1, minHeight: spacing.lg }} />
            <BurgerSays size={sizes.burgerTrend}>
              {trend.entries.length === 0
                ? 'One weigh-in starts your line.'
                : 'The trend smooths out the daily ups and downs.'}
            </BurgerSays>
          </Animated.View>
        )}
      </ScrollView>
      {logging && trend !== undefined ? (
        <WeightSheet trend={trend} today={today} onSaved={loaded.reload} onClosed={() => setLogging(false)} />
      ) : null}
    </View>
  );
}
