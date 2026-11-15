import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MicrosDayPicker, MicrosList } from '@/components/micros-week';
import { BackButton } from '@/components/nav-bar';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { fromDayKey, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, sizes, spacing, type } from '@/theme';

const BOTTOM_GAP = 22;

function pickedDay(key: string, weekStart: Date, today: Date): Date {
  const day = fromDayKey(key);
  if (day === null || day.getTime() < weekStart.getTime() || day.getTime() > today.getTime()) return today;
  return day;
}

export default function MicrosScreen() {
  const insets = useSafeAreaInsets();
  const today = startOfDay(new Date());
  const weekStart = startOfWeek(today);
  const [pickedKey, setPickedKey] = useState(() => toDayKey(today));
  const loaded = useLoader(`micros ${toDayKey(weekStart)}`, () => mealService.weekOverview(today));
  const summaries = loaded.data;
  const picked = pickedDay(pickedKey, weekStart, today);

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
          gap: 12,
        }}>
        <BackButton />
        <Text accessibilityRole="header" numberOfLines={1} style={[type.heading, { flex: 1 }]}>
          Micros
        </Text>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + BOTTOM_GAP,
        }}>
        {summaries === undefined ? (
          loaded.error !== undefined ? (
            <ErrorState title="I couldn't open this week." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Adding up your week…" />
          )
        ) : (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            {loaded.error !== undefined ? (
              <ErrorState title="This week may be out of date." message={loaded.error} onRetry={loaded.reload} />
            ) : null}
            <MicrosDayPicker
              summaries={summaries}
              today={today}
              picked={picked}
              onPick={(day) => setPickedKey(toDayKey(day))}
            />
            <MicrosList summaries={summaries} today={today} picked={picked} />
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}
