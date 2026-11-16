import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import { errorMessage } from '@/helpers/error-message';
import { savedMealService } from '@/setup/saved-meal-service';
import { colors, fonts, motion, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, ErrorText, ItemCard, NutritionCard, SectionLabel, totalOf } from './cards';
import { ItemSheet } from './item-sheet';
import { rowKey } from './row-key';
import { oneLine } from './saved-meal-sheet';
import { Sheet, SheetHeader } from './sheet';

type Editing = { index: number; draft: ItemDraft } | 'new' | null;

export function NewSavedMealSheet({ onClosed }: { onClosed: () => void }) {
  const [name, setName] = useState('');
  const [items, setItems] = useState<readonly ItemDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const trimmedName = oneLine(name).trim();
  const ready = trimmedName !== '' && items.length > 0;

  const save = async () => {
    if (saving || closing || !ready) return;
    setSaving(true);
    setError(null);
    try {
      await savedMealService.createSavedMeal(trimmedName, items);
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setSaving(false);
    }
  };

  const putItem = (itemName: string, nutrition: ItemDraft['nutrition'], portion: number) => {
    const draft = new ItemDraft(itemName, nutrition, portion);
    setItems((current) =>
      editing === null || editing === 'new'
        ? [...current, draft]
        : current.map((existing, index) => (index === editing.index ? draft : existing)),
    );
  };

  const removeItem = (draft: ItemDraft) => {
    setItems((current) => current.filter((existing) => existing !== draft));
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
            title="New saved meal"
            right={<PillButton label="Save" variant="go" onPress={save} busy={saving} disabled={!ready} />}
          />
        }>
        <SheetIntro title="A new regular!" text="Name it and add what's in it." />
        <Card style={{ paddingVertical: 13, paddingHorizontal: spacing.md }}>
          <Text style={[type.smallLabel, { marginBottom: 3 }]}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Give it a name"
            placeholderTextColor={colors.placeholder}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            autoCapitalize="sentences"
            editable={!saving}
            accessibilityLabel="Name"
            cursorColor={colors.green}
            selectionColor={colors.greenSoft}
            selectionHandleColor={colors.green}
            style={[type.bodyMedium, { padding: 0, lineHeight: 19 }]}
          />
        </Card>
        <View style={{ marginTop: 12 }}>
          <NutritionCard totals={totalOf(items)} />
        </View>
        <SectionLabel>Items · swipe right to remove, tap to change</SectionLabel>
        {items.map((item, index) => (
          <ItemCard
            key={rowKey(item)}
            name={item.name}
            portion={item.portion}
            total={item.total()}
            onPress={() => setEditing({ index, draft: item })}
            onRemove={async () => {
              removeItem(item);
              return true;
            }}
            disabled={saving}
          />
        ))}
        {items.length === 0 ? (
          <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
            <Card style={{ paddingVertical: 14, paddingHorizontal: spacing.md, marginBottom: spacing.sm }}>
              <Text style={[type.bodyMute, { fontFamily: fonts.medium }]}>No items yet. It needs at least one.</Text>
            </Card>
          </Animated.View>
        ) : null}
        <TextButton label="+ Add an item" onPress={() => setEditing('new')} disabled={saving} />
        <Text style={[type.note, { marginTop: spacing.xs, marginHorizontal: 6 }]}>
          Save keeps it with your saved meals. Nothing is logged to your day.
        </Text>
        {error ? <ErrorText message={error} /> : null}
      </Sheet>
      {editing !== null ? (
        <ItemSheet
          key={editing === 'new' ? 'new' : `edit-${editing.index}`}
          initialName={editing === 'new' ? undefined : editing.draft.name}
          initialNutrition={editing === 'new' ? undefined : editing.draft.nutrition}
          initialPortion={editing === 'new' ? undefined : editing.draft.portion}
          onSave={putItem}
          onRemove={editing === 'new' ? undefined : () => removeItem(editing.draft)}
          onClosed={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}
