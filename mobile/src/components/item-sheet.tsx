import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import {
  MICRONUTRIENT_KEYS,
  type MicronutrientAmounts,
  type MicronutrientKey,
  Micronutrients,
  multiplyMicros,
} from '@/domain/shared/Micronutrients';
import { Nutrition } from '@/domain/shared/Nutrition';
import { errorMessage } from '@/helpers/error-message';
import {
  formatAmountInput,
  formatCalories,
  formatNumberInput,
  formatWholeGrams,
  parseNumberInput,
  parseOptionalNumberInput,
} from '@/helpers/format';
import { MICRONUTRIENTS } from '@/helpers/micronutrients';
import { colors, fonts, motion, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, Dot, ErrorText, MACROS, SectionLabel, Struck } from './cards';
import { KcalMark } from './icon';
import { type MicroAmount, MoreNutrients } from './more-nutrients';
import { PortionChip, PortionRow } from './portion-row';
import { Sheet, SheetHeader } from './sheet';

const appear = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);

export type Fields = { name: string; calories: string; protein: string; carbs: string; fat: string };
export type NumberKey = Exclude<keyof Fields, 'name'>;
type Input = ComponentRef<typeof TextInput>;
export type MicroFields = Record<MicronutrientKey, string>;

export const NUMBER_KEYS: NumberKey[] = ['calories', 'protein', 'carbs', 'fat'];

