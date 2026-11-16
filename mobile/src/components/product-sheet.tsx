import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

import type { Meal } from '@/domain/meal/Meal';
import type { Barcode } from '@/domain/product/Barcode';
import { Product } from '@/domain/product/Product';
import { Unit } from '@/domain/product/Unit';
import type { ItemDraft } from '@/domain/shared/ItemDraft';
import { MICRONUTRIENT_KEYS, type MicronutrientKey } from '@/domain/shared/Micronutrients';
import type { Nutrition } from '@/domain/shared/Nutrition';
import { eatenAtFor } from '@/helpers/eaten-at';
import { errorMessage } from '@/helpers/error-message';
import { formatAmountInput, formatCalories, formatWholeGrams, formatTime, parseNumberInput } from '@/helpers/format';
import { mealService } from '@/setup/meal-service';
import { productService } from '@/setup/product-service';
import { colors, fonts, radius, shadows, sizes, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, PressableScale } from './buttons';
import { Card, Dash, ErrorText, MacroCapsule, MACROS, SectionLabel } from './cards';
import { Icon } from './icon';
import {
  type Fields,
  initialMicros,
  type MicroFields,
  NUMBER_KEYS,
  type NumberKey,
  readableMicros,
  readMicros,
  readNutrition,
} from './item-sheet';
import { type MicroAmount, MoreNutrients } from './more-nutrients';
import { Sheet, SheetHeader } from './sheet';

export type ProductSource = 'found' | 'label' | 'typed';

type Input = ComponentRef<typeof TextInput>;

const COPY: Record<ProductSource, { header: string; title: string; text: string }> = {
  found: { header: 'Scanned', title: 'Found it!', text: "Say how much, and it's in." },
  label: { header: 'From the label', title: 'Read it!', text: 'Check my numbers. I can misread.' },
  typed: { header: 'Type it in', title: 'Copy it from the label', text: 'Per 100 g, or per 100 ml for a drink.' },
};

function unitSymbol(unit: Unit): string {
  return unit === Unit.GRAM ? 'g' : 'ml';
}

function initialFields(product: Product | null): Fields {
  if (product === null) return { name: '', calories: '', protein: '', carbs: '', fat: '' };
  const { calories, protein, carbs, fat } = product.per100;
  return {
    name: product.name,
    calories: String(calories),
    protein: formatAmountInput(protein),
    carbs: formatAmountInput(carbs),
    fat: formatAmountInput(fat),
  };
}

function initialAmount(product: Product | null): string {
  if (product === null) return '';
  return formatAmountInput(product.servingSize ?? 100);
}

function previewDraft(
  barcode: Barcode,
  fields: Fields,
  micros: MicroFields,
  unit: Unit,
  servingSize: number | null,
  amount: string,
): ItemDraft | null {
  if (NUMBER_KEYS.some((key) => fields[key].trim() === '')) return null;
  try {
    const per100 = readNutrition(fields, readableMicros(micros));
    const product = new Product(barcode, fields.name.trim() === '' ? 'item' : fields.name, per100, unit, servingSize);
    return product.draftFor(parseNumberInput(amount, 'The amount'));
  } catch {
    return null;
  }
}

