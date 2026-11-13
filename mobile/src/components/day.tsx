import { Fragment, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { Meal } from '@/domain/Meal';
import type { Nutrition } from '@/domain/Nutrition';
import { formatCalories, formatDay, formatGrams, formatTime } from '@/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { PressableScale } from './buttons';
import { Dot } from './cards';
import { Flame, Icon } from './icon';

export function DayPill({
  day,
  onPrevious,
  onNext,
  canGoNext,
}: {
  day: Date;
  onPrevious: () => void;
  onNext: () => void;
  canGoNext: boolean;
}) {
  return (
    <View style={{ height: 58, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          height: sizes.pill,
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: radius.full,
          backgroundColor: colors.surface,
          boxShadow: shadows.card,
        }}>
        <Chevron glyph="‹" label="Previous day" onPress={onPrevious} />
        <Text accessibilityRole="header" style={[type.label, { minWidth: 48, textAlign: 'center' }]}>
          {formatDay(day)}
        </Text>
        <Chevron glyph="›" label="Next day" onPress={onNext} disabled={!canGoNext} />
      </View>
    </View>
  );
}

function Chevron({
  glyph,
  label,
  onPress,
  disabled,
}: {
  glyph: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 5, bottom: 5 }}
      style={({ pressed }) => ({
        width: 40,
        height: sizes.pill,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.5 : 1,
      })}>
      <Text style={type.chevron}>{glyph}</Text>
    </Pressable>
  );
}

function NoteLine({ name, kcal }: { name: string; kcal: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.md, paddingVertical: spacing.xs }}>
      <Text style={[type.body, { flex: 1 }]}>{name}</Text>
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
          kcal={
            <Text style={type.bodyMute}>
              <Text style={type.lineKcal}>{formatCalories(item.nutrition.calories)}</Text> kcal
            </Text>
          }
        />
      ))}
    </Pressable>
  );
}

export function PendingNote({ text }: { text: string }) {
  const reduced = useReducedMotion();
  return (
    <View style={{ paddingTop: 9, paddingBottom: 7 }} accessibilityLiveRegion="polite">
      <Text style={[type.time, { marginBottom: 1 }]}>Now</Text>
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

export function TotalsPill({ total }: { total: Nutrition | undefined }) {
  const value = (pick: (nutrition: Nutrition) => string) => (total ? pick(total) : '–');
  const macros = [
    { letter: 'C', color: colors.carbs, label: 'carbs', amount: value((n) => formatGrams(n.carbs)) },
    { letter: 'P', color: colors.protein, label: 'protein', amount: value((n) => formatGrams(n.protein)) },
    { letter: 'F', color: colors.fat, label: 'fat', amount: value((n) => formatGrams(n.fat)) },
  ];
  const kcal = value((n) => formatCalories(n.calories));
  return (
    <View
      accessible
      accessibilityLabel={`Day total: ${kcal} kcal, ${macros.map((m) => `${m.amount} grams ${m.label}`).join(', ')}`}
      style={{
        alignSelf: 'center',
        height: sizes.totals,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        paddingHorizontal: 18,
        borderRadius: radius.full,
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      <Flame size={18} />
      <Text style={type.totals}>
        {kcal}
        <Text style={type.totalsUnit}> kcal</Text>
      </Text>
      {macros.map((macro) => (
        <Fragment key={macro.letter}>
          <Dot color={colors.divider} size={4} />
          <Text style={type.totals}>
            <Text style={[type.totalsLetter, { color: macro.color }]}>{macro.letter} </Text>
            {macro.amount}
          </Text>
        </Fragment>
      ))}
    </View>
  );
}

export function Composer({
  value,
  onChangeText,
  onSend,
  busy,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  busy: boolean;
}) {
  const empty = value.trim() === '';
  return (
    <View
      style={{
        marginTop: 12,
        marginBottom: 6,
        minHeight: sizes.composer,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        paddingVertical: 7,
        paddingRight: 7,
        paddingLeft: 18,
        borderRadius: radius.composer,
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={busy ? 'Chewing on it…' : 'Tell me what you ate…'}
        placeholderTextColor={colors.mute}
        multiline
        submitBehavior="submit"
        returnKeyType="send"
        onSubmitEditing={onSend}
        editable={!busy}
        autoCapitalize="sentences"
        accessibilityLabel="What did you eat?"
        cursorColor={colors.green}
        selectionColor={colors.greenSoft}
        selectionHandleColor={colors.green}
        style={[type.body, { flex: 1, maxHeight: 120, paddingVertical: 9, paddingHorizontal: 0 }]}
      />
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
