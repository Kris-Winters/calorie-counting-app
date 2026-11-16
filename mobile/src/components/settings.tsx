import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatBedtime } from '@/helpers/caffeine';
import { formatCalories, formatWholeGrams } from '@/helpers/format';
import { colors, fonts, radius, sizes, type } from '@/theme';

import { Card, MACROS } from './cards';
import { Icon, type IconName } from './icon';

const ROW = { gap: 12, vertical: 8, left: 12, right: 14 } as const;
const COMING_LATER_OPACITY = 0.5;

export function SettingsGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <Text accessibilityRole="header" style={[type.settingsGroup, { marginTop: 14, marginBottom: 7, marginLeft: 6 }]}>
        {label}
      </Text>
      <Card>{children}</Card>
    </>
  );
}

function IconTile({ name, green = false }: { name: IconName; green?: boolean }) {
  return (
    <View
      style={{
        width: sizes.settingsIconTile,
        height: sizes.settingsIconTile,
        borderRadius: radius.settingsIconTile,
        borderCurve: 'continuous',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: green ? colors.greenSoft : colors.settingsIconTile,
      }}>
      <Icon name={name} size={18} color={green ? colors.green : colors.settingsIcon} />
    </View>
  );
}

function RowText({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={type.settingsLabel}>
        {label}
      </Text>
      <Text numberOfLines={1} style={[type.settingsSub, { marginTop: 2 }]}>
        {children}
      </Text>
    </View>
  );
}

function rowStyle(pressed: boolean) {
  return {
    minHeight: sizes.settingsRow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ROW.gap,
    paddingVertical: ROW.vertical,
    paddingLeft: ROW.left,
    paddingRight: ROW.right,
    borderRadius: radius.card,
    borderCurve: 'continuous',
    backgroundColor: pressed ? colors.soft : 'transparent',
  } as const;
}

function spokenGoal(goal: Nutrition): string {
  const macros = MACROS.map((macro) => `${macro.label.toLowerCase()} ${formatWholeGrams(goal[macro.key])} grams`).join(', ');
  return `Daily goal, ${formatCalories(goal.calories)} kcal, ${macros}`;
}

export function GoalRow({
  goal,
  failed,
  onPress,
}: {
  goal: Nutrition | null | undefined;
  failed: boolean;
  onPress: () => void;
}) {
  let sub: ReactNode;
  if (goal === undefined) sub = failed ? "I couldn't find your goal" : 'Finding your goal…';
  else if (goal === null) sub = 'None set';
  else {
    sub = MACROS.map((macro, index) => (
      <Text key={macro.key}>
        {index > 0 ? ' · ' : ''}
        <Text style={[type.settingsSubLetter, { color: macro.ink }]}>{macro.letter}</Text> {formatWholeGrams(goal[macro.key])}
        {index === MACROS.length - 1 ? ' g' : ''}
      </Text>
    ));
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={goal ? spokenGoal(goal) : goal === null ? 'Daily goal, none set' : 'Daily goal'}
      accessibilityHint={goal === null ? 'Sets a daily goal' : 'Changes the daily goal'}
      onPress={onPress}
      style={({ pressed }) => rowStyle(pressed)}>
      <IconTile name="target" green />
      <RowText label="Daily goal">{sub}</RowText>
      {goal ? (
        <Text style={[type.value, { fontFamily: fonts.bold }]}>
          {formatCalories(goal.calories)}
          <Text style={type.settingsUnit}> kcal</Text>
        </Text>
      ) : null}
      {goal === null ? (
        <SetChip label="Set a goal" />
      ) : (
        <Text style={[type.settingsChevron, { marginLeft: -4 }]}>›</Text>
      )}
    </Pressable>
  );
}

function SetChip({ label }: { label: string }) {
  return (
    <View
      style={{
        height: sizes.goalChip,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingLeft: 12,
        paddingRight: 9,
        borderRadius: radius.full,
        backgroundColor: colors.greenSoft,
      }}>
      <Text style={type.goalChipStrong}>{label}</Text>
      <Text style={type.goalChipChevron}>›</Text>
    </View>
  );
}