export function ProductSheet({
  source,
  barcode,
  product,
  day,
  time,
  logsTo,
  onLogged,
  onCancel,
}: {
  source: ProductSource;
  barcode: Barcode;
  product: Product | null;
  day: Date;
  time: Date | null;
  logsTo?: string;
  onLogged: (meal: Meal, name: string) => void;
  onCancel: () => void;
}) {
  const [fields, setFields] = useState<Fields>(() => initialFields(product));
  const [micros, setMicros] = useState<MicroFields>(() => initialMicros(product?.per100));
  const [unit, setUnit] = useState<Unit>(product?.unit ?? Unit.GRAM);
  const [amount, setAmount] = useState(() => initialAmount(product));
  const [amountFocused, setAmountFocused] = useState(false);
  const [microsOpen, setMicrosOpen] = useState(false);
  const [editingMicro, setEditingMicro] = useState<MicronutrientKey | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const inputs = useRef<Partial<Record<NumberKey, Input | null>>>({});
  const amountInput = useRef<Input>(null);

  useEffect(() => {
    if (time !== null) return;
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, [time]);

  const copy = COPY[source];
  const symbol = unitSymbol(unit);
  const servingSize = product !== null && unit === product.unit ? product.servingSize : null;
  const draft = previewDraft(barcode, fields, micros, unit, servingSize, amount);
  const ready = fields.name.trim() !== '' && draft !== null;

  const microAmounts = {} as Record<MicronutrientKey, MicroAmount>;
  for (const key of MICRONUTRIENT_KEYS) microAmounts[key] = { shown: micros[key], struck: null };

  const change = (key: keyof Fields) => (text: string) => setFields((current) => ({ ...current, [key]: text }));

  const log = async () => {
    if (!ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      const per100 = readNutrition(fields, readMicros(micros));
      const saved = await productService.saveProduct(barcode, fields.name, per100, unit, servingSize);
      const item = saved.draftFor(parseNumberInput(amount, 'The amount'));
      const meal = await mealService.logMeal(eatenAtFor(day, time, new Date()), [item]);
      onLogged(meal, saved.name);
    } catch (failure) {
      setError(errorMessage(failure));
      setSaving(false);
    }
  };

  const at = time ?? now;
  const where = logsTo === undefined ? 'today' : logsTo;
  const quick = [
    ...(servingSize !== null && servingSize !== 100
      ? [{ value: servingSize, label: '1 serving', spoken: `One serving, ${formatAmountInput(servingSize)} ${symbol}` }]
      : []),
    { value: 100, label: '100', spoken: `100 ${symbol}` },
  ];
  const typedAmount = (() => {
    try {
      return parseNumberInput(amount, 'The amount');
    } catch {
      return null;
    }
  })();

  return (
    <Sheet
      closing={closing}
      locked={saving}
      onRequestClose={() => setClosing(true)}
      onClosed={onCancel}
      header={
        <SheetHeader
          left={<PillButton label="Cancel" onPress={() => setClosing(true)} disabled={saving} />}
          title={copy.header}
        />
      }>
      <SheetIntro title={copy.title} text={copy.text} />
      <Card style={{ paddingTop: 11, paddingBottom: 12, paddingHorizontal: spacing.md }}>
        <Text style={[type.smallLabel, { marginBottom: 3 }]}>Name</Text>
        <TextInput
          value={fields.name}
          onChangeText={change('name')}
          placeholder="Oat cookies"
          placeholderTextColor={colors.placeholder}
          autoCapitalize="sentences"
          autoFocus={source === 'typed'}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => inputs.current.calories?.focus()}
          editable={!saving}
          accessibilityLabel="Name"
          cursorColor={colors.green}
          selectionColor={colors.greenSoft}
          selectionHandleColor={colors.green}
          style={[type.bodyMedium, { fontFamily: fonts.semibold, fontSize: 15, padding: 0 }]}
        />
      </Card>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: spacing.md,
          marginBottom: spacing.sm,
          marginHorizontal: 6,
          minHeight: sizes.unitSwitch,
        }}>
        <Text accessibilityRole="header" style={type.section}>
          Per 100 {symbol}
        </Text>
        {source === 'typed' ? (
          <UnitSwitch unit={unit} onChange={setUnit} disabled={saving} />
        ) : source === 'label' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Icon name="sparkle" size={13} color={colors.green} />
            <Text style={type.fieldHintOn}>Read from your photo</Text>
          </View>
        ) : (
          <Text style={type.fieldHint}>Tap one to fix it</Text>
        )}
      </View>
      <Card>
        <View style={{ flexDirection: 'row', marginHorizontal: 6 }}>
          {NUMBER_KEYS.map((key, index) => {
            const macro = MACROS.find((item) => item.key === key);
            const next = NUMBER_KEYS[index + 1];
            return (
              <Per100Cell
                key={key}
                first={index === 0}
                label={macro ? macro.label : 'Calories'}
                marker={<Dash color={macro ? macro.color : colors.green} />}
                unit={macro ? 'g' : 'kcal'}
                value={fields[key]}
                onChange={change(key)}
                decimals={macro !== undefined}
                inputRef={(input) => {
                  inputs.current[key] = input;
                }}
                onNext={next ? () => inputs.current[next]?.focus() : () => amountInput.current?.focus()}
                disabled={saving}
                spokenUnit={`${macro ? 'grams' : 'kcal'} per 100 ${symbol}`}
              />
            );
          })}
        </View>
        <View style={{ borderTopWidth: 1, borderColor: colors.line }}>
          <MoreNutrients
            open={microsOpen}
            onToggle={() => {
              setEditingMicro(null);
              setMicrosOpen((current) => !current);
            }}
            amounts={microAmounts}
            portion={1}
            editing={editingMicro}
            onEdit={setEditingMicro}
            onDone={(key) => setEditingMicro((current) => (current === key ? null : current))}
            onChange={(key) => (text) => setMicros((current) => ({ ...current, [key]: text }))}
            onClear={(key) => setMicros((current) => ({ ...current, [key]: '' }))}
            disabled={saving}
          />
        </View>
      </Card>
      <SectionLabel>How much</SectionLabel>
      <Card style={{ paddingTop: spacing.sm, paddingHorizontal: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable
            accessible={false}
            onPress={() => amountInput.current?.focus()}
            style={{
              flex: 1,
              height: sizes.amountField,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 12,
              borderRadius: radius.amountField,
              borderCurve: 'continuous',
              backgroundColor: amountFocused ? colors.surface : colors.soft,
              boxShadow: amountFocused ? shadows.fieldOn : shadows.field,
            }}>
            <TextInput
              ref={amountInput}
              value={amount}
              onChangeText={setAmount}
              onFocus={() => setAmountFocused(true)}
              onBlur={() => setAmountFocused(false)}
              keyboardType="decimal-pad"
              returnKeyType="done"
              placeholder="0"
              placeholderTextColor={colors.placeholder}
              selectTextOnFocus
              editable={!saving}
              accessibilityLabel={`How much, in ${unit === Unit.GRAM ? 'grams' : 'millilitres'}`}
              cursorColor={colors.green}
              selectionColor={colors.greenSoft}
              selectionHandleColor={colors.green}
              style={[type.amountValue, { minWidth: 24, padding: 0 }]}
            />
            <Text style={[type.amountUnit, { marginLeft: spacing.xs }]}>{symbol}</Text>
          </Pressable>
          {quick.map((choice) => (
            <QuickChoice
              key={choice.label}
              label={choice.label}
              unit={choice.value === 100 ? symbol : `${formatAmountInput(choice.value)} ${symbol}`}
              spoken={choice.spoken}
              selected={typedAmount === choice.value}
              disabled={saving}
              onPress={() => setAmount(formatAmountInput(choice.value))}
            />
          ))}
        </View>
        <AmountTotals nutrition={draft?.nutrition ?? null} />
      </Card>
      {error ? <ErrorText message={error} /> : null}
      <View style={{ flex: 1, minHeight: spacing.lg }} />
      <Text numberOfLines={1} style={[type.logsAs, { textAlign: 'center', marginBottom: spacing.sm, opacity: ready ? 1 : 0 }]}>
        Logs as <Text style={type.logsAsName}>{draft?.name ?? ' '}</Text>
      </Text>
      <LogButton
        label={`Add to ${where}`}
        time={formatTime(at)}
        ready={ready}
        busy={saving}
        onPress={log}
      />
    </Sheet>
  );
}

