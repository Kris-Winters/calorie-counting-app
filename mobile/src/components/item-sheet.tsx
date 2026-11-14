import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { ItemDraft } from '@/domain/shared/ItemDraft';
import { Nutrition } from '@/domain/shared/Nutrition';
import { errorMessage } from '@/helpers/error-message';
import { formatNumberInput, formatPortion, parseNumberInput } from '@/helpers/format';
import { colors, fonts, motion, radius, sizes, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, Dot, ErrorText, MACROS, SectionLabel } from './cards';
import { Flame } from './icon';
import { PortionRow } from './portion-row';
import { Sheet, SheetHeader } from './sheet';

const appear = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);

type Fields = { name: string; calories: string; protein: string; carbs: string; fat: string };
type NumberKey = Exclude<keyof Fields, 'name'>;
type Input = ComponentRef<typeof TextInput>;

const NUMBER_KEYS: NumberKey[] = ['calories', 'protein', 'carbs', 'fat'];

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

function readNutrition(fields: Fields): Nutrition {
  return new Nutrition(
    parseNumberInput(fields.calories, 'Calories'),
    parseNumberInput(fields.protein, 'Protein'),
    parseNumberInput(fields.carbs, 'Carbs'),
    parseNumberInput(fields.fat, 'Fat'),
  );
}

function readItem(fields: Fields): { name: string; nutrition: Nutrition } {
  return { name: fields.name.replace(/\s*\n\s*/g, ' '), nutrition: readNutrition(fields) };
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
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const inputs = useRef<Partial<Record<NumberKey, Input | null>>>({});

  const noNumbers = isNew && NUMBER_KEYS.every((key) => fields[key].trim() === '');
  const total = portion === 1 ? null : counted(fields, portion);
  const whole = total ? readNutrition(fields) : null;

  const change = (key: keyof Fields) => (text: string) => {
    setFields((current) => ({ ...current, [key]: text }));
  };

  const changeNumber = (key: NumberKey) => (text: string) => {
    if (total) {
      setFields((current) => ({
        ...current,
        calories: String(total.calories),
        protein: String(total.protein),
        carbs: String(total.carbs),
        fat: String(total.fat),
        [key]: text,
      }));
    } else {
      setFields((current) => ({ ...current, [key]: text }));
    }
    setPortion(1);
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
      return onSave(item.name, item.nutrition, portion);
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
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          {portion === 1 ? null : <PortionChip portion={portion} />}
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
          const struck = total && whole && total[row.key] !== whole[row.key] ? String(whole[row.key]) : null;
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
              {struck === null ? null : (
                <Animated.Text
                  entering={appear}
                  accessible={false}
                  importantForAccessibility="no"
                  style={type.struck}>
                  {struck}
                </Animated.Text>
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
                placeholderTextColor={colors.mute}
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

function PortionChip({ portion }: { portion: number }) {
  return (
    <Animated.View
      entering={appear}
      accessible
      accessibilityLabel={`Portion, ${Math.round(portion * 100) / 100} times`}
      style={{
        height: sizes.portionChip,
        paddingHorizontal: 7,
        marginRight: 5,
        borderRadius: radius.portionChip,
        backgroundColor: colors.greenSoft,
        justifyContent: 'center',
      }}>
      <Text style={type.portionChip}>{formatPortion(portion)} ×</Text>
    </Animated.View>
  );
}
