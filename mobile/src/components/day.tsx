import { Fragment, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { Meal } from '@/domain/meal/Meal';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatCalories, formatTime, formatWholeGrams } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { PillButton, PressableScale } from './buttons';
import { DottedLeader, MACROS, PortionTag, spokenTotals } from './cards';
import { Icon } from './icon';

function MacroLine({ totals, strong }: { totals: Pick<Nutrition, 'protein' | 'carbs' | 'fat'>; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      {MACROS.map((macro, index) => (
        <Fragment key={macro.key}>
          {index > 0 ? <Text style={[type.macroLineMute, { color: colors.faint, marginHorizontal: 5 }]}>·</Text> : null}
          <Text style={[type.macroLineLetter, { color: macro.ink, marginRight: 2 }]}>{macro.letter}</Text>
          <Text style={strong ? type.macroLine : type.macroLineMute}>{formatWholeGrams(totals[macro.key])}</Text>
        </Fragment>
      ))}
    </View>
  );
}

function NoteLine({
  name,
  portion = 1,
  kcal,
  macros,
}: {
  name: string;
  portion?: number;
  kcal: ReactNode;
  macros?: ReactNode;
}) {
  return (
    <View style={{ paddingTop: spacing.xs, paddingBottom: macros ? spacing.xxs : spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text style={[type.body, { flexShrink: 1 }]}>
          <PortionTag portion={portion} />
          {name}
        </Text>
        <DottedLeader lineHeight={type.body.lineHeight} />
        {kcal}
      </View>
      {macros}
    </View>
  );
}

export function MealNote({ meal, onPress, disabled }: { meal: Meal; onPress: () => void; disabled?: boolean }) {
  const time = formatTime(meal.eatenAt);
  const total = meal.total();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Meal at ${time}, ${spokenTotals(total)}`}
      accessibilityHint="Opens the meal"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        paddingTop: 9,
        paddingBottom: 7,
        paddingHorizontal: spacing.sm,
        marginHorizontal: -spacing.sm,
        borderRadius: radius.pressed,
        backgroundColor: pressed ? colors.greenSoft : 'transparent',
      })}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 1 }}>
        <Text style={[type.time, { flex: 1 }]}>{time}</Text>
        <MacroLine totals={total} strong />
        <Text style={[type.mealKcal, { marginLeft: 10 }]}>
          {formatCalories(total.calories)}
          <Text style={type.totalsUnit}> kcal</Text>
        </Text>
      </View>
      {meal.items.map((item) => {
        const itemTotal = item.total();
        return (
          <NoteLine
            key={item.id.value}
            name={item.name}
            portion={item.portion}
            kcal={
              <Text style={type.bodyMute}>
                <Text style={type.lineKcal}>{formatCalories(itemTotal.calories)}</Text> kcal
              </Text>
            }
            macros={<MacroLine totals={itemTotal} />}
          />
        );
      })}
    </Pressable>
  );
}

export function AddByHand({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingTop: spacing.md, paddingBottom: spacing.xs }}>
      <PillButton label="Add a meal by hand" icon="plus" onPress={onPress} disabled={disabled} />
    </View>
  );
}

export function PendingNote({ text, time }: { text: string; time?: string }) {
  const reduced = useReducedMotion();
  return (
    <View style={{ paddingTop: 9, paddingBottom: 7 }} accessibilityLiveRegion="polite">
      <Text style={[type.time, { marginBottom: 1 }]}>{time ?? 'Now'}</Text>
      <NoteLine
        name={text.trim()}
        kcal={
          <Animated.Text
            style={[
              type.lineKcal,
              reduced
                ? null
                : {
                    animationName: { from: { opacity: 0.35 }, to: { opacity: 1 } },
                    animationDuration: motion.thinking,
                    animationIterationCount: 'infinite',
                    animationDirection: 'alternate',
                    animationTimingFunction: 'ease-in-out',
                  },
            ]}>
            Chewing…
          </Animated.Text>
        }
      />
    </View>
  );
}

function ClockButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  return (
    <PressableScale label="Pick a time for the next meal" onPress={onPress} disabled={disabled}>
      <View
        style={{
          width: sizes.clockButton,
          height: sizes.clockButton,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.soft,
        }}>
        <Icon name="clock" size={19} color={colors.ink2} />
      </View>
    </PressableScale>
  );
}

function TimeChip({
  time,
  onPress,
  onClear,
  disabled,
}: {
  time: Date;
  onPress: () => void;
  onClear: () => void;
  disabled: boolean;
}) {
  const label = formatTime(time);
  return (
    <View
      style={{
        height: sizes.clockButton,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.full,
        backgroundColor: colors.greenSoft,
        opacity: disabled ? 0.45 : 1,
      }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Next meal at ${label}`}
        accessibilityHint="Changes the time"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({
          height: sizes.clockButton,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingLeft: 10,
          paddingRight: spacing.xs,
          opacity: pressed ? 0.55 : 1,
        })}>
        <Icon name="clock" size={17} color={colors.greenInk} />
        <Text style={type.timeChip}>{label}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to now"
        accessibilityHint="The next meal is logged at the time you log it"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onClear}
        hitSlop={{ top: 5, bottom: 5, right: 4 }}
        style={({ pressed }) => ({
          width: 28,
          height: sizes.clockButton,
          alignItems: 'center',
          justifyContent: 'center',
          paddingRight: spacing.xs,
          opacity: pressed ? 0.55 : 1,
        })}>
        <Text style={type.timeChipClear}>×</Text>
      </Pressable>
    </View>
  );
}

