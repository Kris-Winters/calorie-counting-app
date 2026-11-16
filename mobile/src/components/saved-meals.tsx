import { Fragment, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import { colors, fonts, shadows, sizes, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { Card, NutritionMeta, PortionTag, spokenTotals, totalOf } from './cards';
import { Icon } from './icon';
import { Lunchbox } from './lunchbox';
import { SwipeToRemove, useSwipeRow } from './swipe-to-remove';

const COUNT_FROM = 3;

function ItemLine({ savedMeal }: { savedMeal: SavedMeal }) {
  const { items } = savedMeal;
  return (
    <Text numberOfLines={1} ellipsizeMode="tail" style={[type.itemList, { fontFamily: fonts.medium, marginTop: spacing.xxs }]}>
      {items.length >= COUNT_FROM ? `${items.length} items · ` : null}
      {items.map((item, index) => (
        <Fragment key={index}>
          {index > 0 ? ' · ' : null}
          <PortionTag portion={item.portion} />
          {item.name}
        </Fragment>
      ))}
    </Text>
  );
}

export function SavedMealCard({
  savedMeal,
  onPress,
  onChange,
  onRemove,
  disabled,
}: {
  savedMeal: SavedMeal;
  onPress: () => void;
  onChange: () => void;
  onRemove: () => Promise<boolean>;
  disabled?: boolean;
}) {
  return (
    <SwipeToRemove disabled={disabled} onRemove={onRemove} onOpen={onChange} style={{ paddingBottom: spacing.sm }}>
      <SavedMealRow savedMeal={savedMeal} onPress={onPress} onChange={onChange} disabled={disabled} />
    </SwipeToRemove>
  );
}

function SavedMealRow({
  savedMeal,
  onPress,
  onChange,
  disabled,
}: {
  savedMeal: SavedMeal;
  onPress: () => void;
  onChange: () => void;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  const { remove } = useSwipeRow();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${savedMeal.name}. ${spokenTotals(totalOf(savedMeal.items))}`}
      accessibilityHint="Logs it at once"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityActions={
        remove
          ? [
              { name: 'change', label: `Change ${savedMeal.name}` },
              { name: 'remove', label: `Remove ${savedMeal.name}` },
            ]
          : undefined
      }
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'change') onChange();
        if (event.nativeEvent.actionName === 'remove') remove?.();
      }}
      disabled={disabled}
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
          backgroundColor: pressed ? colors.soft : colors.surface,
        }}>
        <View style={{ flex: 1 }}>
          <Text style={type.itemName}>{savedMeal.name}</Text>
          <ItemLine savedMeal={savedMeal} />
          <NutritionMeta nutrition={totalOf(savedMeal.items)} />
        </View>
        <Text style={type.itemChevron}>›</Text>
      </Card>
    </Pressable>
  );
}

function AddSavedMealCard({ onPress }: { onPress: () => void }) {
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
          <Text style={[type.itemName, { fontFamily: fonts.bold, color: colors.greenInk }]}>Add a saved meal</Text>
          <Text style={[type.itemList, { fontFamily: fonts.medium, marginTop: spacing.xxs }]}>Start one from scratch</Text>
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

export function NoSavedMeals({ onAdd }: { onAdd: () => void }) {
  return (
    <>
      <SheetIntro title="No regulars yet" text="Meals you eat often can wait here for you." />
      <AddSavedMealCard onPress={onAdd} />
      <Card style={{ paddingTop: 12, paddingBottom: 14, paddingLeft: spacing.md, paddingRight: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm }}>
          <Icon name="bookmark" size={16} color={colors.green} />
          <Text style={[type.keepLabel, { fontFamily: fonts.bold }]}>Or keep one you ate</Text>
        </View>
        <Text style={type.bodyMedium}>Open a meal you logged on your day.</Text>
        <Text style={[type.bodyMute, { fontFamily: fonts.medium, marginTop: spacing.xxs }]}>
          At the bottom, give it a name and tap Keep. Next time it&apos;s right here.
        </Text>
      </Card>
      <View style={{ alignItems: 'center', marginTop: spacing.lg }}>
        <Lunchbox width={sizes.lunchbox.width} height={sizes.lunchbox.height} />
      </View>
    </>
  );
}
