import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BedtimeSheet } from '@/components/bedtime-sheet';
import { BurgerSays } from '@/components/burger';
import { CoachSetupSheet } from '@/components/coach-setup-sheet';
import { CoachSheet } from '@/components/coach-sheet';
import { GoalSheet } from '@/components/goal-sheet';
import { NavBar, useNavBarHeight } from '@/components/nav-bar';
import { BedtimeRow, CoachRow, type CoachState, ComingLaterRow, GoalRow, RowDivider, SettingsGroup } from '@/components/settings';
import { startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { coachService } from '@/setup/coach-service';
import { goalService } from '@/setup/goal-service';
import { sleepService } from '@/setup/sleep-service';
import { colors, sizes, spacing, type } from '@/theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navBarHeight = useNavBarHeight();
  const today = startOfDay(new Date());
  const [goalOpen, setGoalOpen] = useState(false);
  const [bedtimeOpen, setBedtimeOpen] = useState(false);
  const [coachOpen, setCoachOpen] = useState<'setup' | 'coach' | null>(null);
  const coach = useLoader('settings coach', loadCoach);
  const bedtime = useLoader('settings bedtime', () => sleepService.bedtime());
  const goal = useLoader(`settings goal ${toDayKey(today)}`, () => goalService.goalOfDay(today));

  let says: string | null = null;
  if (goal.data === null) says = 'No goal yet. Want one? Tap the first row.';
  else if (goal.data !== undefined) says = 'All set!';

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top,
          paddingHorizontal: spacing.screen,
          paddingBottom: navBarHeight + spacing.md,
        }}>
        <View style={{ height: 54, paddingTop: 4, paddingLeft: 4, justifyContent: 'center' }}>
          <Text accessibilityRole="header" numberOfLines={1} style={type.heading}>
            Settings
          </Text>
        </View>
        <SettingsGroup label="Every day">
          <GoalRow goal={goal.data} failed={goal.error !== undefined} onPress={() => setGoalOpen(true)} />
          <RowDivider />
          <CoachRow
            coach={coach.data}
            failed={coach.error !== undefined}
            onPress={coach.data === undefined ? coach.reload : () => setCoachOpen(coach.data === null ? 'setup' : 'coach')}
          />
          <RowDivider />
          <BedtimeRow
            bedtime={bedtime.data}
            failed={bedtime.error !== undefined}
            onPress={bedtime.data === undefined ? bedtime.reload : () => setBedtimeOpen(true)}
          />
        </SettingsGroup>
        <SettingsGroup label="Your diary">
          <ComingLaterRow icon="box" label="Back-up" about="Save your diary as a file" />
        </SettingsGroup>
        <SettingsGroup label="Typing a meal">
          <ComingLaterRow icon="sparkle" label="AI estimate" about="See if estimates work" />
        </SettingsGroup>
        <View style={{ flex: 1, minHeight: spacing.md }} />
        {says !== null ? <BurgerSays size={sizes.burgerTrend}>{says}</BurgerSays> : null}
      </ScrollView>
      <NavBar active="settings" />
      {goalOpen ? <GoalSheet onChanged={goal.reload} onClosed={() => setGoalOpen(false)} /> : null}
      {coachOpen === 'setup' ? (
        <CoachSetupSheet
          onChanged={() => {
            coach.reload();
            goal.reload();
          }}
          onClosed={() => setCoachOpen(null)}
        />
      ) : null}
      {coachOpen === 'coach' ? (
        <CoachSheet
          onChanged={() => {
            coach.reload();
            goal.reload();
          }}
          onClosed={() => setCoachOpen(null)}
        />
      ) : null}
      {bedtimeOpen && bedtime.data !== undefined ? (
        <BedtimeSheet current={bedtime.data} onChanged={bedtime.reload} onClosed={() => setBedtimeOpen(false)} />
      ) : null}
    </View>
  );
}

async function loadCoach(): Promise<CoachState> {
  const profile = await coachService.profile();
  if (profile === null) return null;
  return { isOn: profile.isOn, expenditure: await coachService.expenditure() };
}
