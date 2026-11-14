import { useState } from 'react';
import { Text } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import type { Meal } from '@/domain/meal/Meal';
import { errorMessage } from '@/helpers/error-message';
import { mealService } from '@/setup/meal-service';
import { motion, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel, totalOf } from './cards';
import { EatenAtRow } from './eaten-at-row';
import { ItemSheet } from './item-sheet';
import { rowKey } from './row-key';
import { Sheet, SheetHeader } from './sheet';

type Editing = { index: number; draft: ItemDraft } | 'new' | null;

export function NewMealSheet({
  estimated,
  eatenAt: startsAt,
  intro,
  onSaved,
  onClosed,
}: {
  estimated: readonly ItemDraft[];
  eatenAt?: Date;
  intro?: { title: string; text: string };
  onSaved: (meal: Meal) => void;
  onClosed: () => void;
}) {
  const [drafts, setDrafts] = useState<readonly ItemDraft[]>(estimated);
  const [eatenAt, setEatenAt] = useState(() => (startsAt ? new Date(startsAt.getTime()) : new Date()));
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

  const putDraft = (name: string, nutrition: ItemDraft['nutrition'], portion: number) => {
    const draft = new ItemDraft(name, nutrition, portion);
    setDrafts((current) =>
      editing === null || editing === 'new'
        ? [...current, draft]
        : current.map((existing, index) => (index === editing.index ? draft : existing)),
    );
  };

  const removeDraft = (draft: ItemDraft) => {
    setDrafts((current) => current.filter((existing) => existing !== draft));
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
          title={intro?.title ?? (byHand ? 'What did you eat?' : "Here's what I counted")}
          text={intro?.text ?? (byHand ? "Add each item. I'll do the adding up." : 'Tap anything I got wrong.')}
        />
        <NutritionCard totals={totalOf(drafts)} />
        <SectionLabel>Items · swipe right to remove, tap to change</SectionLabel>
        {drafts.map((draft, index) => (
          <ItemCard
            key={rowKey(draft)}
            name={draft.name}
            portion={draft.portion}
            total={draft.total()}
            onPress={() => setEditing({ index, draft })}
            onRemove={async () => {
              removeDraft(draft);
              return true;
            }}
            disabled={saving}
          />
        ))}
        {drafts.length === 0 ? (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <Card style={{ paddingVertical: 14, paddingHorizontal: spacing.md, marginBottom: spacing.sm }}>
              <Text style={type.bodyMute}>No items yet. A meal needs at least one.</Text>
            </Card>
          </Animated.View>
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
          initialPortion={editing === 'new' ? undefined : editing.draft.portion}
          onSave={putDraft}
          onRemove={editing === 'new' ? undefined : () => removeDraft(editing.draft)}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}
