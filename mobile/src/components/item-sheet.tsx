import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Nutrition } from '@/domain/shared/Nutrition';
import { errorMessage } from '@/helpers/error-message';
import { formatNumberInput, parseNumberInput } from '@/helpers/format';
import { colors, fonts, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, Dot, ErrorText, MACROS, SectionLabel } from './cards';
import { Flame } from './icon';
import { Sheet, SheetHeader } from './sheet';

type Fields = { name: string; calories: string; protein: string; carbs: string; fat: string };
type NumberKey = Exclude<keyof Fields, 'name'>;
type Input = ComponentRef<typeof TextInput>;

type ItemSheetProps = {
  initialName?: string;
  initialNutrition?: Nutrition;
  onSave: (name: string, nutrition: Nutrition) => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
  removeLabel?: string;
  onClosed: () => void;
};

function initialFields(name = '', nutrition?: Nutrition): Fields {
  return {
    name,
    calories: nutrition ? String(nutrition.calories) : '',
    protein: nutrition ? formatNumberInput(nutrition.protein) : '',
    carbs: nutrition ? formatNumberInput(nutrition.carbs) : '',
    fat: nutrition ? formatNumberInput(nutrition.fat) : '',
  };
}

function readItem(fields: Fields): { name: string; nutrition: Nutrition } {
  const nutrition = new Nutrition(
    parseNumberInput(fields.calories, 'Calories'),
    parseNumberInput(fields.protein, 'Protein'),
    parseNumberInput(fields.carbs, 'Carbs'),
    parseNumberInput(fields.fat, 'Fat'),
  );
  return { name: fields.name.replace(/\s*\n\s*/g, ' '), nutrition };
}

export function ItemSheet({
  initialName,
  initialNutrition,
  onSave,
  onRemove,
  removeLabel = 'Remove item',
  onClosed,
}: ItemSheetProps) {
  const isNew = initialName === undefined;
  const [fields, setFields] = useState<Fields>(() => initialFields(initialName, initialNutrition));
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const inputs = useRef<Partial<Record<NumberKey, Input | null>>>({});

  const change = (key: keyof Fields) => (text: string) => {
    setFields((current) => ({ ...current, [key]: text }));
  };

  const run = async (kind: 'save' | 'remove', action: () => Promise<void> | void) => {
    if (busy || closing) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run('save', () => {
      const item = readItem(fields);
      return onSave(item.name, item.nutrition);
    });

  const rows: { key: NumberKey; label: string; unit: string; marker: ReactNode; decimals: boolean }[] = [
    { key: 'calories', label: 'Calories', unit: 'kcal', marker: <Flame size={18} />, decimals: false },
    ...MACROS.map((macro) => ({
      key: macro.key,
      label: macro.label,
      unit: 'g',
      marker: (
        <View style={{ marginHorizontal: spacing.xs }}>
          <Dot color={macro.color} size={9} />
        </View>
      ),
      decimals: true,
    })),
  ];

  return (
    <Sheet
      closing={closing}
      locked={busy !== null}
      onRequestClose={() => setClosing(true)}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={<PillButton label="Cancel" onPress={() => setClosing(true)} disabled={busy !== null} />}
          title={isNew ? 'New item' : 'Edit item'}
          right={
            <PillButton
              label="Save"
              variant="go"
              onPress={save}
              busy={busy === 'save'}
              disabled={busy === 'remove'}
            />
          }
        />
      }>
      <SheetIntro
        title={isNew ? 'What else was there?' : 'Fix my numbers'}
        text={isNew ? 'Put the portion in the name, like (1 bowl).' : 'I only guess. You know best.'}
      />
      <Card style={{ paddingVertical: 13, paddingHorizontal: spacing.md }}>
        <Text style={[type.smallLabel, { marginBottom: 3 }]}>Name</Text>
        <TextInput
          value={fields.name}
          onChangeText={change('name')}
          placeholder="Apple (1 medium)"
          placeholderTextColor={colors.mute}
          multiline
          submitBehavior="blurAndSubmit"
          returnKeyType="next"
          onSubmitEditing={() => inputs.current.calories?.focus()}
          autoCapitalize="sentences"
          autoFocus={isNew}
          editable={busy === null}
          accessibilityLabel="Name"
          cursorColor={colors.green}
          selectionColor={colors.greenSoft}
          selectionHandleColor={colors.green}
          style={[type.bodyMedium, { padding: 0, lineHeight: 19 }]}
        />
      </Card>
      <SectionLabel>Nutrition</SectionLabel>
      <Card>
        {rows.map((row, index) => {
          const next = rows[index + 1]?.key;
          return (
            <Pressable
              key={row.key}
              accessible={false}
              onPress={() => inputs.current[row.key]?.focus()}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingVertical: spacing.xs,
                paddingLeft: spacing.md,
                paddingRight: spacing.md,
                minHeight: 50,
                borderBottomWidth: index < rows.length - 1 ? 1 : 0,
                borderColor: colors.soft,
              }}>
              {row.marker}
              <Text style={[type.bodyMedium, { flex: 1 }]}>{row.label}</Text>
              <TextInput
                ref={(input) => {
                  inputs.current[row.key] = input;
                }}
                value={fields[row.key]}
                onChangeText={change(row.key)}
                keyboardType={row.decimals ? 'decimal-pad' : 'number-pad'}
                returnKeyType={next ? 'next' : 'done'}
                submitBehavior={next ? 'submit' : 'blurAndSubmit'}
                onSubmitEditing={() => (next ? inputs.current[next]?.focus() : undefined)}
                placeholder="0"
                placeholderTextColor={colors.mute}
                selectTextOnFocus
                editable={busy === null}
                accessibilityLabel={`${row.label} in ${row.unit === 'g' ? 'grams' : 'kcal'}`}
                cursorColor={colors.green}
                selectionColor={colors.greenSoft}
                selectionHandleColor={colors.green}
                style={[
                  type.value,
                  { minWidth: 56, paddingVertical: spacing.sm, paddingHorizontal: 0, textAlign: 'right', fontFamily: fonts.semibold },
                ]}
              />
              <Text style={[type.bodyMute, { minWidth: 30 }]}>{row.unit}</Text>
            </Pressable>
          );
        })}
      </Card>
      {error ? <ErrorText message={error} /> : null}
      <View style={{ flex: 1, minHeight: spacing.lg }} />
      {onRemove ? (
        <TextButton
          label={removeLabel}
          tone="danger"
          align="center"
          onPress={() => run('remove', onRemove)}
          busy={busy === 'remove'}
          disabled={busy === 'save'}
        />
      ) : null}
    </Sheet>
  );
}
