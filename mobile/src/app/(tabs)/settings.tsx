import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BedtimeSheet } from '@/components/bedtime-sheet';
import { BurgerSays } from '@/components/burger';
import { GoalSheet } from '@/components/goal-sheet';
import { NavBar, useNavBarHeight } from '@/components/nav-bar';
import { Scribbles } from '@/components/scribbles';
import { BedtimeRow, ComingLaterRow, GoalRow, RowDivider, SettingsGroup } from '@/components/settings';
import { startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { goalService } from '@/setup/goal-service';
import { sleepService } from '@/setup/sleep-service';
import { colors, gradients, sizes, spacing, type } from '@/theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navBarHeight = useNavBarHeight();
  const today = startOfDay(new Date());
  const [goalOpen, setGoalOpen] = useState(false);
  const [bedtimeOpen, setBedtimeOpen] = useState(false);
  const bedtime = useLoader('settings bedtime', () => sleepService.bedtime());
  const goal = useLoader(`settings goal ${toDayKey(today)}`, () => goalService.goalOfDay(today));

  let says: string | null = null;
  if (goal.data === null) says = 'No goal yet. Want one? Tap the first row.';
  else if (goal.data !== undefined) says = 'All set!';

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, backgroundImage: gradients.page }}>
      <Scribbles />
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
      {bedtimeOpen && bedtime.data !== undefined ? (
        <BedtimeSheet current={bedtime.data} onChanged={bedtime.reload} onClosed={() => setBedtimeOpen(false)} />
      ) : null}
    </View>
  );
}
