import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { ErrorState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { DayDetail, WeekChart, WeekTopBar, weekSpeech } from '@/components/week';
import { WeekBudgetCard, WeekHighlights } from '@/components/week-recap';
import { addDays, fromDayKey, isSameDay, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, sizes, spacing } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

const SHADOW_ROOM = 6;

function shownDay(key: string | undefined, today: Date): Date | null {
  const day = key ? fromDayKey(key) : null;
  return day !== null && day.getTime() <= today.getTime() ? day : null;
}

export default function WeekScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string }>();
  const today = startOfDay(new Date());

  const [selected, setSelected] = useState(() => shownDay(params.day, today) ?? today);

  const weekStart = startOfWeek(selected);
  const canGoNext = weekStart.getTime() < startOfWeek(today).getTime();

  const week = useLoader(toDayKey(weekStart), () => mealService.weekOverview(weekStart));
  const summaries = week.data;
  const chosen = summaries?.find((summary) => isSameDay(summary.day, selected));
  const speech = summaries === undefined ? null : weekSpeech(summaries, today);

  const moveWeek = (weeks: number) => {
    const next = addDays(selected, weeks * 7);
    setSelected(next.getTime() > today.getTime() ? today : next);
  };

  const openDay = (day: Date) => router.dismissTo({ pathname: '/day', params: { day: toDayKey(day) } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
      <View style={{ paddingTop: insets.top, paddingHorizontal: spacing.screen }}>
        <WeekTopBar
          weekStart={weekStart}
          onPrevious={() => moveWeek(-1)}
          onNext={() => moveWeek(1)}
          canGoNext={canGoNext}
        />
      </View>
      <ScrollView
        style={{ flex: 1, marginTop: -SHADOW_ROOM }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: SHADOW_ROOM,
          paddingHorizontal: spacing.screen,
          paddingBottom: Math.max(insets.bottom, spacing.md),
        }}>
        <WeekChart
          weekStart={weekStart}
          summaries={summaries}
          selected={selected}
          today={today}
          loading={summaries === undefined && week.error === undefined}
          onSelect={setSelected}
        />
        {summaries === undefined ? (
          week.error !== undefined ? (
            <ErrorState title="I couldn't open this week." message={week.error} onRetry={week.reload} />
          ) : null
        ) : (
          <Animated.View entering={FadeIn.duration(motion.fade)}>
            {week.error !== undefined ? (
              <ErrorState title="This week may be out of date." message={week.error} onRetry={week.reload} />
            ) : null}
            {chosen !== undefined ? (
              <DayDetail summary={chosen} today={today} onOpen={() => openDay(selected)} />
            ) : null}
            <WeekBudgetCard summaries={summaries} today={today} />
            <WeekHighlights summaries={summaries} today={today} onOpen={openDay} />
          </Animated.View>
        )}
        <View style={{ flex: 1, minHeight: spacing.md }} />
        {speech !== null ? (
          <Animated.View key={speech} entering={FadeIn.duration(motion.fade)} style={{ marginBottom: 14 }}>
            <BurgerSays size={sizes.burgerWeek}>{speech}</BurgerSays>
          </Animated.View>
        ) : null}
      </ScrollView>
    </View>
  );
}