export function RowDivider() {
  return (
    <View
      style={{
        height: 1,
        marginLeft: ROW.left + sizes.settingsIconTile + ROW.gap,
        marginRight: ROW.right,
        backgroundColor: colors.line,
      }}
    />
  );
}

export function BedtimeRow({
  bedtime,
  failed,
  onPress,
}: {
  bedtime: number | null | undefined;
  failed: boolean;
  onPress: () => void;
}) {
  let sub = 'A line on your caffeine curve';
  if (bedtime === undefined) sub = failed ? "I couldn't find your bedtime" : 'Finding your bedtime…';
  else if (bedtime === null) sub = 'None set';
  const time = typeof bedtime === 'number' ? formatBedtime(bedtime) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={time !== null ? `Bedtime, ${time}` : bedtime === null ? 'Bedtime, none set' : 'Bedtime'}
      accessibilityHint={
        bedtime === undefined ? (failed ? 'Tries to find your bedtime again' : undefined) : bedtime === null ? 'Sets a bedtime' : 'Changes the bedtime'
      }
      accessibilityState={{ disabled: bedtime === undefined && !failed }}
      disabled={bedtime === undefined && !failed}
      onPress={onPress}
      style={({ pressed }) => rowStyle(pressed)}>
      <IconTile name="moon" green />
      <RowText label="Bedtime">{sub}</RowText>
      {time !== null ? <Text style={[type.value, { fontFamily: fonts.bold }]}>{time}</Text> : null}
      {bedtime === null ? (
        <SetChip label="Set a time" />
      ) : (
        <Text style={[type.settingsChevron, { marginLeft: -4 }]}>›</Text>
      )}
    </Pressable>
  );
}

export function ComingLaterRow({ icon, label, about }: { icon: IconName; label: string; about: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}, coming later. ${about}`}
      accessibilityState={{ disabled: true }}
      style={rowStyle(false)}>
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: 'row',
          alignItems: 'center',
          gap: ROW.gap,
          opacity: COMING_LATER_OPACITY,
        }}>
        <IconTile name={icon} />
        <RowText label={label}>{about}</RowText>
      </View>
      <View
        style={{
          height: sizes.comingLater,
          justifyContent: 'center',
          paddingHorizontal: 11,
          borderRadius: radius.full,
          backgroundColor: colors.goalPillTrack,
        }}>
        <Text style={type.comingLater}>Coming later</Text>
      </View>
    </View>
  );
}

export type CoachState = { isOn: boolean; expenditure: number } | null;

export function CoachRow({
  coach,
  failed,
  onPress,
}: {
  coach: CoachState | undefined;
  failed: boolean;
  onPress: () => void;
}) {
  let sub = 'You burn about this a day';
  if (coach === undefined) sub = failed ? "I couldn't find your coach" : 'Finding your coach…';
  else if (coach === null) sub = 'Not set up';
  else if (!coach.isOn) sub = 'Off, no week check';
  const kcal = coach ? formatCalories(coach.expenditure) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        coach ? `Coach, ${coach.isOn ? 'you burn about' : 'off, about'} ${kcal} kcal a day` : coach === null ? 'Coach, not set up' : 'Coach'
      }
      accessibilityHint={
        coach === undefined ? (failed ? 'Tries to find your coach again' : undefined) : coach === null ? 'Sets up the coach' : 'Opens the coach'
      }
      accessibilityState={{ disabled: coach === undefined && !failed }}
      disabled={coach === undefined && !failed}
      onPress={onPress}
      style={({ pressed }) => rowStyle(pressed)}>
      <IconTile name="coach" green={coach !== undefined && (coach === null || coach.isOn)} />
      <RowText label="Coach">{sub}</RowText>
      {kcal !== null ? (
        <Text style={[type.value, { fontFamily: fonts.bold }, coach?.isOn ? null : { color: colors.mute }]}>
          {kcal}
          <Text style={type.settingsUnit}> kcal</Text>
        </Text>
      ) : null}
      {coach === null ? <SetChip label="Set up" /> : <Text style={[type.settingsChevron, { marginLeft: -4 }]}>›</Text>}
    </Pressable>
  );
}
