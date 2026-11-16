import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import type { WeekCheck } from '@/coaching/domain/week-check/WeekCheck';
import type { DaySummary } from '@/domain/shared/DaySummary';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatWeekSpan, sameGoal } from '@/helpers/coach';
import { isLogged } from '@/helpers/dashboard';
import { errorMessage } from '@/helpers/error-message';
import { addDays, formatCalories, isSameDay } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { coachService } from '@/setup/coach-service';
import { goalService } from '@/setup/goal-service';
import { mealService } from '@/setup/meal-service';
import { colors, motion, radius, shadows, spacing, type } from '@/theme';

import { PillButton, PressableScale } from './buttons';
import { Card, ErrorText } from './cards';
import {
  BurnCard,
  CompareCard,
  GoalStaysCard,
  GoalStaysIntro,
  GoButton,
  Progress,
  Question,
  QuietButton,
  RoundBack,
  StepCount,
} from './coach-parts';
import { Icon } from './icon';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const BOX = 22;

// Not a module: it sits above the modules until the week check is answered.
export function WeekCheckCard({ week, onPress }: { week: Date; onPress: () => void }) {
  return (
    <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)} style={{ marginBottom: 10 }}>
      <PressableScale
        label={`Your week check is ready, ${formatWeekSpan(week)}, two short steps`}
        onPress={onPress}
        style={{
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 9,
          paddingLeft: 11,
          paddingRight: 12,
          borderRadius: radius.card,
          borderCurve: 'continuous',
          backgroundColor: colors.green,
          boxShadow: shadows.go,
        }}>
        <View
          style={{
            width: 33,
            height: 33,
            borderRadius: 11,
            borderCurve: 'continuous',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.glass,
          }}>
          <Icon name="coach" size={18} color={colors.onGreen} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={type.weekCheckTitle}>
            Your week check is ready
          </Text>
          <Text numberOfLines={1} style={type.weekCheckSub}>
            {formatWeekSpan(week)} · two short steps
          </Text>
        </View>
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            transform: [{ rotate: '180deg' }],
          }}>
          <Icon name="back" size={15} color={colors.green} />
        </View>
      </PressableScale>
    </Animated.View>
  );
}

type Settled = { check: WeekCheck; expenditure: number; goal: Nutrition | null };

export function WeekCheckSheet({
  check,
  was,
  onAnswered,
  onClosed,
}: {
  check: WeekCheck;
  was: number | null;
  onAnswered: () => void;
  onClosed: () => void;
}) {
  const week = check.week;
  const days = useLoader(`week check days ${week.getTime()}`, () => mealService.daysOverview(week, addDays(week, 6)));
  const [ticked, setTicked] = useState<readonly Date[]>(() => check.halfLoggedDays);
  const [settled, setSettled] = useState<Settled | null>(null);
  const [busy, setBusy] = useState<'next' | 'accept' | 'decline' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const run = async (kind: 'next' | 'accept' | 'decline', action: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  };

  const next = () =>
    run('next', async () => {
      const result = await coachService.settleDays(week, ticked);
      const [expenditure, goal] = await Promise.all([coachService.expenditure(), goalService.goalOfDay(new Date())]);
      setSettled({ check: result, expenditure, goal });
    });

  const answer = (kind: 'accept' | 'decline') =>
    run(kind, async () => {
      if (kind === 'accept') await coachService.acceptWeekCheck(week);
      else await coachService.declineWeekCheck(week);
      onAnswered();
      setClosing(true);
    });

  const toggle = (day: Date) => {
    setTicked((current) =>
      current.some((other) => isSameDay(other, day)) ? current.filter((other) => !isSameDay(other, day)) : [...current, day],
    );
  };

  const step = settled === null ? 1 : 2;
  const proposal = settled?.check.proposal ?? null;
  const stays = settled !== null && proposal !== null && sameGoal(proposal, settled.goal);

  return (
    <Sheet
      closing={closing}
      locked={busy !== null}
      onRequestClose={() => setClosing(true)}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={
            step === 1 ? (
              <PillButton label="Cancel" onPress={() => setClosing(true)} disabled={busy !== null} />
            ) : (
              <RoundBack
                onPress={() => {
                  setError(null);
                  setSettled(null);
                }}
                disabled={busy !== null}
              />
            )
          }
          title="Week check"
          right={<StepCount step={step} of={2} />}
        />
      }>
      <View style={{ flex: 1 }}>
        <Progress step={step} of={2} />
        {settled === null ? (
          days.data === undefined ? (
            days.error ? (
              <ErrorState title="I couldn't open this week." message={days.error} onRetry={days.reload} />
            ) : (
              <LoadingState label="Gathering the week…" />
            )
          ) : (
            <Animated.View key="days" entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
              <Question title="Any days half logged?" sub="Ticked days are left out. I ticked the ones under half your goal." />
              <DayList summaries={days.data} ticked={ticked} onToggle={toggle} />
              <MarkNote summaries={days.data} />
            </Animated.View>
          )
        ) : proposal === null ? null : stays && settled.goal ? (
          <Animated.View key="stays" entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <GoalStaysIntro text="Same as last week. Keep it going!" />
            <GoalStaysCard expenditure={settled.expenditure} goal={settled.goal} />
          </Animated.View>
        ) : (
          <Animated.View key="proposal" entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <BurnCard expenditure={settled.expenditure} was={was} />
            <View style={{ height: 10 }} />
            <CompareCard proposal={proposal} now={settled.goal} />
          </Animated.View>
        )}
        {error ? <ErrorText message={error} /> : null}
        <View style={{ flex: 1, minHeight: spacing.xl }} />
        {settled === null ? (
          <GoButton label="Next" onPress={next} disabled={days.data === undefined} busy={busy === 'next'} />
        ) : stays ? (
          <GoButton label="Got it" onPress={() => answer('accept')} busy={busy === 'accept'} />
        ) : (
          <>
            <GoButton
              label="Use the new goal"
              onPress={() => answer('accept')}
              busy={busy === 'accept'}
              disabled={busy === 'decline'}
            />
            <View style={{ height: 6 }} />
            <QuietButton
              label={settled.goal ? `No, keep ${formatCalories(settled.goal.calories)} kcal` : 'Not now'}
              onPress={() => answer('decline')}
              busy={busy === 'decline'}
              disabled={busy === 'accept'}
            />
          </>
        )}
      </View>
    </Sheet>
  );
}

