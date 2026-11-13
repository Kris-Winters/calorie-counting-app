import { useState } from 'react';
import { Text } from 'react-native';

import { ItemDraft } from '@/domain/ItemDraft';
import type { Meal } from '@/domain/Meal';
import { errorMessage } from '@/error-message';
import { mealService } from '@/meal-service';
import { spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel } from './cards';
import { EatenAtRow } from './eaten-at-row';
import { ItemSheet } from './item-sheet';
import { Sheet, SheetHeader } from './sheet';

type Editing = { index: number; draft: ItemDraft } | 'new' | null;

function sumDrafts(drafts: readonly ItemDraft[]) {
  const sum = (pick: (draft: ItemDraft) => number) => drafts.reduce((total, draft) => total + pick(draft), 0);
  return {
    calories: sum((draft) => draft.nutrition.calories),
    protein: sum((draft) => draft.nutrition.protein),
    carbs: sum((draft) => draft.nutrition.carbs),
    fat: sum((draft) => draft.nutrition.fat),
  };
}

export function NewMealSheet({
  estimated,
  onSaved,
  onClosed,
}: {
  estimated: readonly ItemDraft[];
  onSaved: (meal: Meal) => void;
  onClosed: () => void;
}) {
  const [drafts, setDrafts] = useState<readonly ItemDraft[]>(estimated);
  const [eatenAt, setEatenAt] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const byHand = estimated.length === 0;

  const save = async () => {
    if (saving || closing) return;
    setSaving(true);
    setError(null);
    try {
      const meal = await mealService.logMeal(eatenAt, drafts);
      onSaved(meal);
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  };

  const putDraft = (name: string, nutrition: ItemDraft['nutrition']) => {
    const draft = new ItemDraft(name, nutrition);
    setDrafts((current) =>
      editing === null || editing === 'new'
        ? [...current, draft]
        : current.map((existing, index) => (index === editing.index ? draft : existing)),
    );
  };

  const removeDraft = (index: number) => () => {
    setDrafts((current) => current.filter((_, i) => i !== index));
  };

  return (
    <>
      <Sheet
        closing={closing}
        locked={saving}
        onRequestClose={() => setClosing(true)}
        onClosed={onClosed}
        header={
          <SheetHeader
            left={<PillButton label="Cancel" onPress={() => setClosing(true)} disabled={saving} />}
            title="New meal"
            right={
              <PillButton
                label="Save"
                variant="go"
                onPress={save}
                busy={saving}
                disabled={drafts.length === 0}
              />
            }
          />
        }>
        <SheetIntro
          title={byHand ? 'What did you eat?' : "Here's what I counted"}
          text={byHand ? "Add each item. I'll do the adding up." : 'Tap anything I got wrong.'}
        />
        <NutritionCard totals={sumDrafts(drafts)} />
        <SectionLabel>Items</SectionLabel>
        {drafts.map((draft, index) => (
          <ItemCard
            key={`${index}-${draft.name}`}
            name={draft.name}
            nutrition={draft.nutrition}
            onPress={() => setEditing({ index, draft })}
            disabled={saving}
          />
        ))}
        {drafts.length === 0 ? (
          <Card style={{ paddingVertical: 14, paddingHorizontal: spacing.md, marginBottom: spacing.sm }}>
            <Text style={type.bodyMute}>No items yet. A meal needs at least one.</Text>
          </Card>
        ) : null}
        <TextButton label="+ Add an item by hand" onPress={() => setEditing('new')} disabled={saving} />
        <EatenAtRow value={eatenAt} onChange={setEatenAt} disabled={saving} />
        {error ? <ErrorText message={error} /> : null}
      </Sheet>
      {editing !== null ? (
        <ItemSheet
          key={editing === 'new' ? 'new' : `edit-${editing.index}`}
          initialName={editing === 'new' ? undefined : editing.draft.name}
          initialNutrition={editing === 'new' ? undefined : editing.draft.nutrition}
          onSave={putDraft}
          onRemove={editing === 'new' ? undefined : removeDraft(editing.index)}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}
