import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { Composer, DayLinks, MealNote, PendingNote } from '@/components/day';
import { GoalCard } from '@/components/goal-card';
import { GoalSheet } from '@/components/goal-sheet';
import { KeyboardAvoidingScreen } from '@/components/keyboard-avoiding-screen';
import { MealSheet } from '@/components/meal-sheet';
import { MealTimePicker } from '@/components/meal-time-picker';
import { NewMealSheet } from '@/components/new-meal-sheet';
import { SavedMealsSheet } from '@/components/saved-meals-sheet';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { Scribbles } from '@/components/scribbles';
import { fullDayName, WeekStrip } from '@/components/week-strip';
import type { ItemDraft } from '@/domain/shared/ItemDraft';
import type { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { errorMessage } from '@/helpers/error-message';
import { addDays, formatDay, formatTime, fromDayKey, isSameDay, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, sizes, spacing } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

type Speech = { text: string; tone: 'plain' | 'error' };
type NewMeal = { items: readonly ItemDraft[]; eatenAt?: Date; intro?: { title: string; text: string } };
type Pending = { text: string; eatenAt?: Date };
type Panel = 'goal' | 'savedMeals' | 'time' | null;

function atTime(day: Date, time: Date): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes());
}

function openableDay(key: string | undefined, today: Date): Date | null {
  const day = key ? fromDayKey(key) : null;
  return day !== null && day.getTime() <= today.getTime() ? day : null;
}

function wentOverName(day: Date, today: Date): string {
  const ago = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (ago === 1) return 'Yesterday';
  if (ago < 7) return fullDayName(day);
  return formatDay(day);
}

