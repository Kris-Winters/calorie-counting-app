import { useRef, useState } from 'react';
import { Keyboard, Text } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import type { Meal } from '@/domain/meal/Meal';
import type { Image } from '@/domain/meal/NutritionEstimator';
import { errorMessage } from '@/helpers/error-message';
import { mealService } from '@/setup/meal-service';
import { fonts, motion, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { BigGreenButton } from './camera-parts';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel, totalOf } from './cards';
import { EatenAtRow } from './eaten-at-row';
import { ItemSheet } from './item-sheet';
import { CountingPlaceholder, MealPhoto, NoteField } from './meal-photo-parts';
import { rowKey } from './row-key';
import { Sheet, SheetHeader } from './sheet';

type Editing = { index: number; draft: ItemDraft } | 'new' | null;

export type MealPhotoInput = {
  image: Image;
  uri: string;
  note: string;
  onChangeNote: (note: string) => void;
  onRetake: () => void;
};

type Phase = 'asking' | 'counting' | 'counted';

const appear = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);

export function NewMealSheet({
  estimated = [],
  photo,
  eatenAt: startsAt,
  onSaved,
  onClosed,
}: {
  estimated?: readonly ItemDraft[];
  photo?: MealPhotoInput;
  eatenAt?: Date;
  onSaved: (meal: Meal) => void;
  onClosed: () => void;
}) {
  const [drafts, setDrafts] = useState<readonly ItemDraft[]>(estimated);
  const [phase, setPhase] = useState<Phase>(photo ? 'asking' : 'counted');
  const [eatenAt, setEatenAt] = useState(() => (startsAt ? new Date(startsAt.getTime()) : new Date()));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const retaking = useRef(false);
  const byHand = photo === undefined && estimated.length === 0;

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

  const count = async () => {
    if (photo === undefined || phase !== 'asking') return;
    Keyboard.dismiss();
    setPhase('counting');
    setError(null);
    try {
      const found = await mealService.estimatePhoto(photo.image, photo.note);
      if (found.length === 0) {
        setError("I couldn't find any food or drink in this photo. Try another one, or tell me what it is.");
        setPhase('asking');
      } else {
        setDrafts(found);
        setPhase('counted');
      }
    } catch (failure) {
      setError(`Hmm, I couldn't count that. ${errorMessage(failure)}`);
      setPhase('asking');
    }
  };

  const retake = () => {
    retaking.current = true;
    setClosing(true);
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

  const intro =
    phase === 'asking'
      ? { title: "Anything I can't see?", text: 'Butter, sauce, how much you ate. Or just count it.' }
      : phase === 'counting'
        ? { title: 'Chewing on it…', text: 'Give me a second.' }
        : byHand
          ? { title: 'What did you eat?', text: "Add each item. I'll do the adding up." }
          : { title: "Here's what I counted", text: 'Tap anything I got wrong.' };

  return (
    <>
      <Sheet
        closing={closing}
        locked={saving}
        onRequestClose={() => setClosing(true)}
        onClosed={() => (retaking.current && photo ? photo.onRetake() : onClosed())}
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
                disabled={phase !== 'counted' || drafts.length === 0}
              />
            }
          />
        }>
        <SheetIntro title={intro.title} text={intro.text} />
        {photo ? (
          <MealPhoto
            uri={photo.uri}
            note={phase === 'asking' ? undefined : photo.note.trim()}
            onRetake={phase === 'asking' ? retake : undefined}
            counting={phase === 'counting'}
          />
        ) : null}
        {phase === 'asking' && photo ? (
          <>
            <NoteField value={photo.note} onChange={photo.onChangeNote} onSubmit={count} />
            <BigGreenButton label="Count it" onPress={count} />
            {error ? <ErrorText message={error} /> : null}
          </>
        ) : null}
        {phase === 'counting' ? <CountingPlaceholder /> : null}
        {phase === 'counted' ? (
          <Animated.View entering={photo ? appear : undefined}>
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
              <Animated.View entering={appear}>
                <Card style={{ paddingVertical: 14, paddingHorizontal: spacing.md, marginBottom: spacing.sm }}>
                  <Text style={[type.bodyMute, { fontFamily: fonts.medium }]}>No items yet. A meal needs at least one.</Text>
                </Card>
              </Animated.View>
            ) : null}
            <TextButton label="+ Add an item by hand" onPress={() => setEditing('new')} disabled={saving} />
            <EatenAtRow value={eatenAt} onChange={setEatenAt} disabled={saving} />
            {error ? <ErrorText message={error} /> : null}
          </Animated.View>
        ) : null}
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
