import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import type { Meal } from '@/domain/meal/Meal';
import type { MealId } from '@/domain/meal/MealId';
import type { MealItemId } from '@/domain/meal/MealItemId';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { errorMessage } from '@/helpers/error-message';
import { formatDay, formatTime } from '@/helpers/format';
import { mealService } from '@/setup/meal-service';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

import { Bowl } from './bowl';
import { CloseButton, PillButton, TextButton } from './buttons';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel } from './cards';
import { EatenAtRow } from './eaten-at-row';
import { Icon } from './icon';
import { ItemSheet } from './item-sheet';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

type Editing = { itemId: MealItemId; name: string; nutrition: Nutrition; portion: number } | 'new' | null;

export function MealSheet({
  mealId,
  onChanged,
  onClosed,
}: {
  mealId: MealId;
  onChanged: () => void;
  onClosed: () => void;
}) {
  const loaded = useLoader(mealId.value, () => mealService.findMeal(mealId));
  const meal = loaded.data;
  const [busy, setBusy] = useState<'time' | 'remove' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);

  const afterChange = () => {
    loaded.reload();
    onChanged();
  };

  const changeEatenAt = async (current: Meal, eatenAt: Date) => {
    if (busy) return;
    setBusy('time');
    setError(null);
    try {
      await mealService.changeEatenAt(current.id, eatenAt);
      afterChange();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  };

  const deleteMeal = async (current: Meal) => {
    if (busy) return;
    setBusy('delete');
    setError(null);
    try {
      await mealService.deleteMeal(current.id);
      onChanged();
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
      setConfirming(false);
    } finally {
      setBusy(null);
    }
  };

  const saveItem = (current: Meal) => async (name: string, nutrition: Nutrition, portion: number) => {
    if (editing === 'new') {
      await mealService.addItem(current.id, name, nutrition, portion);
    } else if (editing !== null) {
      await mealService.changeItem(current.id, editing.itemId, name, nutrition, portion);
    }
    afterChange();
  };

  const removeItem = async (current: Meal, itemId: MealItemId) => {
    if (current.items.length === 1) {
      await mealService.deleteMeal(current.id);
      onChanged();
      setClosing(true);
      return;
    }
    await mealService.removeItem(current.id, itemId);
    afterChange();
  };

  const swipeAway = async (current: Meal, itemId: MealItemId) => {
    if (busy || loaded.loading) return false;
    setBusy(current.items.length === 1 ? 'delete' : 'remove');
    setError(null);
    try {
      await removeItem(current, itemId);
      return true;
    } catch (failure) {
      setError(errorMessage(failure));
      return false;
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Sheet
        closing={closing}
        locked={busy !== null}
        onRequestClose={() => setClosing(true)}
        onClosed={onClosed}
        header={
          <SheetHeader
            left={
              <Text accessibilityRole="header" style={[type.sheetTitle, { marginLeft: 6 }]}>
                Meal
              </Text>
            }
            right={<CloseButton onPress={() => setClosing(true)} disabled={busy !== null} />}
          />
        }>
        {meal === undefined ? (
          loaded.error ? (
            <ErrorState title="I couldn't open this meal." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Finding that meal…" />
          )
        ) : meal === null ? (
          <View style={{ paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.xs }}>
            <Text style={type.label}>This meal is gone.</Text>
            <Text style={[type.bodyMute, { textAlign: 'center' }]}>It was deleted, so there is nothing left to change.</Text>
          </View>
        ) : (
          <>
            <View>
              <Text
                accessibilityRole="header"
                style={[type.heading, { marginTop: 6, marginHorizontal: spacing.xs, marginBottom: 12 }]}>
                {formatDay(meal.eatenAt)}, {formatTime(meal.eatenAt)}
              </Text>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  right: spacing.sm,
                  top: 6 + (type.heading.lineHeight - sizes.bowlSheet.height) / 2,
                }}>
                <Bowl width={sizes.bowlSheet.width} height={sizes.bowlSheet.height} />
              </View>
            </View>
            <NutritionCard totals={meal.total()} />
            {loaded.error ? <ErrorText message={loaded.error} /> : null}
            <SectionLabel>Items · swipe right to remove, tap to change</SectionLabel>
            {meal.items.map((item) => (
              <ItemCard
                key={item.id.value}
                name={item.name}
                portion={item.portion}
                total={item.total()}
                onPress={() =>
                  setEditing({ itemId: item.id, name: item.name, nutrition: item.nutrition, portion: item.portion })
                }
                onRemove={() => swipeAway(meal, item.id)}
                removeLabel={meal.items.length === 1 ? `Remove ${item.name} and delete the meal` : undefined}
                disabled={busy !== null}
              />
            ))}
            <TextButton label="+ Add an item" onPress={() => setEditing('new')} disabled={busy !== null} />
            <EatenAtRow
              value={meal.eatenAt}
              onChange={(eatenAt) => changeEatenAt(meal, eatenAt)}
              disabled={busy !== null}
            />
            <KeepCard key={meal.id.value} mealId={meal.id} disabled={busy !== null} />
            {error ? <ErrorText message={error} /> : null}
            <View style={{ flex: 1, minHeight: spacing.lg }} />
            {confirming ? (
              <Card style={{ padding: spacing.md, gap: spacing.xs }}>
                <Text style={type.label}>Delete this meal?</Text>
                <Text style={type.bodyMute}>
                  {meal.items.length === 1 ? 'Its item goes' : `All ${meal.items.length} items go`} with it. This
                  can&apos;t be undone.
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm }}>
                  <TextButton label="Keep it" onPress={() => setConfirming(false)} disabled={busy !== null} />
                  <TextButton
                    label="Delete"
                    tone="danger"
                    onPress={() => deleteMeal(meal)}
                    busy={busy === 'delete'}
                  />
                </View>
              </Card>
            ) : (
              <TextButton
                label="Delete meal"
                tone="danger"
                align="center"
                onPress={() => setConfirming(true)}
                disabled={busy !== null}
              />
            )}
          </>
        )}
      </Sheet>
      {meal && editing !== null ? (
        <ItemSheet
          key={editing === 'new' ? 'new' : editing.itemId.value}
          initialName={editing === 'new' ? undefined : editing.name}
          initialNutrition={editing === 'new' ? undefined : editing.nutrition}
          initialPortion={editing === 'new' ? undefined : editing.portion}
          onSave={saveItem(meal)}
          onRemove={editing === 'new' ? undefined : () => removeItem(meal, editing.itemId)}
          removeLabel={meal.items.length === 1 ? 'Remove item and delete meal' : undefined}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function KeepCard({ mealId, disabled }: { mealId: MealId; disabled: boolean }) {
  const [name, setName] = useState('');
  const [keeping, setKeeping] = useState(false);
  const [kept, setKept] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const empty = name.trim() === '';
  const fade = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);

  const keep = async () => {
    if (keeping || empty) return;
    setKeeping(true);
    setError(null);
    try {
      const savedMeal = await savedMealService.saveMeal(mealId, name);
      setKept(savedMeal.name);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setKeeping(false);
    }
  };

  return (
    <Card style={{ marginTop: 10, paddingVertical: 12, paddingLeft: spacing.md, paddingRight: 14 }}>
      {kept === null ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: spacing.sm }}>
            <Icon name="bookmark" size={16} color={colors.green} />
            <Text style={type.keepLabel}>Keep as a saved meal</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <TextInput
              value={name}
              onChangeText={setName}
              onSubmitEditing={keep}
              placeholder="Give it a name"
              placeholderTextColor={colors.placeholder}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              autoCapitalize="sentences"
              editable={!keeping && !disabled}
              accessibilityLabel="Name for the saved meal"
              cursorColor={colors.green}
              selectionColor={colors.greenSoft}
              selectionHandleColor={colors.green}
              style={[
                type.bodyMedium,
                {
                  flex: 1,
                  minHeight: sizes.pill + 2,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  borderRadius: radius.field,
                  borderCurve: 'continuous',
                  backgroundColor: colors.soft,
                  boxShadow: shadows.field,
                },
              ]}
            />
            <PillButton label="Keep" variant="go" onPress={keep} busy={keeping} disabled={empty || disabled} />
          </View>
          {error ? <ErrorText message={error} /> : null}
        </>
      ) : (
        <Animated.View entering={fade} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 }}>
            <Icon name="bookmark" size={16} color={colors.green} filled />
            <Text style={type.keepLabel}>Kept!</Text>
          </View>
          <Text style={type.bodyMedium}>{kept} is one of your regulars now.</Text>
          <Text style={[type.note, { marginTop: spacing.xxs }]}>
            Next time it&apos;s behind the bookmark, right next to where you type.
          </Text>
        </Animated.View>
      )}
    </Card>
  );
}
