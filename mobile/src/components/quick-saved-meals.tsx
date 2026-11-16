import { useEffect, useEffectEvent, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, ReduceMotion } from 'react-native-reanimated';

import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { formatCalories, formatWholeGrams } from '@/helpers/format';
import { useLoader } from '@/helpers/use-loader';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, fonts, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Burger } from './burger';
import { TextButton } from './buttons';
import { ErrorText, MacroCapsule, MACROS, spokenTotals, totalOf } from './cards';
import { Icon } from './icon';
import { LoadingState } from './screen-state';
import { useCoverTabs } from './tab-cover';

const EDGE = 12;
const TAIL_FROM_RIGHT = spacing.screen - EDGE + 7 + sizes.send + 10 + sizes.clockButton / 2 - sizes.popoverTail / 2;

export function QuickSavedMealsScrim({ onPress }: { onPress: () => void }) {
  return (
    <Animated.View
      entering={FadeIn.duration(motion.popover).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(motion.press).reduceMotion(ReduceMotion.System)}
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.dim }]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Close saved meals"
      />
    </Animated.View>
  );
}

export function QuickSavedMeals({
  bottom,
  logsTo,
  time,
  timeSet,
  busy,
  onPick,
  onOpenAll,
  onClose,
}: {
  bottom: number;
  logsTo?: string;
  time: string;
  timeSet: boolean;
  busy: boolean;
  onPick: (savedMeal: SavedMeal) => void;
  onOpenAll: () => void;
  onClose: () => void;
}) {
  const loaded = useLoader('quick-saved-meals', () => savedMealService.savedMeals());
  const savedMeals = loaded.data;
  useCoverTabs(true, { hidesPill: false });

  const back = useEffectEvent(() => {
    onClose();
    return true;
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => back());
    return () => subscription.remove();
  }, []);

  return (
    <Animated.View
      entering={FadeInDown.duration(motion.popover).easing(motion.outEasing).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(motion.press).reduceMotion(ReduceMotion.System)}
      accessibilityViewIsModal
      style={{ position: 'absolute', left: EDGE, right: EDGE, bottom }}>
      <View
        style={{
          position: 'absolute',
          right: TAIL_FROM_RIGHT,
          bottom: -sizes.popoverTail / 2 + 1,
          width: sizes.popoverTail,
          height: sizes.popoverTail,
          borderRadius: 3,
          backgroundColor: colors.surface,
          boxShadow: shadows.popoverTail,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          borderRadius: radius.popover,
          borderCurve: 'continuous',
          backgroundColor: colors.surface,
          boxShadow: shadows.popover,
        }}>
        {savedMeals !== undefined && savedMeals.length === 0 ? (
          <NoRegulars onAdd={onOpenAll} />
        ) : (
          <>
            <View style={{ paddingTop: 10, paddingHorizontal: spacing.md, paddingBottom: spacing.xs }}>
              <Text accessibilityRole="header" numberOfLines={1} style={type.sheetTitle}>
                {logsTo !== undefined ? `Add to ${logsTo}` : 'Saved meals'}
              </Text>
              <Text style={[type.note, { marginTop: 1 }]}>
                {logsTo !== undefined ? 'One tap logs it there, at ' : timeSet ? 'One tap logs it at ' : 'One tap logs it '}
                <Text style={{ fontFamily: fonts.bold, color: colors.greenInk }}>
                  {logsTo !== undefined || timeSet ? time : 'now'}
                </Text>
              </Text>
            </View>
            {savedMeals === undefined ? (
              loaded.error ? (
                <View style={{ paddingHorizontal: 10, paddingBottom: spacing.md }}>
                  <ErrorText message={`I couldn't open your saved meals. ${loaded.error}`} />
                  <TextButton label="Try again" size="sm" onPress={loaded.reload} />
                </View>
              ) : (
                <LoadingState label="Finding your regulars…" />
              )
            ) : (
              <>
                <ScrollView
                  style={{ maxHeight: sizes.quickList }}
                  contentContainerStyle={{ paddingHorizontal: 6 }}
                  keyboardShouldPersistTaps="handled">
                  {savedMeals.map((savedMeal, index) => (
                    <QuickRow
                      key={savedMeal.id.value}
                      savedMeal={savedMeal}
                      first={index === 0}
                      disabled={busy}
                      onPress={() => onPick(savedMeal)}
                    />
                  ))}
                </ScrollView>
                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: colors.line,
                    paddingVertical: spacing.xxs,
                  }}>
                  <TextButton label="All saved meals ›" size="sm" align="center" onPress={onOpenAll} disabled={busy} />
                </View>
              </>
            )}
          </>
        )}
      </View>
    </Animated.View>
  );
}

function QuickRow({
  savedMeal,
  first,
  disabled,
  onPress,
}: {
  savedMeal: SavedMeal;
  first: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  const total = totalOf(savedMeal.items);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${savedMeal.name}. ${spokenTotals(total)}`}
      accessibilityHint="Logs it at once"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{
        minHeight: sizes.touch,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 5,
        paddingLeft: 10,
        paddingRight: spacing.sm,
        borderRadius: radius.quickRow,
        borderTopWidth: first || pressed ? 0 : 1,
        borderTopColor: colors.line,
        marginTop: !first && pressed ? 1 : 0,
        backgroundColor: pressed ? colors.greenSoft : colors.surface,
        opacity: disabled && !pressed ? 0.55 : 1,
      }}>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={type.itemName}>
          {savedMeal.name}
        </Text>
        <View style={{ flexDirection: 'row', columnGap: 5, marginTop: spacing.xxs }}>
          {MACROS.map((macro) => (
            <MacroCapsule key={macro.key} macro={macro} grams={formatWholeGrams(total[macro.key])} />
          ))}
        </View>
      </View>
      <Text style={type.small}>
        <Text style={[type.value, { color: colors.ink2 }]}>{formatCalories(total.calories)}</Text> kcal
      </Text>
      <View
        style={{
          width: sizes.quickAdd,
          height: sizes.quickAdd,
          borderRadius: sizes.quickAdd / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? colors.surface : colors.greenSoft,
        }}>
        <Icon name="plus" size={13} color={colors.green} />
      </View>
    </Pressable>
  );
}

function NoRegulars({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={{ paddingTop: 14, paddingLeft: 10, paddingRight: spacing.md, paddingBottom: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Burger size={sizes.burgerDaySays} />
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={type.sheetTitle}>
            No regulars yet
          </Text>
          <Text style={[type.note, { marginTop: 3 }]}>Keep a meal you eat often, and it waits here for one tap.</Text>
        </View>
      </View>
      <TextButton label="Add a saved meal ›" size="sm" onPress={onAdd} />
    </View>
  );
}
