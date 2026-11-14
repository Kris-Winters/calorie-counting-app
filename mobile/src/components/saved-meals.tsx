import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { formatCalories, formatGrams } from '@/helpers/format';
import { colors, shadows, sizes, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { Card, MACROS, NutritionMeta } from './cards';
import { Icon } from './icon';
import { totalOf } from './saved-meal-sheet';

const COUNT_FROM = 3;

function itemLine(savedMeal: SavedMeal): string {
  const names = savedMeal.items.map((item) => item.name).join(' · ');
  return savedMeal.items.length >= COUNT_FROM ? `${savedMeal.items.length} items · ${names}` : names;
}

function spokenTotals(savedMeal: SavedMeal): string {
  const total = totalOf(savedMeal.items);
  const macros = MACROS.map((macro) => `${macro.label.toLowerCase()} ${formatGrams(total[macro.key])} g`).join(', ');
  return `${formatCalories(total.calories)} kcal, ${macros}`;
}

export function SavedMealCard({
  savedMeal,
  editing,
  onPress,
}: {
  savedMeal: SavedMeal;
  editing: boolean;
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${savedMeal.name}. ${spokenTotals(savedMeal)}`}
      accessibilityHint={editing ? 'Opens it to change' : 'Opens it to check before it is logged'}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}>
      <Card
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 12,
          paddingLeft: spacing.md,
          paddingRight: 14,
          marginBottom: spacing.sm,
          backgroundColor: pressed ? colors.soft : colors.surface,
        }}>
        <View style={{ flex: 1 }}>
          <Text style={type.itemName}>{savedMeal.name}</Text>
          <Text numberOfLines={1} ellipsizeMode="tail" style={[type.itemList, { marginTop: spacing.xxs }]}>
            {itemLine(savedMeal)}
          </Text>
          <NutritionMeta nutrition={totalOf(savedMeal.items)} />
        </View>
        {editing ? (
          <View
            style={{
              width: sizes.pencilBadge,
              height: sizes.pencilBadge,
              borderRadius: sizes.pencilBadge / 2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.greenSoft,
            }}>
            <Icon name="pencil" size={17} color={colors.green} />
          </View>
        ) : (
          <Text style={type.itemChevron}>›</Text>
        )}
      </Card>
    </Pressable>
  );
}

export function AddSavedMealCard({ onPress }: { onPress: () => void }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add a saved meal. Start one from scratch"
      accessibilityHint="Opens a new saved meal to fill in"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}>
      <Card
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 12,
          paddingLeft: spacing.md,
          paddingRight: 14,
          marginBottom: spacing.sm,
          backgroundColor: pressed ? colors.soft : colors.surface,
        }}>
        <View style={{ flex: 1 }}>
          <Text style={[type.itemName, { color: colors.greenInk }]}>Add a saved meal</Text>
          <Text style={[type.itemList, { marginTop: spacing.xxs }]}>Start one from scratch</Text>
        </View>
        <View
          style={{
            width: sizes.pencilBadge,
            height: sizes.pencilBadge,
            borderRadius: sizes.pencilBadge / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.green,
            boxShadow: shadows.go,
          }}>
          <Icon name="plus" size={17} color={colors.onGreen} />
        </View>
      </Card>
    </Pressable>
  );
}

export function NoSavedMeals() {
  return (
    <>
      <SheetIntro title="No regulars yet" text="Meals you eat often can wait here for you." />
      <Card style={{ paddingTop: 12, paddingBottom: 14, paddingLeft: spacing.md, paddingRight: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm }}>
          <Icon name="bookmark" size={16} color={colors.green} />
          <Text style={type.keepLabel}>How to keep one</Text>
        </View>
        <Text style={type.bodyMedium}>Open a meal you logged on your day.</Text>
        <Text style={[type.bodyMute, { marginTop: spacing.xxs }]}>
          At the bottom, give it a name and tap Keep. Next time it&apos;s right here.
        </Text>
      </Card>
    </>
  );
}