function SavedMealsButton({ open, onPress, disabled }: { open: boolean; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Saved meals"
      accessibilityHint="Shows your saved meals to log one"
      accessibilityState={{ disabled, expanded: open }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6, left: 5, right: 5 }}
      style={({ pressed }) => ({
        width: sizes.clockButton,
        height: sizes.clockButton,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: open ? colors.greenSoft : colors.soft,
        opacity: disabled ? 0.45 : pressed ? 0.6 : 1,
      })}>
      <Icon name="bookmark" size={19} color={open ? colors.green : colors.ink2} filled={open} />
    </Pressable>
  );
}

function PhotoButton({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Photo of your meal"
      accessibilityHint="Opens the camera to count a meal from a photo"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6, left: 5, right: 5 }}
      style={({ pressed }) => ({
        width: sizes.clockButton,
        height: sizes.clockButton,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.soft,
        opacity: disabled ? 0.45 : pressed ? 0.6 : 1,
      })}>
      <Icon name="camera" size={20} color={colors.ink2} />
    </Pressable>
  );
}

const sendStyle = {
  width: sizes.send,
  height: sizes.send,
  borderRadius: radius.full,
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: colors.green,
  boxShadow: shadows.go,
} as const;

export function Composer({
  value,
  onChangeText,
  onSend,
  busy,
  time,
  onPickTime,
  onClearTime,
  logsTo,
  savedOpen,
  onToggleSaved,
  onScan,
  onPhoto,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onScan: () => void;
  onPhoto: () => void;
  busy: boolean;
  time: Date | null;
  onPickTime: () => void;
  onClearTime: () => void;
  logsTo?: string;
  savedOpen: boolean;
  onToggleSaved: () => void;
}) {
  const empty = value.trim() === '';
  const namesDay = logsTo !== undefined && !busy;
  return (
    <View
      style={{
        marginTop: 10,
        minHeight: sizes.composer,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        padding: 7,
        borderRadius: radius.composer,
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      {time ? (
        <TimeChip time={time} onPress={onPickTime} onClear={onClearTime} disabled={busy} />
      ) : (
        <ClockButton onPress={onPickTime} disabled={busy} />
      )}
      <View style={{ flex: 1 }}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={busy ? 'Chewing on it…' : namesDay ? undefined : 'Tell me what you ate…'}
          placeholderTextColor={colors.placeholder}
          multiline
          submitBehavior="submit"
          returnKeyType="send"
          onSubmitEditing={onSend}
          editable={!busy}
          autoCapitalize="sentences"
          accessibilityLabel="What did you eat?"
          accessibilityHint={logsTo !== undefined ? `Adds it to ${logsTo}` : undefined}
          cursorColor={colors.green}
          selectionColor={colors.greenSoft}
          selectionHandleColor={colors.green}
          style={[
            value === '' ? type.body : type.bodyMedium,
            { maxHeight: 120, paddingVertical: 9, paddingHorizontal: 0 },
          ]}
        />
        {namesDay && value === '' ? (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingVertical: 9 }}>
            <Text numberOfLines={1} style={[type.body, { color: colors.placeholder }]}>
              Add to <Text style={type.composerDay}>{logsTo}</Text>…
            </Text>
          </View>
        ) : null}
      </View>
      <SavedMealsButton open={savedOpen} onPress={onToggleSaved} disabled={busy} />
      <PhotoButton onPress={onPhoto} disabled={busy} />
      {empty && !busy ? (
        <PressableScale key="scan" label="Scan a barcode" onPress={onScan}>
          <View style={sendStyle}>
            <Icon name="scan" size={19} color={colors.onGreen} />
          </View>
        </PressableScale>
      ) : (
        <PressableScale key="send" label="Count it" onPress={onSend} busy={busy}>
          <View style={sendStyle}>
            {busy ? <ActivityIndicator size="small" color={colors.onGreen} /> : <Icon name="send" size={18} color={colors.onGreen} />}
          </View>
        </PressableScale>
      )}
    </View>
  );
}
