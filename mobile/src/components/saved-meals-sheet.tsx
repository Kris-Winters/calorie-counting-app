import { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import type { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import { formatCalories, formatGrams } from '@/helpers/format';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, motion, sizes, spacing, type } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

import { SheetIntro } from './burger';
import { CloseButton, PillButton } from './buttons';
import { Card, MACROS, NutritionMeta } from './cards';
import { Icon } from './icon';
import { SavedMealSheet, totalOf } from './saved-meal-sheet';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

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

export function SavedMealsSheet({
  onPick,
  onClosed,
}: {
  onPick: (savedMeal: SavedMeal) => void;
  onClosed: () => void;
}) {
  const loaded = useLoader('saved-meals', () => savedMealService.savedMeals());
  const savedMeals = loaded.data;
  const [editMode, setEditMode] = useState(false);
  const [closing, setClosing] = useState(false);
  const [opened, setOpened] = useState<SavedMealId | null>(null);
  const picked = useRef<SavedMeal | null>(null);

  const hasMeals = savedMeals !== undefined && savedMeals.length > 0;
  const editing = editMode && hasMeals;

  const close = () => {
    picked.current = null;
    setClosing(true);
  };

  const pick = (savedMeal: SavedMeal) => {
    if (closing) return;
    picked.current = savedMeal;
    setClosing(true);
  };

  const closed = () => {
    onClosed();
    if (picked.current) onPick(picked.current);
  };

  return (
    <>
      <Sheet
        closing={closing}
        onRequestClose={close}
        onClosed={closed}
        header={
          <SheetHeader
            left={
              <Text accessibilityRole="header" style={[type.sheetTitle, { marginLeft: 6 }]}>
                Saved meals
              </Text>
            }
            right={
              editing ? (
                <PillButton label="Done" variant="go" onPress={() => setEditMode(false)} />
              ) : (
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  {hasMeals ? <PillButton label="Edit" onPress={() => setEditMode(true)} /> : null}
                  <CloseButton onPress={close} />
                </View>
              )
            }
          />
        }>
        {savedMeals === undefined ? (
          loaded.error ? (
            <ErrorState title="I couldn't open your saved meals." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Finding your regulars…" />
          )
        ) : savedMeals.length === 0 ? (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <EmptyState />
          </Animated.View>
        ) : (
          <>
            <SheetIntro
              title={editing ? 'Which one needs a change?' : 'Your regulars'}
              text={editing ? 'Tap it to open it.' : "Tap one. You check it before it's saved."}
            />
            {savedMeals.map((savedMeal) => (
              <Animated.View
                key={savedMeal.id.value}
                exiting={FadeOut.duration(motion.fade).reduceMotion(ReduceMotion.System)}
                layout={LinearTransition.duration(motion.rowCollapse).reduceMotion(ReduceMotion.System)}>
                <SavedMealCard
                  savedMeal={savedMeal}
                  editing={editing}
                  onPress={() => (editing ? setOpened(savedMeal.id) : pick(savedMeal))}
                />
              </Animated.View>
            ))}
          </>
        )}
      </Sheet>
      {opened !== null ? (
        <SavedMealSheet
          savedMealId={opened}
          onClosed={() => {
            setOpened(null);
            loaded.reload();
          }}
        />
      ) : null}
    </>
  );
}

function SavedMealCard({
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

function EmptyState() {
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