function Per100Cell({
  first,
  label,
  marker,
  unit,
  value,
  onChange,
  decimals,
  inputRef,
  onNext,
  disabled,
  spokenUnit,
}: {
  first: boolean;
  label: string;
  marker: ReactNode;
  unit: string;
  value: string;
  onChange: (text: string) => void;
  decimals: boolean;
  inputRef: (input: Input | null) => void;
  onNext: () => void;
  disabled: boolean;
  spokenUnit: string;
}) {
  const own = useRef<Input | null>(null);
  return (
    <Pressable
      accessible={false}
      onPress={() => own.current?.focus()}
      style={{
        flex: first ? 1.2 : 1,
        minWidth: 0,
        paddingTop: 10,
        paddingBottom: 9,
        paddingLeft: 8,
        paddingRight: spacing.xs,
        borderLeftWidth: first ? 0 : 1,
        borderColor: colors.line,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {marker}
        <Text numberOfLines={1} style={type.per100Label}>
          {label}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 3 }}>
        <TextInput
          ref={(input) => {
            own.current = input;
            inputRef(input);
          }}
          value={value}
          onChangeText={onChange}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={onNext}
          placeholder="–"
          placeholderTextColor={colors.microNone}
          selectTextOnFocus
          editable={!disabled}
          accessibilityLabel={`${label} in ${spokenUnit}`}
          cursorColor={colors.green}
          selectionColor={colors.greenSoft}
          selectionHandleColor={colors.green}
          style={[type.per100Value, { fontFamily: fonts.bold, flexShrink: 1, minWidth: 14, padding: 0, margin: 0 }]}
        />
        <Text style={[type.per100Unit, { marginLeft: 2 }]}>{unit}</Text>
      </View>
    </Pressable>
  );
}

