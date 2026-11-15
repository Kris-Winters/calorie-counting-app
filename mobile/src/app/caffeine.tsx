import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { CaffeineCard, CaffeineList } from '@/components/caffeine-day';
import { BackButton } from '@/components/nav-bar';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { mealService } from '@/setup/meal-service';
import { sleepService } from '@/setup/sleep-service';
import { colors, gradients, motion, sizes, spacing, type } from '@/theme';

export default function CaffeineScreen() {
  const insets = useSafeAreaInsets();
  const now = new Date();
  const today = startOfDay(now);
  const loaded = useLoader(`caffeine ${toDayKey(today)}`, async () => {
    const [curve, meals, bedtime] = await Promise.all([
      mealService.caffeineCurve(today),
      mealService.mealsOfDay(today),
      sleepService.bedtime(),
    ]);
    return { curve, meals, bedtime };
  });
  const data = loaded.data;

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
          Caffeine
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
        {data === undefined ? (
          loaded.error !== undefined ? (
            <ErrorState title="I couldn't draw your caffeine." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Drawing your caffeine…" />
          )
        ) : (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)} style={{ flexGrow: 1 }}>
            {loaded.error !== undefined ? (
              <ErrorState title="This curve may be out of date." message={loaded.error} onRetry={loaded.reload} />
            ) : null}
            <CaffeineCard curve={data.curve} day={today} bedtime={data.bedtime} now={now} />
            <CaffeineList curve={data.curve} meals={data.meals} day={today} bedtime={data.bedtime} />
            <View style={{ flex: 1, minHeight: spacing.md }} />
            <BurgerSays size={sizes.burgerTrend}>Half is gone every 5 hours.</BurgerSays>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}
