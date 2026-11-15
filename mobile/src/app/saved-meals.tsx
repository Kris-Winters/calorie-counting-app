import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetIntro } from '@/components/burger';
import { PillButton } from '@/components/buttons';
import { ErrorText } from '@/components/cards';
import { BackButton } from '@/components/nav-bar';
import { NewSavedMealSheet } from '@/components/new-saved-meal-sheet';
import { SavedMealSheet } from '@/components/saved-meal-sheet';
import { NoSavedMeals, SavedMealCard } from '@/components/saved-meals';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import type { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import { errorMessage } from '@/helpers/error-message';
import { eatenAtFor } from '@/helpers/eaten-at';
import { formatLongDay, formatTime, fromDayKey, isSameDay, startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { mealService } from '@/setup/meal-service';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, gradients, motion, sizes, spacing, type } from '@/theme';

const SWIPES = 'Swipe right to remove, left to change.';

function loggedDay(key: string | undefined, today: Date): Date {
  const day = key ? fromDayKey(key) : null;
  return day !== null && day.getTime() <= today.getTime() ? day : today;
}

function loggedTime(param: string | undefined): Date | null {
  const time = param ? new Date(Number(param)) : null;
  return time !== null && !Number.isNaN(time.getTime()) ? time : null;
}

function intro(day: Date, time: Date | null, today: Date): { title: string; text: string } {
  const at = formatTime(time ?? new Date());
  if (!isSameDay(day, today)) {
    return { title: `Add to ${formatLongDay(day, today)}`, text: `One tap logs it there, at ${at}. ${SWIPES}` };
  }
  if (time !== null) return { title: 'Your regulars', text: `One tap logs it at ${at}. ${SWIPES}` };
  return { title: 'Your regulars', text: `Tap one and it's in your day. ${SWIPES}` };
}

export default function SavedMealsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string; time?: string }>();
  const today = startOfDay(new Date());
  const day = loggedDay(params.day, today);
  const time = loggedTime(params.time);
  const said = intro(day, time, today);
  const loaded = useLoader('saved-meals', () => savedMealService.savedMeals());
  const savedMeals = loaded.data;
  const [opened, setOpened] = useState<SavedMealId | null>(null);
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [logging, setLogging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async (savedMeal: SavedMeal) => {
    if (removing) return false;
    setRemoving(true);
    setError(null);
    try {
      await savedMealService.deleteSavedMeal(savedMeal.id);
      loaded.reload();
      return true;
    } catch (failure) {
      setError(errorMessage(failure));
      return false;
    } finally {
      setRemoving(false);
    }
  };

  const log = async (savedMeal: SavedMeal) => {
    if (logging || removing) return;
    setLogging(true);
    setError(null);
    try {
      const meal = await mealService.logMeal(eatenAtFor(day, time, new Date()), savedMeal.items);
      router.dismissTo({ pathname: '/day', params: { day: toDayKey(meal.eatenAt), logged: savedMeal.name } });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setLogging(false);
    }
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
          Saved meals
        </Text>
        {savedMeals !== undefined ? <PillButton label="Add" icon="plus" onPress={() => setCreating(true)} /> : null}
      </View>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: spacing.xxs,
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + spacing.md,
        }}>
        {savedMeals === undefined ? (
          loaded.error ? (
            <ErrorState title="I couldn't open your saved meals." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Finding your regulars…" />
          )
        ) : savedMeals.length === 0 ? (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <NoSavedMeals onAdd={() => setCreating(true)} />
          </Animated.View>
        ) : (
          <>
            {loaded.error ? (
              <ErrorState title="This list may be out of date." message={loaded.error} onRetry={loaded.reload} />
            ) : null}
            <View style={{ marginBottom: spacing.xxs }}>
              <SheetIntro title={said.title} text={said.text} />
            </View>
            {error ? (
              <View style={{ marginBottom: spacing.sm }}>
                <ErrorText message={error} />
              </View>
            ) : null}
            {savedMeals.map((savedMeal) => (
              <Animated.View
                key={savedMeal.id.value}
                exiting={FadeOut.duration(motion.fade).reduceMotion(ReduceMotion.System)}
                layout={LinearTransition.duration(motion.rowCollapse).reduceMotion(ReduceMotion.System)}>
                <SavedMealCard
                  savedMeal={savedMeal}
                  onPress={() => log(savedMeal)}
                  onChange={() => setOpened(savedMeal.id)}
                  onRemove={() => remove(savedMeal)}
                  disabled={removing || logging}
                />
              </Animated.View>
            ))}
          </>
        )}
      </ScrollView>
      {opened !== null ? (
        <SavedMealSheet
          savedMealId={opened}
          onClosed={() => {
            setOpened(null);
            loaded.reload();
          }}
        />
      ) : null}
      {creating ? (
        <NewSavedMealSheet
          onClosed={() => {
            setCreating(false);
            loaded.reload();
          }}
        />
      ) : null}
    </View>
  );
}
