import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { NavBar, useNavBarHeight } from '@/components/nav-bar';
import { ErrorState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { DayDetail, WeekChart, WeekTopBar, weekSpeech } from '@/components/week';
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
  const navBarHeight = useNavBarHeight();
  const params = useLocalSearchParams<{ day?: string }>();
  const today = startOfDay(new Date());

  const [selected, setSelected] = useState(() => shownDay(params.day, today) ?? today);
  const [seenParam, setSeenParam] = useState(params.day);

  if (params.day !== seenParam) {
    setSeenParam(params.day);
    const asked = shownDay(params.day, today);
    if (asked !== null) setSelected(asked);
  }

  useEffect(() => {
    if (params.day !== undefined) router.setParams({ day: undefined });
  }, [params.day]);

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

  const openDay = () => router.navigate({ pathname: '/', params: { day: toDayKey(selected) } });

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
          paddingBottom: navBarHeight,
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
      <NavBar active="week" />
    </View>
  );
}
