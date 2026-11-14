import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { ErrorState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { DayDetail, WeekChart, WeekTopBar, weekSpeech } from '@/components/week';
import { addDays, fromDayKey, isSameDay, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, sizes, spacing } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

const SHADOW_ROOM = 6;

export default function WeekScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ day?: string }>();
  const today = startOfDay(new Date());

  const [selected, setSelected] = useState(() => {
    const asked = typeof params.day === 'string' ? fromDayKey(params.day) : null;
    return asked === null || asked.getTime() > today.getTime() ? today : asked;
  });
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

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const openDay = () => router.dismissTo({ pathname: '/', params: { day: toDayKey(selected) } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
      <View style={{ paddingTop: insets.top, paddingHorizontal: spacing.screen }}>
        <WeekTopBar
          weekStart={weekStart}
          onBack={goBack}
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
          paddingBottom: insets.bottom,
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
            {chosen !== undefined ? <DayDetail summary={chosen} today={today} onOpen={openDay} /> : null}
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
