import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BurgerSays } from '@/components/burger';
import { GoalSheet } from '@/components/goal-sheet';
import { BackButton } from '@/components/nav-bar';
import { Scribbles } from '@/components/scribbles';
import { ComingLaterRow, GoalRow, SettingsGroup } from '@/components/settings';
import { startOfDay, toDayKey } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { goalService } from '@/setup/goal-service';
import { colors, gradients, sizes, spacing, type } from '@/theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const today = startOfDay(new Date());
  const [goalOpen, setGoalOpen] = useState(false);
  const goal = useLoader(`settings goal ${toDayKey(today)}`, () => goalService.goalOfDay(today));

  let says: string | null = null;
  if (goal.data === null) says = 'No goal yet. Want one? Tap the first row.';
  else if (goal.data !== undefined) says = 'All set!';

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
          Settings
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
        <SettingsGroup label="Every day">
          <GoalRow goal={goal.data} failed={goal.error !== undefined} onPress={() => setGoalOpen(true)} />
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
      {goalOpen ? <GoalSheet onChanged={goal.reload} onClosed={() => setGoalOpen(false)} /> : null}
    </View>
  );
}
