import { useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Burger } from '@/components/burger';
import { PressableScale } from '@/components/buttons';
import { DashboardTiles } from '@/components/dashboard-tiles';
import { DashboardWeek } from '@/components/dashboard-week';
import { GoalSheet } from '@/components/goal-sheet';
import { Icon } from '@/components/icon';
import { NavBar, useNavBarHeight } from '@/components/nav-bar';
import { ErrorState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { trendWindow } from '@/helpers/calories-trend';
import { burgerLine, type Metric } from '@/helpers/dashboard';
import { fromDayKey, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, shadows, sizes, spacing, type } from '@/theme';

function chosenDay(key: string, weekStart: Date, today: Date): Date {
  const day = fromDayKey(key);
  if (day === null || day.getTime() < weekStart.getTime() || day.getTime() > today.getTime()) return today;
  return day;
}

function Title({ says, onOpenSettings }: { says: string | null; onOpenSettings: () => void }) {
  return (
    <View
      style={{
        height: 54,
        paddingTop: 4,
        paddingLeft: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
      }}>
      <Text accessibilityRole="header" numberOfLines={1} style={type.heading}>
        Dashboard
      </Text>
      <View style={{ flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-end' }}>
          {says !== null ? (
            <Animated.View
              key={says}
              entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
              accessibilityLiveRegion="polite"
              style={{
                flexShrink: 1,
                minWidth: 0,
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
        <PressableScale
          label="Settings"
          onPress={onOpenSettings}
          hitSlop={8}
          style={{
            width: sizes.gear,
            height: sizes.gear,
            borderRadius: sizes.gear / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            boxShadow: shadows.card,
          }}>
          <Icon name="gear" size={18} color={colors.gear} />
        </PressableScale>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navBarHeight = useNavBarHeight();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const today = startOfDay(new Date());
  const weekStart = startOfWeek(today);
  const [chosenKey, setChosenKey] = useState(() => toDayKey(today));
  const [metric, setMetric] = useState<Metric>('kcal');
  const [goalOpen, setGoalOpen] = useState(false);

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
        <Title
          says={summaries === undefined ? null : burgerLine(summaries, today)}
          onOpenSettings={() => router.push('/settings')}
        />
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
              onOpenGoal={() => setGoalOpen(true)}
            />
            <DashboardTiles
              summaries={summaries}
              today={today}
              trend={trend}
              onOpenTrend={() => router.push('/calories-trend')}
            />
            {week.error !== undefined ? (
              <ErrorState title="This week may be out of date." message={week.error} onRetry={week.reload} />
            ) : null}
          </Animated.View>
        )}
      </ScrollView>
      <NavBar active="dashboard" onReselect={backToToday} />
      {goalOpen ? (
        <GoalSheet
          onChanged={() => {
            week.reload();
            trend.reload();
          }}
          onClosed={() => setGoalOpen(false)}
        />
      ) : null}
    </View>
  );
}