function UnitSwitch({ unit, onChange, disabled }: { unit: Unit; onChange: (unit: Unit) => void; disabled: boolean }) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Measured in"
      style={{
        flexDirection: 'row',
        padding: 2,
        borderRadius: radius.full,
        backgroundColor: colors.soft,
        boxShadow: shadows.field,
      }}>
      {[Unit.GRAM, Unit.MILLILITRE].map((choice) => {
        const selected = choice === unit;
        return (
          <Pressable
            key={choice}
            accessibilityRole="radio"
            accessibilityLabel={choice === Unit.GRAM ? 'Grams' : 'Millilitres'}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(choice)}
            hitSlop={{ top: 8, bottom: 8 }}
            style={{
              height: sizes.unitSwitch - 4,
              minWidth: 40,
              paddingHorizontal: 10,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.full,
              backgroundColor: selected ? colors.surface : 'transparent',
              boxShadow: selected ? shadows.goalSwitchOn : undefined,
            }}>
            <Text style={selected ? type.goalSwitchOn : type.goalSwitch}>{unitSymbol(choice)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function QuickChoice({
  label,
  unit,
  spoken,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  unit: string;
  spoken: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale label={selected ? `${spoken}, chosen` : spoken} onPress={onPress} disabled={disabled}>
      <View
        style={{
          height: sizes.amountField,
          paddingHorizontal: 11,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.amountField,
          borderCurve: 'continuous',
          backgroundColor: selected ? colors.greenSoft : colors.quickChoice,
          boxShadow: selected ? shadows.quickChoiceOn : shadows.quickChoice,
        }}>
        <Text style={[type.quickChoice, selected ? { color: colors.greenInk } : null]}>{label}</Text>
        <Text style={[type.quickChoiceUnit, { marginTop: 2 }, selected ? { color: colors.goalChipChevron } : null]}>
          {unit}
        </Text>
      </View>
    </PressableScale>
  );
}

function AmountTotals({ nutrition }: { nutrition: Nutrition | null }) {
  return (
    <View
      accessible
      accessibilityLabel={
        nutrition === null
          ? 'Type the numbers and the amount'
          : `${formatCalories(nutrition.calories)} kcal, ${MACROS.map((macro) => `${macro.label.toLowerCase()} ${formatWholeGrams(nutrition[macro.key])} g`).join(', ')}`
      }
      style={{
        height: sizes.totals,
        marginTop: spacing.sm,
        marginHorizontal: -spacing.sm,
        paddingHorizontal: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderTopWidth: 1,
        borderColor: colors.line,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
        <Text style={[type.amountKcal, { color: nutrition === null ? colors.faint : colors.ink2 }]}>
          {nutrition === null ? '–' : formatCalories(nutrition.calories)}
        </Text>
        <Text style={type.tileUnit}>kcal</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' }}>
        {MACROS.map((macro, index) =>
          nutrition === null ? (
            <EmptyCapsule key={macro.key} macro={macro} last={index === MACROS.length - 1} />
          ) : (
            <MacroCapsule key={macro.key} macro={macro} grams={formatWholeGrams(nutrition[macro.key])} />
          ),
        )}
      </View>
    </View>
  );
}

function EmptyCapsule({ macro, last }: { macro: (typeof MACROS)[number]; last: boolean }) {
  return (
    <View
      style={{
        height: sizes.capsule,
        paddingHorizontal: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        borderRadius: sizes.capsule / 2,
        backgroundColor: macro.tint,
      }}>
      <Text style={[type.capsuleLetter, { color: macro.ink }]}>{macro.letter}</Text>
      <Text style={type.capsule}>{last ? '– g' : '–'}</Text>
    </View>
  );
}

function LogButton({
  label,
  time,
  ready,
  busy,
  onPress,
}: {
  label: string;
  time: string;
  ready: boolean;
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      label={`${label} at ${time}`}
      onPress={onPress}
      busy={busy}
      disabled={!ready && !busy}
      style={{ opacity: 1 }}>
      <View
        style={{
          height: sizes.logButton,
          borderRadius: radius.logButton,
          borderCurve: 'continuous',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.md,
          backgroundColor: ready || busy ? colors.green : colors.track,
          boxShadow: ready || busy ? shadows.logButton : undefined,
        }}>
        {busy ? <ActivityIndicator size="small" color={colors.onGreen} /> : null}
        <Text numberOfLines={1} style={[type.logButton, ready || busy ? null : { color: colors.mute }]}>
          {label}{' '}
          <Text style={[type.logButtonTime, ready || busy ? null : { color: colors.mute }]}>· {time}</Text>
        </Text>
      </View>
    </PressableScale>
  );
}
