import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bowl } from '@/components/bowl';
import { BurgerSays } from '@/components/burger';
import { AddByHand, Composer, MealNote, PendingNote } from '@/components/day';
import { GoalCard } from '@/components/goal-card';
import { KeyboardAvoidingScreen } from '@/components/keyboard-avoiding-screen';
import { MealSheet } from '@/components/meal-sheet';
import { MealTimePicker } from '@/components/meal-time-picker';
import { useKeyboardShown, useNavBarHeight, useTabReselect } from '@/components/nav-bar';
import { NewMealSheet } from '@/components/new-meal-sheet';
import { QuickSavedMeals, QuickSavedMealsScrim } from '@/components/quick-saved-meals';
import { ErrorState, LoadingState } from '@/components/screen-state';
import { WeekStrip } from '@/components/week-strip';
import type { ItemDraft } from '@/domain/shared/ItemDraft';
import type { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { eatenAtFor, logParams } from '@/helpers/eaten-at';
import { errorMessage } from '@/helpers/error-message';
import {
  formatDay,
  formatLongDay,
  formatTime,
  formatWeekday,
  fromDayKey,
  isSameDay,
  startOfDay,
  startOfWeek,
  toDayKey,
} from '@/helpers/format';
import { mealService } from '@/setup/meal-service';
import { colors, gradients, motion, sizes, spacing } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

type Speech = { text: string; tone: 'plain' | 'error' };
type NewMeal = { items: readonly ItemDraft[]; eatenAt?: Date };
type Pending = { text: string; eatenAt?: Date };
type Panel = 'time' | null;

const SHADOW_ROOM = 16;
const EMPTY_BOWL_ROOM = 220;

function openableDay(key: string | undefined, today: Date): Date | null {
  const day = key ? fromDayKey(key) : null;
  return day !== null && day.getTime() <= today.getTime() ? day : null;
}

function wentOverName(day: Date, today: Date): string {
  const ago = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (ago === 1) return 'Yesterday';
  if (ago < 7) return formatWeekday(day);
  return formatDay(day);
}

export default function DayScreen() {
  const insets = useSafeAreaInsets();
  const navBarHeight = useNavBarHeight();
  const keyboardShown = useKeyboardShown();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const router = useRouter();
  const params = useLocalSearchParams<{ day?: string; logged?: string }>();
  const today = startOfDay(new Date());
  const [day, setDay] = useState(() => openableDay(params.day, today) ?? today);
  const [seenParams, setSeenParams] = useState({ day: params.day, logged: params.logged });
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
  const [savedOpen, setSavedOpen] = useState(false);
  const [logging, setLogging] = useState(false);
  const [composerHeight, setComposerHeight] = useState(0);
  const [listHeight, setListHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [atTop, setAtTop] = useState(false);
  const [weeksVersion, setWeeksVersion] = useState(0);

  if (params.day !== seenParams.day || params.logged !== seenParams.logged) {
    setSeenParams({ day: params.day, logged: params.logged });
    const opened = openableDay(params.day, today);
    if (opened !== null) {
      setDay(opened);
      setSpeech(params.logged ? { text: `${params.logged} is in.`, tone: 'plain' } : null);
      setSavedOpen(false);
      if (params.logged) setMealTime(null);
    }
  }

  useEffect(() => {
    if (params.day !== undefined || params.logged !== undefined) {
      router.setParams({ day: undefined, logged: undefined });
    }
  }, [router, params.day, params.logged]);

  const nextEatenAt = () => (mealTime !== null || !isToday ? eatenAtFor(day, mealTime, new Date()) : undefined);

  const reload = () => {
    log.reload();
    week.reload();
    setWeeksVersion((version) => version + 1);
  };

  const goTo = (next: Date) => {
    setDay(next.getTime() > today.getTime() ? today : next);
    setSpeech(null);
  };

  useTabReselect(() => goTo(today));

  const open = (next: Panel) => {
    setPanel(next);
    setSpeech(null);
    setSavedOpen(false);
  };

  const showMeal = (id: MealId) => {
    setOpenMeal(id);
    setSpeech(null);
  };

  const addByHand = () => {
    setNewMeal({ items: [], eatenAt: nextEatenAt() });
    setSpeech(null);
  };

  const edit = (text: string) => {
    setDescription(text);
    setSpeech(null);
  };

  const estimate = async () => {
    const typed = description;
    const eatenAt = nextEatenAt();
    if (pending !== null || typed.trim() === '') return;
    Keyboard.dismiss();
    setSavedOpen(false);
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

  const toggleSaved = () => {
    Keyboard.dismiss();
    setSpeech(null);
    setSavedOpen((shown) => !shown);
  };

  const openAllSaved = () => {
    setSavedOpen(false);
    router.push({ pathname: '/saved-meals', params: logParams(day, mealTime) });
  };

  const openScan = () => {
    Keyboard.dismiss();
    setSavedOpen(false);
    setSpeech(null);
    router.push({ pathname: '/scan', params: logParams(day, mealTime) });
  };

  const openPhoto = () => {
    Keyboard.dismiss();
    setSavedOpen(false);
    setSpeech(null);
    const note = description.trim();
    setDescription('');
    router.push({ pathname: '/meal-photo', params: { ...logParams(day, mealTime), ...(note !== '' ? { note } : {}) } });
  };

  const logSaved = async (savedMeal: SavedMeal) => {
    if (logging) return;
    setLogging(true);
    try {
      const meal = await mealService.logMeal(eatenAtFor(day, mealTime, new Date()), savedMeal.items);
      const goal = summary?.goal ?? null;
      const over = goal !== null && summary !== undefined && summary.total.calories + meal.total().calories > goal.calories;
      showSaved(meal);
      setSpeech({ text: over ? `${savedMeal.name} is in.` : `${savedMeal.name} is in. Easy!`, tone: 'plain' });
    } catch (failure) {
      setSpeech({ text: `Hmm, I couldn't log that. ${errorMessage(failure)}`, tone: 'error' });
    } finally {
      setSavedOpen(false);
      setLogging(false);
    }
  };

  const composerBottom = keyboardShown ? 10 : navBarHeight + 10;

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
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <KeyboardAvoidingScreen raised={savedOpen}>
        <View style={{ flex: 1, paddingTop: insets.top, paddingHorizontal: spacing.screen }}>
          <WeekStrip day={day} today={today} week={week.data} version={weeksVersion} onOpenDay={goTo} />
          <GoalCard
            summary={summary}
            error={week.error}
            isToday={isToday}
            onRetry={week.reload}
          />
          <View style={{ flex: 1 }}>
            <ScrollView
              ref={scrollRef}
              style={{ flex: 1, marginHorizontal: -spacing.screen, marginBottom: -SHADOW_ROOM }}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'flex-end',
                paddingTop: spacing.xs,
                paddingHorizontal: spacing.screen,
                paddingBottom: spacing.md + SHADOW_ROOM,
              }}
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
              {meals !== undefined ? <AddByHand onPress={addByHand} disabled={pending !== null} /> : null}
            </ScrollView>
            {isToday && meals !== undefined && meals.length === 0 && pendingShown === null && listHeight > EMPTY_BOWL_ROOM ? (
              <View
                pointerEvents="none"
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                <Bowl width={sizes.bowlDay.width} height={sizes.bowlDay.height} line={1.4} />
              </View>
            ) : null}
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
          {savedOpen ? <QuickSavedMealsScrim onPress={() => setSavedOpen(false)} /> : null}
          <View pointerEvents="box-none" style={{ paddingBottom: composerBottom }}>
            {said && !savedOpen ? (
              <Animated.View
                key={said.text}
                style={[
                  { marginBottom: 8 },
                  reducedMotion
                    ? null
                    : {
                        animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
                        animationDuration: motion.fade,
                      },
                ]}>
                <BurgerSays size={sizes.burgerDaySmall} tone={said.tone} small>
                  {said.text}
                </BurgerSays>
              </Animated.View>
            ) : null}
            <View onLayout={(event) => setComposerHeight(event.nativeEvent.layout.height)}>
              <Composer
                value={description}
                onChangeText={edit}
                onSend={estimate}
                busy={pending !== null}
                time={mealTime}
                onPickTime={() => open('time')}
                onClearTime={() => setMealTime(null)}
                logsTo={isToday ? undefined : formatLongDay(day, today)}
                savedOpen={savedOpen}
                onToggleSaved={toggleSaved}
                onScan={openScan}
                onPhoto={openPhoto}
              />
            </View>
          </View>
          {savedOpen ? (
            <QuickSavedMeals
              bottom={composerBottom + composerHeight}
              logsTo={isToday ? undefined : formatLongDay(day, today)}
              time={formatTime(mealTime ?? new Date())}
              timeSet={mealTime !== null}
              busy={logging}
              onPick={logSaved}
              onOpenAll={openAllSaved}
              onClose={() => setSavedOpen(false)}
            />
          ) : null}
        </View>
      </KeyboardAvoidingScreen>
      {panel === 'time' ? (
        <MealTimePicker value={mealTime ?? new Date()} onPick={setMealTime} onClosed={() => setPanel(null)} />
      ) : null}
      {newMeal !== null ? (
        <NewMealSheet
          estimated={newMeal.items}
          eatenAt={newMeal.eatenAt}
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
