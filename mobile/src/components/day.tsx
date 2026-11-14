import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { Meal } from '@/domain/meal/Meal';
import { formatCalories, formatTime } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { PressableScale } from './buttons';
import { PortionTag } from './cards';
import { Icon } from './icon';

function NoteLine({ name, portion = 1, kcal }: { name: string; portion?: number; kcal: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.md, paddingVertical: spacing.xs }}>
      <Text style={[type.body, { flex: 1 }]}>
        <PortionTag portion={portion} />
        {name}
      </Text>
      {kcal}
    </View>
  );
}

export function MealNote({ meal, onPress, disabled }: { meal: Meal; onPress: () => void; disabled?: boolean }) {
  const time = formatTime(meal.eatenAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Meal at ${time}, ${formatCalories(meal.total().calories)} kcal`}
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
      <Text style={[type.time, { marginBottom: 1 }]}>{time}</Text>
      {meal.items.map((item) => (
        <NoteLine
          key={item.id.value}
          name={item.name}
          portion={item.portion}
          kcal={
            <Text style={type.bodyMute}>
              <Text style={type.lineKcal}>{formatCalories(item.total().calories)}</Text> kcal
            </Text>
          }
        />
      ))}
    </Pressable>
  );
}

export function AddByHand({ onPress, disabled }: { onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add a meal by hand"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: spacing.sm, bottom: spacing.sm }}
      style={({ pressed }) => ({
        alignSelf: 'flex-start',
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxs,
        paddingHorizontal: spacing.sm,
        marginHorizontal: -spacing.sm,
        borderRadius: radius.pressed,
        backgroundColor: pressed ? colors.greenSoft : 'transparent',
        opacity: disabled ? 0.45 : 1,
      })}>
      <Text style={type.noteAdd}>+ Add a meal by hand</Text>
    </Pressable>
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
        <Icon name="clock" size={19} color={colors.ink} />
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
      <Icon name="bookmark" size={19} color={open ? colors.green : colors.ink} filled={open} />
    </Pressable>
  );
}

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
}: {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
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
          placeholderTextColor={colors.mute}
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
            <Text numberOfLines={1} style={type.bodyMute}>
              Add to <Text style={type.composerDay}>{logsTo}</Text>…
            </Text>
          </View>
        ) : null}
      </View>
      <SavedMealsButton open={savedOpen} onPress={onToggleSaved} disabled={busy} />
      <PressableScale label="Count it" onPress={onSend} disabled={empty && !busy} busy={busy}>
        <View
          style={{
            width: sizes.send,
            height: sizes.send,
            borderRadius: radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.green,
          }}>
          {busy ? <ActivityIndicator size="small" color={colors.onGreen} /> : <Icon name="send" size={18} color={colors.onGreen} />}
        </View>
      </PressableScale>
    </View>
  );
}
