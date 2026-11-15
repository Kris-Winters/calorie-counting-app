import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { GhostChartView, TrendChartView } from '@/components/calories-trend-chart';
import { EmptyTrendHeader, RangeSwitch, TrendHeader, TrendStats } from '@/components/calories-trend-parts';
import { GoalSheet } from '@/components/goal-sheet';
import { BackButton } from '@/components/nav-bar';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import type { DaySummary } from '@/domain/shared/DaySummary';
import {
  availableRanges,
  defaultRange,
  trendBurgerLine,
  trendDays,
  type TrendRange,
  trendSummary,
  trendWindow,
} from '@/helpers/calories-trend';
import { startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, sizes, spacing, type } from '@/theme';

type Picked = { range: TrendRange; index: number };

function Trend({
  summaries,
  today,
  onOpenDay,
  onSetGoal,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  onOpenDay: (day: Date) => void;
  onSetGoal: () => void;
}) {
  const [chosen, setChosen] = useState<TrendRange | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const available = availableRanges(summaries, today);
  const range = chosen !== null && available.includes(chosen) ? chosen : defaultRange(available);
  const days = trendDays(summaries, today, range);
  const summary = trendSummary(days);
  const todayDay = days[days.length - 1];
  const empty = summary.logged === 0;
  const pickedIndex = picked !== null && picked.range === range ? picked.index : null;

  return (
    <>
      <RangeSwitch range={range} available={available} onChange={setChosen} />
      {empty ? (
        <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
          <EmptyTrendHeader todayLogged={todayDay.logged} />
          <GhostChartView today={todayDay.logged} />
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
          <TrendHeader summary={summary} today={today} />
          <TrendChartView
            days={days}
            range={range}
            today={today}
            picked={pickedIndex}
            onPick={(index) => setPicked(index === null ? null : { range, index })}
            onOpenDay={onOpenDay}
          />
          <TrendStats summary={summary} today={today} todayHasGoal={todayDay.goal !== null} onSetGoal={onSetGoal} />
        </Animated.View>
      )}
      <View style={{ flex: 1, minHeight: spacing.md }} />
      <BurgerSays size={sizes.burgerTrend}>{trendBurgerLine(days, range)}</BurgerSays>
    </>
  );
}

export default function CaloriesTrendScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const today = startOfDay(new Date());
  const [goalOpen, setGoalOpen] = useState(false);
  const loaded = useLoader(`calories trend 6M ${toDayKey(today)}`, () => {
    const { from, to } = trendWindow(today, '6M');
    return mealService.daysOverview(from, to);
  });
  const summaries = loaded.data;

  const openDay = (day: Date) => {
    router.dismissTo({ pathname: '/day', params: { day: toDayKey(day) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
      <View
        style={{
          height: insets.top + sizes.screenTitleBar,
          paddingTop: insets.top,
          paddingHorizontal: spacing.screen,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}>
        <BackButton />
        <Text accessibilityRole="header" numberOfLines={1} style={[type.screenTitle, { flex: 1 }]}>
          Calories trend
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
        {summaries === undefined ? (
          loaded.error !== undefined ? (
            <ErrorState title="I couldn't draw your trend." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Drawing your trend…" />
          )
        ) : (
          <>
            {loaded.error !== undefined ? (
              <ErrorState title="This trend may be out of date." message={loaded.error} onRetry={loaded.reload} />
            ) : null}
            <Trend summaries={summaries} today={today} onOpenDay={openDay} onSetGoal={() => setGoalOpen(true)} />
          </>
        )}
      </ScrollView>
      {goalOpen ? <GoalSheet onChanged={loaded.reload} onClosed={() => setGoalOpen(false)} /> : null}
    </View>
  );
}
