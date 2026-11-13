import { type ComponentRef, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { TextButton } from '@/components/buttons';
import { Composer, DayPill, MealNote, PendingNote, TotalsPill } from '@/components/day';
import { KeyboardAvoidingScreen } from '@/components/keyboard-avoiding-screen';
import { MealSheet } from '@/components/meal-sheet';
import { NewMealSheet } from '@/components/new-meal-sheet';
import { ErrorState, LoadingState } from '@/components/screen-state';
import type { ItemDraft } from '@/domain/ItemDraft';
import type { Meal } from '@/domain/Meal';
import type { MealId } from '@/domain/MealId';
import { errorMessage } from '@/error-message';
import { addDays, isSameDay, startOfDay } from '@/format';
import { mealService } from '@/meal-service';
import { colors, gradients, motion, sizes, spacing } from '@/theme';
import { useLoader } from '@/use-loader';

type Speech = { text: string; tone: 'plain' | 'error' };

export default function DayScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const today = startOfDay(new Date());
  const isToday = isSameDay(day, today);

  const log = useLoader(day.toISOString(), () =>
    Promise.all([mealService.mealsOfDay(day), mealService.totalOfDay(day)]),
  );
  const [meals, total] = log.data ?? [undefined, undefined];

  const [description, setDescription] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [speech, setSpeech] = useState<Speech | null>(null);
  const [newMeal, setNewMeal] = useState<readonly ItemDraft[] | null>(null);
  const [openMeal, setOpenMeal] = useState<MealId | null>(null);

  const goTo = (next: Date) => setDay(next.getTime() > today.getTime() ? today : next);

  const edit = (text: string) => {
    setDescription(text);
    setSpeech(null);
  };

  const estimate = async () => {
    const typed = description;
    if (pending !== null || typed.trim() === '') return;
    Keyboard.dismiss();
    setPending(typed);
    setDescription('');
    setSpeech(null);
    try {
      const drafts = await mealService.estimate(typed);
      if (drafts.length === 0) {
        setDescription(typed);
        setSpeech({
          text: "I couldn't find any food or drink in that. Try naming what you ate, with a rough amount.",
          tone: 'plain',
        });
      } else {
        setNewMeal(drafts);
      }
    } catch (failure) {
      setDescription(typed);
      setSpeech({ text: `Hmm, I couldn't count that. ${errorMessage(failure)}`, tone: 'error' });
    } finally {
      setPending(null);
    }
  };

  const showSaved = (meal: Meal) => {
    setDay(startOfDay(meal.eatenAt));
    log.reload();
  };

  const said: Speech | null =
    pending !== null
      ? { text: 'Let me chew on that…', tone: 'plain' }
      : (speech ??
        (meals !== undefined && meals.length === 0
          ? {
              text: isToday
                ? "Nothing here yet today. Tell me what you ate and I'll count it."
                : 'Nothing was logged on this day.',
              tone: 'plain',
            }
          : null));

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <KeyboardAvoidingScreen>
        <View style={{ flex: 1, paddingTop: insets.top, paddingHorizontal: spacing.screen }}>
          <DayPill
            day={day}
            onPrevious={() => goTo(addDays(day, -1))}
            onNext={() => goTo(addDays(day, 1))}
            canGoNext={!isToday}
          />
          <ScrollView
            ref={scrollRef}
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: spacing.md }}
            onContentSizeChange={() => {
              if (pending !== null) scrollRef.current?.scrollToEnd({ animated: true });
            }}>
            {meals === undefined ? (
              log.error ? (
                <ErrorState title="I couldn't open this day." message={log.error} onRetry={log.reload} />
              ) : (
                <Animated.View entering={FadeIn.delay(motion.sheetOpen).duration(motion.fade)}>
                  <LoadingState label="Flipping to that page…" />
                </Animated.View>
              )
            ) : (
              <>
                {log.error ? (
                  <ErrorState title="This day may be out of date." message={log.error} onRetry={log.reload} />
                ) : null}
                {meals.map((meal) => (
                  <MealNote
                    key={meal.id.value}
                    meal={meal}
                    onPress={() => setOpenMeal(meal.id)}
                    disabled={pending !== null}
                  />
                ))}
              </>
            )}
            {pending !== null && isToday ? <PendingNote text={pending} /> : null}
          </ScrollView>
          <View style={{ paddingBottom: insets.bottom }}>
            {said ? (
              <Animated.View
                key={said.text}
                entering={FadeIn.duration(motion.fade)}
                style={{ marginBottom: 10 }}>
                <BurgerSays size={sizes.burgerDay} tone={said.tone}>
                  {said.text}
                </BurgerSays>
              </Animated.View>
            ) : null}
            <TotalsPill total={total} />
            <Composer value={description} onChangeText={edit} onSend={estimate} busy={pending !== null} />
            <View style={{ marginBottom: 10 }}>
              <TextButton
                label="+ Add a meal by hand"
                size="sm"
                align="center"
                onPress={() => setNewMeal([])}
                disabled={pending !== null}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingScreen>
      {newMeal !== null ? (
        <NewMealSheet estimated={newMeal} onSaved={showSaved} onClosed={() => setNewMeal(null)} />
      ) : null}
      {openMeal !== null ? (
        <MealSheet mealId={openMeal} onChanged={log.reload} onClosed={() => setOpenMeal(null)} />
      ) : null}
    </View>
  );
}
