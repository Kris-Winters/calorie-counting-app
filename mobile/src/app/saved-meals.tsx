import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetIntro } from '@/components/burger';
import { PillButton } from '@/components/buttons';
import { NavBar, useNavBarHeight } from '@/components/nav-bar';
import { NewMealSheet } from '@/components/new-meal-sheet';
import { NewSavedMealSheet } from '@/components/new-saved-meal-sheet';
import { SavedMealSheet } from '@/components/saved-meal-sheet';
import { AddSavedMealCard, NoSavedMeals, SavedMealCard } from '@/components/saved-meals';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import type { Meal } from '@/domain/meal/Meal';
import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import type { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import { toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, gradients, motion, sizes, spacing, type } from '@/theme';

export default function SavedMealsScreen() {
  const insets = useSafeAreaInsets();
  const navBarHeight = useNavBarHeight();
  const loaded = useLoader('saved-meals', () => savedMealService.savedMeals());
  const savedMeals = loaded.data;
  const [editMode, setEditMode] = useState(false);
  const [opened, setOpened] = useState<SavedMealId | null>(null);
  const [picked, setPicked] = useState<SavedMeal | null>(null);
  const [creating, setCreating] = useState(false);
  const logged = useRef<Meal | null>(null);

  const hasMeals = savedMeals !== undefined && savedMeals.length > 0;
  const editing = editMode && hasMeals;

  const checked = () => {
    setPicked(null);
    const meal = logged.current;
    logged.current = null;
    if (meal !== null) router.navigate({ pathname: '/', params: { day: toDayKey(meal.eatenAt) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
      <View
        style={{
          height: insets.top + sizes.screenTitleBar,
          paddingTop: insets.top,
          paddingLeft: spacing.screen + spacing.xs,
          paddingRight: spacing.screen,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <Text accessibilityRole="header" style={type.screenTitle}>
          Saved meals
        </Text>
        {editing ? (
          <PillButton label="Done" variant="go" onPress={() => setEditMode(false)} />
        ) : hasMeals ? (
          <PillButton label="Edit" onPress={() => setEditMode(true)} />
        ) : null}
      </View>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: spacing.xxs,
          paddingHorizontal: spacing.screen,
          paddingBottom: navBarHeight + spacing.md,
        }}>
        {savedMeals === undefined ? (
          loaded.error ? (
            <ErrorState title="I couldn't open your saved meals." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Finding your regulars…" />
          )
        ) : savedMeals.length === 0 ? (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <NoSavedMeals />
          </Animated.View>
        ) : (
          <>
            {loaded.error ? (
              <ErrorState title="This list may be out of date." message={loaded.error} onRetry={loaded.reload} />
            ) : null}
            <View style={{ marginBottom: spacing.xxs }}>
              <SheetIntro
                title={editing ? 'Which one needs a change?' : 'Your regulars'}
                text={editing ? 'Tap it to open it.' : "Tap one. You check it before it's saved."}
              />
            </View>
            {editing ? (
              <Animated.View
                entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
                exiting={FadeOut.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
                <AddSavedMealCard onPress={() => setCreating(true)} />
              </Animated.View>
            ) : null}
            {savedMeals.map((savedMeal) => (
              <Animated.View
                key={savedMeal.id.value}
                exiting={FadeOut.duration(motion.fade).reduceMotion(ReduceMotion.System)}
                layout={LinearTransition.duration(motion.rowCollapse).reduceMotion(ReduceMotion.System)}>
                <SavedMealCard
                  savedMeal={savedMeal}
                  editing={editing}
                  onPress={() => (editing ? setOpened(savedMeal.id) : setPicked(savedMeal))}
                />
              </Animated.View>
            ))}
          </>
        )}
      </ScrollView>
      <NavBar active="savedMeals" />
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
      {picked !== null ? (
        <NewMealSheet
          estimated={picked.items}
          intro={{ title: `${picked.name}!`, text: 'Check it, then save.' }}
          onSaved={(meal) => {
            logged.current = meal;
          }}
          onClosed={checked}
        />
      ) : null}
    </View>
  );
}