function DayList({
  summaries,
  ticked,
  onToggle,
}: {
  summaries: readonly DaySummary[];
  ticked: readonly Date[];
  onToggle: (day: Date) => void;
}) {
  const largest = Math.max(1, ...summaries.map((summary) => summary.total.calories));
  return (
    <Card style={{ overflow: 'hidden' }}>
      {summaries.map((summary, index) => {
        const day = summary.day;
        const logged = isLogged(summary);
        const out = logged && ticked.some((other) => isSameDay(other, day));
        const goal = summary.goal?.calories ?? null;
        const scale = goal ?? largest;
        const fill = logged ? Math.min(1, summary.total.calories / scale) : 0;
        const name = `${WEEKDAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
        return (
          <Pressable
            key={day.getTime()}
            accessibilityRole="checkbox"
            accessibilityLabel={
              logged ? `${name}, ${formatCalories(summary.total.calories)} kcal, ${out ? 'left out' : 'counted'}` : `${name}, nothing logged`
            }
            accessibilityState={{ checked: out, disabled: !logged }}
            disabled={!logged}
            onPress={() => onToggle(day)}
            style={({ pressed }) => ({
              minHeight: 45,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingLeft: 13,
              paddingRight: 12,
              borderTopWidth: index === 0 ? 0 : 1,
              borderColor: colors.track,
              backgroundColor: out ? 'rgba(245, 240, 232, 0.7)' : pressed ? colors.soft : 'transparent',
            })}>
            <Text numberOfLines={1} style={[type.coachDay, { width: 86 }, out || !logged ? { color: colors.chartNote } : null]}>
              {WEEKDAYS[day.getDay()]} <Text style={type.coachDayDate}>{day.getDate()} {MONTHS[day.getMonth()]}</Text>
            </Text>
            <View style={{ flex: 1, height: 5, borderRadius: 2.5, backgroundColor: '#EFE9DF' }}>
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${fill * 100}%`,
                  borderRadius: 2.5,
                  backgroundColor: colors.ringNoGoalDashed,
                }}
              />
              {goal !== null ? (
                <View
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: -3,
                    bottom: -3,
                    width: 2,
                    marginLeft: -1,
                    borderRadius: 1,
                    backgroundColor: colors.faint,
                  }}
                />
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[type.coachDayKcal, { width: 66, textAlign: 'right' }, out || !logged ? { color: colors.chartNote } : null]}>
              {logged ? formatCalories(summary.total.calories) : '–'}
              {logged ? <Text style={[type.coachAnswerUnit, { fontSize: 11.5 }]}> kcal</Text> : null}
            </Text>
            <View style={{ width: BOX, alignItems: 'center' }}>
              {logged ? (
                <View
                  style={{
                    width: BOX,
                    height: BOX,
                    borderRadius: 7,
                    borderCurve: 'continuous',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: out ? 0 : 2,
                    borderColor: colors.ringNoGoal,
                    backgroundColor: out ? colors.green : colors.surface,
                  }}>
                  {out ? <Icon name="check" size={14} color={colors.onGreen} /> : null}
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}

function MarkNote({ summaries }: { summaries: readonly DaySummary[] }) {
  const goals = [...new Set(summaries.map((summary) => summary.goal?.calories).filter((goal) => goal !== undefined))];
  if (goals.length === 0) return null;
  const text =
    goals.length === 1
      ? `The mark on each line is half your goal, ${formatCalories(goals[0] / 2)} kcal.`
      : "The mark on each line is half that day's goal.";
  return <Text style={[type.footnote, { marginTop: 10, marginHorizontal: 6 }]}>{text}</Text>;
}