export default function DayScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const params = useLocalSearchParams<{ day?: string }>();
  const today = startOfDay(new Date());
  const [day, setDay] = useState(() => openableDay(params.day, today) ?? today);
  const [seenParam, setSeenParam] = useState(params.day);
  const isToday = isSameDay(day, today);

  const log = useLoader(toDayKey(day), () => mealService.mealsOfDay(day));
  const week = useLoader(`week ${toDayKey(startOfWeek(day))}`, () => mealService.weekOverview(day));
  const meals = log.data;
  const summary = week.data?.find((daySummary) => isSameDay(daySummary.day, day));

  const [description, setDescription] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [speech, setSpeech] = useState<Speech | null>(null);
  const [mealTime, setMealTime] = useState<Date | null>(null);
  const [newMeal, setNewMeal] = useState<NewMeal | null>(null);
  const [openMeal, setOpenMeal] = useState<MealId | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [listHeight, setListHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [atTop, setAtTop] = useState(false);

  if (params.day !== seenParam) {
    setSeenParam(params.day);
    const opened = openableDay(params.day, today);
    if (opened !== null) {
      setDay(opened);
      setSpeech(null);
    }
  }

  useEffect(() => {
    if (params.day !== undefined) router.setParams({ day: undefined });
  }, [params.day]);

  const nextEatenAt = mealTime ? atTime(day, mealTime) : undefined;

  const reload = () => {
    log.reload();
    week.reload();
  };

  const goTo = (next: Date) => {
    setDay(next.getTime() > today.getTime() ? today : next);
    setSpeech(null);
  };

  const open = (next: Panel) => {
    setPanel(next);
    setSpeech(null);
  };

  const showMeal = (id: MealId) => {
    setOpenMeal(id);
    setSpeech(null);
  };

  const addByHand = () => {
    setNewMeal({ items: [], eatenAt: nextEatenAt });
    setSpeech(null);
  };

  const pickSaved = (savedMeal: SavedMeal) => {
    setNewMeal({
      items: savedMeal.items,
      eatenAt: nextEatenAt,
      intro: { title: `${savedMeal.name}!`, text: 'Check it, then save.' },
    });
  };

  const edit = (text: string) => {
    setDescription(text);
    setSpeech(null);
  };

  const estimate = async () => {
    const typed = description;
    const eatenAt = nextEatenAt;
    if (pending !== null || typed.trim() === '') return;
    Keyboard.dismiss();
    setPending({ text: typed, eatenAt });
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
        setNewMeal({ items: drafts, eatenAt });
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
    setMealTime(null);
    setSpeech(null);
    reload();
  };

  const pendingShown =
    pending !== null && (pending.eatenAt ? isSameDay(pending.eatenAt, day) : isToday) ? pending : null;
  const wentOver =
    !isToday && summary !== undefined && summary.goal !== null && summary.total.calories > summary.goal.calories;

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
          : wentOver
            ? {
                text: `${wentOverName(day, today)} went over. Today's a fresh start, let's make it count!`,
                tone: 'plain',
              }
            : null));

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
      <KeyboardAvoidingScreen>
        <View style={{ flex: 1, paddingTop: insets.top, paddingHorizontal: spacing.screen }}>
          <WeekStrip
            day={day}
            today={today}
            week={week.data}
            onOpenDay={goTo}
            onMoveWeek={(weeks) => goTo(addDays(day, weeks * 7))}
            onOpenWeek={() => router.push({ pathname: '/week', params: { day: toDayKey(day) } })}
          />
          <GoalCard
            summary={summary}
            error={week.error}
            isToday={isToday}
            onRetry={week.reload}
            onOpenGoal={() => open('goal')}
          />
          <View style={{ flex: 1 }}>
            <ScrollView
              ref={scrollRef}
              style={{ flex: 1 }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingTop: spacing.xs, paddingBottom: spacing.md }}
              scrollEventThrottle={16}
              onLayout={(event) => setListHeight(event.nativeEvent.layout.height)}
              onScroll={(event) => setAtTop(event.nativeEvent.contentOffset.y <= 1)}
              onContentSizeChange={(_width, height) => {
                setContentHeight(height);
                setAtTop(false);
                scrollRef.current?.scrollToEnd({ animated: pending !== null });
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
                      onPress={() => showMeal(meal.id)}
                      disabled={pending !== null}
                    />
                  ))}
                </>
              )}
              {pendingShown ? (
                <PendingNote
                  text={pendingShown.text}
                  time={pendingShown.eatenAt ? formatTime(pendingShown.eatenAt) : undefined}
                />
              ) : null}
            </ScrollView>
            {contentHeight > listHeight + 1 && !atTop ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: sizes.dayListFade,
                  backgroundImage: gradients.dayListFade,
                }}
              />
            ) : null}
          </View>
          <View style={{ paddingBottom: insets.bottom }}>
            {said ? (
              <Animated.View
                key={said.text}
                entering={FadeIn.duration(motion.fade)}
                style={{ marginBottom: 10 }}>
                <BurgerSays size={sizes.burgerDaySays} tone={said.tone}>
                  {said.text}
                </BurgerSays>
              </Animated.View>
            ) : null}
            <Composer
              value={description}
              onChangeText={edit}
              onSend={estimate}
              busy={pending !== null}
              time={mealTime}
              onPickTime={() => open('time')}
              onClearTime={() => setMealTime(null)}
            />
            <DayLinks
              onAddByHand={addByHand}
              onSavedMeals={() => open('savedMeals')}
              disabled={pending !== null}
            />
          </View>
        </View>
      </KeyboardAvoidingScreen>
      {panel === 'time' ? (
        <MealTimePicker value={mealTime ?? new Date()} onPick={setMealTime} onClosed={() => setPanel(null)} />
      ) : null}
      {panel === 'goal' ? <GoalSheet onChanged={week.reload} onClosed={() => setPanel(null)} /> : null}
      {panel === 'savedMeals' ? <SavedMealsSheet onPick={pickSaved} onClosed={() => setPanel(null)} /> : null}
      {newMeal !== null ? (
        <NewMealSheet
          estimated={newMeal.items}
          eatenAt={newMeal.eatenAt}
          intro={newMeal.intro}
          onSaved={showSaved}
          onClosed={() => setNewMeal(null)}
        />
      ) : null}
      {openMeal !== null ? (
        <MealSheet mealId={openMeal} onChanged={reload} onClosed={() => setOpenMeal(null)} />
      ) : null}
    </View>
  );
}