type ItemSheetProps = {
  initialName?: string;
  initialNutrition?: Nutrition;
  initialPortion?: number;
  onSave: (name: string, nutrition: Nutrition, portion: number) => Promise<void> | void;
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

export function initialMicros(nutrition?: Nutrition): MicroFields {
  const fields = {} as MicroFields;
  for (const key of MICRONUTRIENT_KEYS) {
    const known = nutrition?.micros[key] ?? null;
    fields[key] = known === null ? '' : formatAmountInput(known);
  }
  return fields;
}

export function readNutrition(fields: Fields, micros = new Micronutrients()): Nutrition {
  return new Nutrition(
    parseNumberInput(fields.calories, 'Calories'),
    parseNumberInput(fields.protein, 'Protein'),
    parseNumberInput(fields.carbs, 'Carbs'),
    parseNumberInput(fields.fat, 'Fat'),
    micros,
  );
}

export function readMicros(fields: MicroFields): Micronutrients {
  const amounts: MicronutrientAmounts = {};
  for (const item of MICRONUTRIENTS) {
    amounts[item.key] = parseOptionalNumberInput(fields[item.key], item.label);
  }
  return new Micronutrients(amounts);
}

// Only the amounts that read as a number; one that is being typed wrong counts as not known here.
export function readableMicros(fields: MicroFields): Micronutrients {
  const amounts: MicronutrientAmounts = {};
  for (const item of MICRONUTRIENTS) {
    try {
      const value = parseOptionalNumberInput(fields[item.key], item.label);
      amounts[item.key] = value !== null && value >= 0 ? value : null;
    } catch {
      amounts[item.key] = null;
    }
  }
  return new Micronutrients(amounts);
}

function readItem(fields: Fields, micros: MicroFields): { name: string; nutrition: Nutrition } {
  return { name: fields.name.replace(/\s*\n\s*/g, ' '), nutrition: readNutrition(fields, readMicros(micros)) };
}

function counted(fields: Fields, portion: number): Nutrition | null {
  try {
    // The name is checked on Save; here only the total of the typed numbers is needed.
    return new ItemDraft('item', readNutrition(fields), portion).total();
  } catch {
    return null;
  }
}

export function ItemSheet({
  initialName,
  initialNutrition,
  initialPortion = 1,
  onSave,
  onRemove,
  removeLabel = 'Remove item',
  onClosed,
}: ItemSheetProps) {
  const isNew = initialName === undefined;
  const [fields, setFields] = useState<Fields>(() => initialFields(initialName, initialNutrition));
  const [portion, setPortion] = useState(initialPortion);
  const [micros, setMicros] = useState<MicroFields>(() => initialMicros(initialNutrition));
  const [microsOpen, setMicrosOpen] = useState(false);
  const [editingMicro, setEditingMicro] = useState<MicronutrientKey | null>(null);
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const inputs = useRef<Partial<Record<NumberKey, Input | null>>>({});

  const noNumbers = isNew && NUMBER_KEYS.every((key) => fields[key].trim() === '');
  const total = portion === 1 ? null : counted(fields, portion);
  const whole = total ? readNutrition(fields) : null;
  const wholeMicros = readableMicros(micros);
  const countedMicros = portion === 1 ? null : multiplyMicros(wholeMicros, portion);

  const microAmounts = {} as Record<MicronutrientKey, MicroAmount>;
  for (const key of MICRONUTRIENT_KEYS) {
    const own = wholeMicros[key];
    const count = countedMicros?.[key] ?? null;
    microAmounts[key] =
      own === null || count === null
        ? { shown: micros[key], struck: null }
        : { shown: formatAmountInput(count), struck: count === own ? null : formatAmountInput(own) };
  }

  const change = (key: keyof Fields) => (text: string) => {
    setFields((current) => ({ ...current, [key]: text }));
  };

  // Typing any number while the portion is not 1 makes the counted amounts the item's own, at portion 1.
  const bakeInPortion = () => {
    if (portion === 1) return;
    if (total) {
      setFields((current) => ({
        ...current,
        calories: String(total.calories),
        protein: String(total.protein),
        carbs: String(total.carbs),
        fat: String(total.fat),
      }));
    }
    setMicros((current) => {
      const baked = { ...current };
      for (const key of MICRONUTRIENT_KEYS) baked[key] = microAmounts[key].shown;
      return baked;
    });
    setPortion(1);
  };

  const changeNumber = (key: NumberKey) => (text: string) => {
    bakeInPortion();
    setFields((current) => ({ ...current, [key]: text }));
  };

  const changeMicro = (key: MicronutrientKey) => (text: string) => {
    bakeInPortion();
    setMicros((current) => ({ ...current, [key]: text }));
  };

  const clearMicro = (key: MicronutrientKey) => {
    setMicros((current) => ({ ...current, [key]: '' }));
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
      const item = readItem(fields, micros);
      return onSave(item.name, item.nutrition, portion);
    });

  const rows: { key: NumberKey; label: string; unit: string; marker: ReactNode; decimals: boolean }[] = [
    { key: 'calories', label: 'Calories', unit: 'kcal', marker: <KcalMark size={18} />, decimals: false },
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
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          {portion === 1 ? null : <PortionChip portion={portion} />}
          <TextInput
            value={fields.name}
            onChangeText={change('name')}
            placeholder="Apple (1 medium)"
            placeholderTextColor={colors.placeholder}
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
            style={[type.bodyMedium, { flex: 1, padding: 0, lineHeight: 19 }]}
          />
        </View>
      </Card>
      <SectionLabel>Portion</SectionLabel>
      <PortionRow
        portion={portion}
        onChange={setPortion}
        disabled={busy !== null || noNumbers}
        hint={noNumbers ? 'Type the numbers first' : undefined}
      />
      <SectionLabel>Nutrition</SectionLabel>
      <Card>
        {rows.map((row, index) => {
          const next = rows[index + 1]?.key;
          const struck =
            total && whole && total[row.key] !== whole[row.key]
              ? row.key === 'calories'
                ? formatCalories(whole.calories)
                : formatWholeGrams(whole[row.key])
              : null;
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
                borderBottomWidth: 1,
                borderColor: colors.track,
              }}>
              {row.marker}
              <Text style={[type.bodyMedium, { flex: 1, color: colors.ink2 }]}>{row.label}</Text>
              {struck === null ? null : (
                <Animated.View entering={appear}>
                  <Struck style={type.struck}>{struck}</Struck>
                </Animated.View>
              )}
              <TextInput
                ref={(input) => {
                  inputs.current[row.key] = input;
                }}
                value={total ? String(total[row.key]) : fields[row.key]}
                onChangeText={changeNumber(row.key)}
                keyboardType={row.decimals ? 'decimal-pad' : 'number-pad'}
                returnKeyType={next ? 'next' : 'done'}
                submitBehavior={next ? 'submit' : 'blurAndSubmit'}
                onSubmitEditing={() => (next ? inputs.current[next]?.focus() : undefined)}
                placeholder="0"
                placeholderTextColor={colors.faint}
                selectTextOnFocus
                editable={busy === null}
                accessibilityLabel={
                  total && struck !== null
                    ? `${row.label}, ${total[row.key]}, was ${struck}`
                    : `${row.label} in ${row.unit === 'g' ? 'grams' : 'kcal'}`
                }
                accessibilityHint={total ? 'Typing a number sets the portion back to 1' : undefined}
                cursorColor={colors.green}
                selectionColor={colors.greenSoft}
                selectionHandleColor={colors.green}
                style={[
                  type.value,
                  { minWidth: 56, paddingVertical: spacing.sm, paddingHorizontal: 0, textAlign: 'right', fontFamily: fonts.bold },
                ]}
              />
              <Text style={[type.bodyMute, { minWidth: 30 }]}>{row.unit}</Text>
            </Pressable>
          );
        })}
        <MoreNutrients
          open={microsOpen}
          onToggle={() => {
            setEditingMicro(null);
            setMicrosOpen((current) => !current);
          }}
          amounts={microAmounts}
          portion={portion}
          editing={editingMicro}
          onEdit={setEditingMicro}
          onDone={(key) => setEditingMicro((current) => (current === key ? null : current))}
          onChange={changeMicro}
          onClear={clearMicro}
          disabled={busy !== null}
        />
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
