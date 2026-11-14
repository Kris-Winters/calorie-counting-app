import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import type { Nutrition } from '@/domain/shared/Nutrition';
import type { SavedMeal } from '@/domain/saved-meal/SavedMeal';
import type { SavedMealId } from '@/domain/saved-meal/SavedMealId';
import { errorMessage } from '@/helpers/error-message';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, motion, spacing, type } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

import { CloseButton, TextButton } from './buttons';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel } from './cards';
import { ItemSheet } from './item-sheet';
import { rowKey } from './row-key';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

type Editing = { index: number; draft: ItemDraft } | 'new' | null;

export function totalOf(items: readonly ItemDraft[]) {
  const sum = (pick: (nutrition: Nutrition) => number) =>
    items.reduce((total, item) => total + pick(item.nutrition), 0);
  return {
    calories: sum((nutrition) => nutrition.calories),
    protein: sum((nutrition) => nutrition.protein),
    carbs: sum((nutrition) => nutrition.carbs),
    fat: sum((nutrition) => nutrition.fat),
  };
}

export function oneLine(text: string): string {
  return text.replace(/\s*\n\s*/g, ' ');
}

export function SavedMealSheet({ savedMealId, onClosed }: { savedMealId: SavedMealId; onClosed: () => void }) {
  const loaded = useLoader(savedMealId.value, () => savedMealService.findSavedMeal(savedMealId));
  const savedMeal = loaded.data;
  const [items, setItems] = useState<readonly ItemDraft[] | null>(null);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [nameKept, setNameKept] = useState(false);
  const [busy, setBusy] = useState<'items' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const writes = useRef<Promise<unknown>>(Promise.resolve());

  const inOrder = <T,>(write: () => Promise<T>): Promise<T> => {
    const next = writes.current.then(write, write);
    writes.current = next.catch(() => undefined);
    return next;
  };

  const commitName = async (current: SavedMeal) => {
    if (nameDraft === null) return;
    const name = oneLine(nameDraft).trim();
    const before = savedName ?? current.name;
    if (name === '') {
      setNameDraft(null);
      setNameKept(true);
      return;
    }
    if (name === before) {
      setNameDraft(null);
      return;
    }
    try {
      await inOrder(() => savedMealService.rename(current.id, name));
      setSavedName(name);
      setNameDraft(null);
    } catch (failure) {
      setError(errorMessage(failure));
    }
  };

  const requestClose = async () => {
    if (closing || busy !== null) return;
    if (savedMeal) await commitName(savedMeal);
    setClosing(true);
  };

  const writeItems = async (current: SavedMeal, next: readonly ItemDraft[]) => {
    await inOrder(() => savedMealService.changeItems(current.id, next));
    setItems(next);
  };

  const removeAt = async (current: SavedMeal, list: readonly ItemDraft[], index: number) => {
    if (list.length === 1) {
      await inOrder(() => savedMealService.deleteSavedMeal(current.id));
      setClosing(true);
      return;
    }
    await writeItems(
      current,
      list.filter((_, i) => i !== index),
    );
  };

  const swipeAway = async (current: SavedMeal, list: readonly ItemDraft[], index: number) => {
    if (busy) return false;
    setBusy(list.length === 1 ? 'delete' : 'items');
    setError(null);
    try {
      await removeAt(current, list, index);
      return true;
    } catch (failure) {
      setError(errorMessage(failure));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const putItem = async (current: SavedMeal, list: readonly ItemDraft[], name: string, nutrition: Nutrition) => {
    const draft = new ItemDraft(name, nutrition);
    const next =
      editing === null || editing === 'new'
        ? [...list, draft]
        : list.map((existing, index) => (index === editing.index ? draft : existing));
    await writeItems(current, next);
  };

  const deleteSavedMeal = async (current: SavedMeal) => {
    if (busy) return;
    setBusy('delete');
    setError(null);
    try {
      await inOrder(() => savedMealService.deleteSavedMeal(current.id));
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
      setConfirming(false);
    } finally {
      setBusy(null);
    }
  };

  const list = items ?? savedMeal?.items ?? [];
  const name = savedMeal ? (savedName ?? savedMeal.name) : '';

  return (
    <>
      <Sheet
        closing={closing}
        locked={busy !== null}
        onRequestClose={requestClose}
        onClosed={onClosed}
        header={
          <SheetHeader
            left={
              <Text accessibilityRole="header" style={[type.sheetTitle, { marginLeft: 6 }]}>
                Saved meal
              </Text>
            }
            right={<CloseButton onPress={requestClose} disabled={busy !== null} />}
          />
        }>
        {savedMeal === undefined ? (
          loaded.error ? (
            <ErrorState title="I couldn't open this saved meal." message={loaded.error} onRetry={loaded.reload} />
          ) : (
            <LoadingState label="Opening it…" />
          )
        ) : savedMeal === null ? (
          <View style={{ paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.xs }}>
            <Text style={type.label}>This saved meal is gone.</Text>
            <Text style={[type.bodyMute, { textAlign: 'center' }]}>It was deleted, so there is nothing left to change.</Text>
          </View>
        ) : (
          <>
            <Card style={{ paddingVertical: 13, paddingHorizontal: spacing.md }}>
              <Text style={[type.smallLabel, { marginBottom: 3 }]}>Name</Text>
              <TextInput
                value={nameDraft ?? name}
                onChangeText={(text) => {
                  setNameDraft(text);
                  setNameKept(false);
                }}
                onEndEditing={() => commitName(savedMeal)}
                placeholder={name}
                placeholderTextColor={colors.mute}
                multiline
                submitBehavior="blurAndSubmit"
                returnKeyType="done"
                autoCapitalize="sentences"
                editable={busy !== 'delete'}
                accessibilityLabel="Name"
                cursorColor={colors.green}
                selectionColor={colors.greenSoft}
                selectionHandleColor={colors.green}
                style={[type.bodyMedium, { padding: 0, lineHeight: 19 }]}
              />
            </Card>
            {nameKept ? (
              <Animated.Text
                entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}
                accessibilityLiveRegion="polite"
                style={[type.note, { marginTop: spacing.sm, marginHorizontal: 6 }]}>
                A saved meal needs a name, so I kept “{name}”.
              </Animated.Text>
            ) : null}
            <View style={{ marginTop: 12 }}>
              <NutritionCard totals={totalOf(list)} />
            </View>
            <SectionLabel>Items · swipe right to remove, tap to change</SectionLabel>
            {list.map((item, index) => (
              <ItemCard
                key={rowKey(item)}
                name={item.name}
                nutrition={item.nutrition}
                onPress={() => setEditing({ index, draft: item })}
                onRemove={() => swipeAway(savedMeal, list, index)}
                removeLabel={list.length === 1 ? `Remove ${item.name} and delete the saved meal` : undefined}
                disabled={busy !== null}
              />
            ))}
            <TextButton label="+ Add an item" onPress={() => setEditing('new')} disabled={busy !== null} />
            <Text style={[type.note, { marginTop: spacing.xs, marginHorizontal: 6 }]}>
              Changes are kept as you make them. Meals you already logged stay as they are.
            </Text>
            {error ? <ErrorText message={error} /> : null}
            <View style={{ flex: 1, minHeight: spacing.lg }} />
            {confirming ? (
              <Card style={{ paddingTop: 14, paddingHorizontal: spacing.md, paddingBottom: spacing.xs }}>
                <Text style={type.label}>Delete {name}?</Text>
                <Text style={[type.bodyMute, { marginTop: spacing.xs }]}>
                  It leaves your saved meals. Meals you logged with it stay in your diary.
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, marginTop: spacing.xs }}>
                  <TextButton label="Keep it" onPress={() => setConfirming(false)} disabled={busy !== null} />
                  <TextButton
                    label="Delete"
                    tone="danger"
                    onPress={() => deleteSavedMeal(savedMeal)}
                    busy={busy === 'delete'}
                  />
                </View>
              </Card>
            ) : (
              <TextButton
                label="Delete saved meal"
                tone="danger"
                align="center"
                onPress={() => setConfirming(true)}
                disabled={busy !== null}
              />
            )}
          </>
        )}
      </Sheet>
      {savedMeal && editing !== null ? (
        <ItemSheet
          key={editing === 'new' ? 'new' : `edit-${editing.index}`}
          initialName={editing === 'new' ? undefined : editing.draft.name}
          initialNutrition={editing === 'new' ? undefined : editing.draft.nutrition}
          onSave={(itemName, nutrition) => putItem(savedMeal, list, itemName, nutrition)}
          onRemove={editing === 'new' ? undefined : () => removeAt(savedMeal, list, editing.index)}
          removeLabel={list.length === 1 ? 'Remove item and delete saved meal' : undefined}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}
