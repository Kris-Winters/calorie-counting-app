import { useState } from 'react';
import { Text, View } from 'react-native';

import type { Meal } from '@/domain/Meal';
import type { MealId } from '@/domain/MealId';
import type { MealItemId } from '@/domain/MealItemId';
import type { Nutrition } from '@/domain/Nutrition';
import { errorMessage } from '@/error-message';
import { formatDay, formatTime } from '@/format';
import { mealService } from '@/meal-service';
import { spacing, type } from '@/theme';
import { useLoader } from '@/use-loader';

import { CloseButton, TextButton } from './buttons';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel } from './cards';
import { EatenAtRow } from './eaten-at-row';
import { ItemSheet } from './item-sheet';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

type Editing = { itemId: MealItemId; name: string; nutrition: Nutrition } | 'new' | null;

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
  const [busy, setBusy] = useState<'time' | 'delete' | null>(null);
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

  const saveItem = (current: Meal) => async (name: string, nutrition: Nutrition) => {
    if (editing === 'new') {
      await mealService.addItem(current.id, name, nutrition);
    } else if (editing !== null) {
      await mealService.changeItem(current.id, editing.itemId, name, nutrition);
    }
    afterChange();
  };

  const removeItem = (current: Meal, itemId: MealItemId) => async () => {
    await mealService.removeItem(current.id, itemId);
    afterChange();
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
            <Text
              accessibilityRole="header"
              style={[type.heading, { marginTop: 6, marginHorizontal: spacing.xs, marginBottom: 12 }]}>
              {formatDay(meal.eatenAt)}, {formatTime(meal.eatenAt)}
            </Text>
            <NutritionCard totals={meal.total()} />
            {loaded.error ? <ErrorText message={loaded.error} /> : null}
            <SectionLabel>Items · tap one to change it</SectionLabel>
            {meal.items.map((item) => (
              <ItemCard
                key={item.id.value}
                name={item.name}
                nutrition={item.nutrition}
                onPress={() => setEditing({ itemId: item.id, name: item.name, nutrition: item.nutrition })}
                disabled={busy !== null}
              />
            ))}
            <TextButton label="+ Add an item" onPress={() => setEditing('new')} disabled={busy !== null} />
            <EatenAtRow
              value={meal.eatenAt}
              onChange={(eatenAt) => changeEatenAt(meal, eatenAt)}
              disabled={busy !== null}
            />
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
          onSave={saveItem(meal)}
          onRemove={editing === 'new' ? undefined : removeItem(meal, editing.itemId)}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}
