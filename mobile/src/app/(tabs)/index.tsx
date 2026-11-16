import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, useAnimatedRef, useScrollOffset, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddModuleSheet } from '@/components/add-module-sheet';
import { Burger } from '@/components/burger';
import { PressableScale } from '@/components/buttons';
import { CaffeineTile } from '@/components/caffeine-tile';
import { DashboardModules } from '@/components/dashboard-modules';
import { TrendSlot, WithinTile } from '@/components/dashboard-tiles';
import { DashboardWeek } from '@/components/dashboard-week';
import { Icon } from '@/components/icon';
import { MicrosTile } from '@/components/micros-tile';
import { DoneBar, NavBar, useNavBarHeight } from '@/components/nav-bar';
import { ErrorState } from '@/components/screen-state';
import { WeekCheckCard, WeekCheckSheet } from '@/components/week-check';
import { WeightSheet } from '@/components/weight-sheet';
import { WeightTile } from '@/components/weight-tile';
import type { WeekCheck } from '@/coaching/domain/week-check/WeekCheck';
import { WeekCheckStatus } from '@/coaching/domain/week-check/WeekCheckStatus';
import type { DaySummary } from '@/domain/shared/DaySummary';
import { trendWindow } from '@/helpers/calories-trend';
import { burgerLine, type Metric } from '@/helpers/dashboard';
import { addModule, type ModuleKey, offModules } from '@/helpers/dashboard-layout';
import { fromDayKey, isSameDay, startOfDay, startOfWeek, toDayKey } from '@/helpers/format';
import { useDashboardLayout } from '@/helpers/use-dashboard-layout';
import { useLoader } from '@/helpers/use-loader';
import { coachService } from '@/setup/coach-service';
import { mealService } from '@/setup/meal-service';
import { sleepService } from '@/setup/sleep-service';
import { weightService } from '@/setup/weight-service';
import { colors, motion, shadows, sizes, spacing, type } from '@/theme';

function chosenDay(key: string, today: Date): Date {
  const day = fromDayKey(key);
  if (day === null || day.getTime() > today.getTime()) return today;
  return day;
}

