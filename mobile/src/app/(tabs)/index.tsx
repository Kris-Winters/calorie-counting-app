import { useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Burger } from '@/components/burger';
import { DashboardTiles } from '@/components/dashboard-tiles';
import { DashboardWeek } from '@/components/dashboard-week';
import { NavBar, useNavBarHeight } from '@/components/nav-bar';
import { ErrorState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { trendWindow } from '@/helpers/calories-trend';
import { burgerLine, type Metric } from '@/helpers/dashboard';
import { fromDayKey, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { mealService } from '@/setup/meal-service';
import { sleepService } from '@/setup/sleep-service';
import { colors, gradients, motion, shadows, sizes, spacing, type } from '@/theme';

function chosenDay(key: string, weekStart: Date, today: Date): Date {
  const day = fromDayKey(key);
  if (day === null || day.getTime() < weekStart.getTime() || day.getTime() > today.getTime()) return today;
  return day;
}

function Title({ says }: { says: string | null }) {
  return (
    <View
      style={{
        height: 54,
        paddingTop: 4,
        paddingLeft: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Text accessibilityRole="header" numberOfLines={1} style={[type.heading, { flexShrink: 1 }]}>
        Dashboard
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginRight: -4 }}>
        {says !== null ? (
          <Animated.View
            key={says}
            entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
            accessibilityLiveRegion="polite"
            style={{
              marginBottom: 9,
              paddingVertical: 6,
              paddingHorizontal: 10,
              backgroundColor: colors.surface,
              borderTopLeftRadius: 15,
              borderTopRightRadius: 15,
              borderBottomRightRadius: 4,
              borderBottomLeftRadius: 15,
              borderCurve: 'continuous',
              boxShadow: shadows.card,
            }}>
            <Text numberOfLines={1} style={type.dashboardSays}>
              {says}
            </Text>
          </Animated.View>
        ) : null}
        <Burger size={sizes.burgerDashboard} />
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navBarHeight = useNavBarHeight();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const now = new Date();
  const today = startOfDay(now);
  const weekStart = startOfWeek(today);
  const [chosenKey, setChosenKey] = useState(() => toDayKey(today));
  const [metric, setMetric] = useState<Metric>('kcal');
  const caffeine = useLoader(`caffeine ${toDayKey(today)}`, () => mealService.caffeineCurve(today));
  const bedtime = useLoader('bedtime', () => sleepService.bedtime());

  const week = useLoader(`dashboard ${toDayKey(weekStart)}`, () => mealService.weekOverview(today));
  const trend = useLoader(`calories trend ${toDayKey(today)}`, () => {
    const { from, to } = trendWindow(today, '1M');
    return mealService.daysOverview(from, to);
  });
  const summaries = week.data;
  const chosen = chosenDay(chosenKey, weekStart, today);

  const backToToday = () => {
    setChosenKey(toDayKey(today));
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingHorizontal: spacing.screen,
          paddingBottom: navBarHeight + spacing.md,
        }}>
        <Title says={summaries === undefined ? null : burgerLine(summaries, today)} />
        {summaries === undefined ? (
          week.error !== undefined ? (
            <ErrorState title="I couldn't open this week." message={week.error} onRetry={week.reload} />
          ) : (
            <Animated.View
              entering={FadeIn.delay(motion.sheetOpen).duration(motion.fade).reduceMotion(ReduceMotion.System)}
              style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
              <ActivityIndicator color={colors.green} accessibilityLabel="Gathering your week…" />
            </Animated.View>
          )
        ) : (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <DashboardWeek
              summaries={summaries}
              today={today}
              chosen={chosen}
              metric={metric}
              onChoose={(day) => setChosenKey(toDayKey(day))}
              onMetric={setMetric}
            />
            <DashboardTiles
              summaries={summaries}
              today={today}
              now={now}
              trend={trend}
              caffeine={caffeine}
              bedtime={bedtime.data ?? null}
              onOpenTrend={() => router.push('/calories-trend')}
              onOpenMicros={() => router.push('/micros')}
              onOpenCaffeine={() => router.push('/caffeine')}
            />
            {week.error !== undefined ? (
              <ErrorState title="This week may be out of date." message={week.error} onRetry={week.reload} />
            ) : null}
          </Animated.View>
        )}
      </ScrollView>
      <NavBar active="dashboard" onReselect={backToToday} />
    </View>
  );
}