function Title({
  says,
  editing,
  canEdit,
  onEdit,
}: {
  says: string | null;
  editing: boolean;
  canEdit: boolean;
  onEdit: () => void;
}) {
  return (
    <View
      style={{
        height: 54,
        paddingTop: 4,
        paddingLeft: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Text accessibilityRole="header" numberOfLines={1} style={type.heading}>
        Dashboard
      </Text>
      <View style={{ flexShrink: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-end', marginLeft: spacing.sm }}>
        {says !== null ? (
          <Animated.View
            key={says}
            entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
            accessibilityLiveRegion="polite"
            style={{
              flexShrink: 1,
              minWidth: 0,
              marginBottom: 9,
              paddingVertical: 6,
              paddingHorizontal: 10,
              backgroundColor: colors.surface,
              borderTopLeftRadius: 15,
              borderTopRightRadius: 15,
              borderBottomRightRadius: 4,
              borderBottomLeftRadius: 15,
              borderCurve: 'continuous',
              boxShadow: shadows.card,
            }}>
            <Text numberOfLines={1} style={type.dashboardSays}>
              {says}
            </Text>
          </Animated.View>
        ) : null}
        <Burger size={sizes.burgerDashboard} />
        <View style={{ alignSelf: 'center', marginLeft: 6 }}>
          <PressableScale
            label={editing ? 'Done changing the Dashboard' : 'Change the Dashboard'}
            onPress={onEdit}
            disabled={!canEdit}
            style={{
              width: sizes.editButton,
              height: sizes.editButton,
              borderRadius: sizes.editButton / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: editing ? colors.green : colors.surface,
              boxShadow: editing ? shadows.go : shadows.card,
            }}>
            <Icon name="modules" size={19} color={editing ? colors.onGreen : colors.ink2} />
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const navBarHeight = useNavBarHeight();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollOffset(scrollRef);
  const contentHeight = useSharedValue(0);
  const added = useRef(false);
  const now = new Date();
  const today = startOfDay(now);
  const weekStart = startOfWeek(today);
  const [chosenKey, setChosenKey] = useState(() => toDayKey(today));
  const [metric, setMetric] = useState<Metric>('kcal');
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [weighing, setWeighing] = useState(false);
  const [checking, setChecking] = useState<{ check: WeekCheck; was: number | null } | null>(null);
  const [cardHeld, setCardHeld] = useState(false);
  const burnBefore = useRef(new Map<number, number | null>());
  const { layout, notKept, show, keep } = useDashboardLayout();
  const caffeine = useLoader(`caffeine ${toDayKey(today)}`, () => mealService.caffeineCurve(today));
  const bedtime = useLoader('bedtime', () => sleepService.bedtime());
  const weights = useLoader(`weights ${toDayKey(today)}`, () => weightService.weightTrend());

  const week = useLoader(`dashboard ${toDayKey(weekStart)}`, () => mealService.weekOverview(today));
  const trend = useLoader(`calories trend ${toDayKey(today)}`, () => {
    const { from, to } = trendWindow(today, '1M');
    return mealService.daysOverview(from, to);
  });
  const weekCheck = useLoader(`week check ${toDayKey(today)}`, () => coachService.startWeekCheck());
  const summaries = week.data;
  const check = weekCheck.data ?? null;
  const showCheck = check !== null && (!editing || cardHeld);

  // The burn before this week check, for its "was". Once the days are settled it can no longer be read.
  const openCheck = async () => {
    if (check === null || checking) return;
    const key = check.week.getTime();
    if (!burnBefore.current.has(key) && check.status === WeekCheckStatus.SETTLING_DAYS) {
      burnBefore.current.set(key, await coachService.expenditure().catch(() => null));
    }
    setChecking({ check, was: burnBefore.current.get(key) ?? null });
  };
  const chosen = chosenDay(chosenKey, today);

  const backToToday = () => {
    setChosenKey(toDayKey(today));
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const finishEditing = () => {
    if (dragging) return;
    setEditing(false);
    setCardHeld(false);
  };

  const back = useEffectEvent(() => {
    if (!editing) return false;
    finishEditing();
    return true;
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => subscription.remove();
  }, []);

  const moduleContent = (key: ModuleKey, shown: readonly DaySummary[]) => {
      if (key === 'week') {
        return (
          <DashboardWeek
            summaries={shown}
            today={today}
            chosen={chosen}
            metric={metric}
            paging={!editing && !dragging}
            onChoose={(day) => setChosenKey(toDayKey(day))}
            onMetric={setMetric}
          />
        );
      }
      if (key === 'trend') return <TrendSlot trend={trend} today={today} onOpen={() => router.push('/calories-trend')} />;
      if (key === 'within') return <WithinTile summaries={shown} today={today} />;
      if (key === 'micros') {
        const todaySummary = shown.find((summary) => isSameDay(summary.day, today));
        return <MicrosTile total={todaySummary?.total ?? null} onPress={() => router.push('/micros')} />;
      }
      if (key === 'weight') {
        return (
          <View style={{ flex: 1, minWidth: 0 }}>
            <WeightTile
              trend={weights}
              today={today}
              onLog={() => setWeighing(true)}
              onOpen={() => router.push('/body-weight')}
            />
          </View>
        );
      }
      return (
        <CaffeineTile
          curve={caffeine}
          bedtime={bedtime.data ?? null}
          day={today}
          now={now}
          onPress={() => router.push('/caffeine')}
        />
      );
  };

  let says: string | null = null;
  if (summaries !== undefined) {
    if (notKept) says = "I couldn't save that.";
    else if (editing) says = 'Make it yours!';
    else says = burgerLine(summaries, today);
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Animated.ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        scrollEnabled={!dragging}
        onContentSizeChange={(_width, height) => contentHeight.set(height)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingHorizontal: spacing.screen,
          paddingBottom: navBarHeight + spacing.md,
        }}>
        <Title
          says={says}
          editing={editing}
          canEdit={summaries !== undefined}
          onEdit={() => {
            if (!dragging) setEditing((value) => !value);
          }}
        />
        {showCheck ? <WeekCheckCard week={check.week} onPress={openCheck} /> : null}
        {summaries === undefined ? (
          week.error !== undefined ? (
            <ErrorState title="I couldn't open this week." message={week.error} onRetry={week.reload} />
          ) : (
            <Animated.View
              entering={FadeIn.delay(motion.sheetOpen).duration(motion.fade).reduceMotion(ReduceMotion.System)}
              style={{ paddingVertical: spacing.xl, alignItems: 'center' }}>
              <ActivityIndicator color={colors.green} accessibilityLabel="Gathering your week…" />
            </Animated.View>
          )
        ) : (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <DashboardModules
              layout={layout}
              editing={editing}
              scroller={{
                ref: scrollRef,
                offset: scrollOffset,
                contentHeight,
                coveredTop: insets.top,
                coveredBottom: navBarHeight,
              }}
              renderModule={(key) => moduleContent(key, summaries)}
              onHold={() => {
                if (!editing) setCardHeld(true);
                setEditing(true);
              }}
              onShow={show}
              onKeep={keep}
              onAdd={() => setAdding(true)}
              onDragging={(value) => {
                setDragging(value);
                if (!value) setCardHeld(false);
              }}
            />
            {week.error !== undefined ? (
              <ErrorState title="This week may be out of date." message={week.error} onRetry={week.reload} />
            ) : null}
          </Animated.View>
        )}
      </Animated.ScrollView>
      {editing ? (
        <DoneBar onPress={finishEditing} />
      ) : (
        <NavBar active="dashboard" onReselect={backToToday} />
      )}
      {adding && summaries !== undefined ? (
        <AddModuleSheet
          modules={offModules(layout)}
          renderModule={(key) => moduleContent(key, summaries)}
          onAdd={(key) => {
            added.current = true;
            keep(addModule(layout, key));
          }}
          onClosed={() => {
            setAdding(false);
            if (added.current) scrollRef.current?.scrollToEnd({ animated: true });
            added.current = false;
          }}
        />
      ) : null}
      {checking !== null ? (
        <WeekCheckSheet
          check={checking.check}
          was={checking.was}
          onAnswered={() => {
            weekCheck.reload();
            week.reload();
            trend.reload();
          }}
          onClosed={() => {
            setChecking(null);
            weekCheck.reload();
          }}
        />
      ) : null}
      {weighing && weights.data !== undefined ? (
        <WeightSheet trend={weights.data} today={today} onSaved={weights.reload} onClosed={() => setWeighing(false)} />
      ) : null}
    </View>
  );
}
