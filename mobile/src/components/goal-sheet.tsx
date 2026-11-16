import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Nutrition } from '@/domain/shared/Nutrition';
import { errorMessage } from '@/helpers/error-message';
import { addDays, formatCalories, formatWholeGrams, formatNumberInput, parseNumberInput, startOfDay } from '@/helpers/format';
import { macroCalories } from '@/helpers/macro-split';
import { goalService } from '@/setup/goal-service';
import { colors, fonts, motion, sizes, spacing, type } from '@/theme';
import { useLoader } from '@/helpers/use-loader';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, Dot, ErrorText, MACROS, SectionLabel } from './cards';
import { KcalMark } from './icon';
import { ErrorState, LoadingState } from './screen-state';
import { Sheet, SheetHeader } from './sheet';

type Key = 'calories' | 'protein' | 'carbs' | 'fat';
type Fields = Record<Key, string>;
type Input = ComponentRef<typeof TextInput>;
type Row = { key: Key; label: string; unit: 'kcal' | 'g'; marker: ReactNode; widest: string };

const EMPTY: Fields = { calories: '', protein: '', carbs: '', fat: '' };
const MAX_LENGTH = 6;
const UNDERLINE = 2;
const PLACEHOLDER = '–';
const VALUE_MIN_WIDTH = 28;
const MARKER_WIDTH = 18;
const ROW_GAP = 10;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const ROWS: readonly Row[] = [
  { key: 'calories', label: 'Calories', unit: 'kcal', marker: <KcalMark size={MARKER_WIDTH} />, widest: '99 999' },
  ...MACROS.map((macro) => ({
    key: macro.key,
    label: macro.label,
    unit: 'g' as const,
    widest: '9'.repeat(MAX_LENGTH),
    marker: (
      <View style={{ marginHorizontal: spacing.xs }}>
        <Dot color={macro.color} size={9} />
      </View>
    ),
  })),
];

function Unseen({
  children,
  style,
  onLayout,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  return (
    <Text
      accessible={false}
      importantForAccessibility="no"
      onLayout={onLayout}
      style={[type.value, { fontFamily: fonts.bold, opacity: 0 }, style]}>
      {children}
    </Text>
  );
}

function shortDate(day: Date): string {
  return `${WEEKDAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
}

function groupCalories(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 5);
  return digits === '' ? '' : formatCalories(Number(digits));
}

function readNumber(text: string): number | null {
  const compact = text.replace(/\s/g, '');
  if (compact === '') return null;
  try {
    const value = parseNumberInput(compact, 'Value');
    return value >= 0 ? value : null;
  } catch {
    return null;
  }
}

function shownValue(goal: Nutrition, key: Key): number {
  return key === 'calories' ? goal.calories : Number(formatNumberInput(goal[key]));
}

function wasLabel(goal: Nutrition, key: Key): string {
  return key === 'calories' ? formatCalories(goal.calories) : formatWholeGrams(goal[key]);
}

function initialFields(goal: Nutrition): Fields {
  return {
    calories: formatCalories(goal.calories),
    protein: formatNumberInput(goal.protein),
    carbs: formatNumberInput(goal.carbs),
    fat: formatNumberInput(goal.fat),
  };
}

function caloriesOfMacros(fields: Fields): number {
  const grams = (key: Key) => readNumber(fields[key]) ?? 0;
  return macroCalories({ protein: grams('protein'), carbs: grams('carbs'), fat: grams('fat') });
}

function readTarget(fields: Fields): { target: Nutrition | null; zeros: readonly Row[] } {
  const read = (key: Key) => readNumber(fields[key]);
  const zeros = ROWS.filter((row) => read(row.key) === 0);
  const calories = read('calories');
  const protein = read('protein');
  const carbs = read('carbs');
  const fat = read('fat');
  if (calories === null || protein === null || carbs === null || fat === null || zeros.length > 0) {
    return { target: null, zeros };
  }
  return { target: new Nutrition(calories, protein, carbs, fat), zeros };
}

function listOf(labels: readonly string[]): string {
  return labels.length < 2 ? labels.join('') : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

function zeroHint(zeros: readonly Row[]): string | null {
  if (zeros.length === 0) return null;
  const labels = zeros.map((row, index) => (index === 0 ? row.label : row.label.toLowerCase()));
  return `${listOf(labels)} can't be 0 in a goal.`;
}

export function GoalSheet({ onChanged, onClosed }: { onChanged: () => void; onClosed: () => void }) {
  const loaded = useLoader('goal-of-today', () => goalService.goalOfDay(new Date()));
  const current = loaded.data;
  const [fields, setFields] = useState<Fields | null>(null);
  const [focused, setFocused] = useState<Key | null>(null);
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [closing, setClosing] = useState(false);
  const [slow, setSlow] = useState(false);
  const [inputWidths, setInputWidths] = useState<Partial<Record<Key, number>>>({});
  const inputs = useRef<Partial<Record<Key, Input | null>>>({});

  if (fields === null && current !== undefined) {
    setFields(current === null ? EMPTY : initialFields(current));
  }

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), motion.sheetOpen);
    return () => clearTimeout(timer);
  }, []);

  const today = startOfDay(new Date());
  const yesterday = shortDate(addDays(today, -1));
  const { target, zeros } = fields ? readTarget(fields) : { target: null, zeros: [] };
  const hint = zeroHint(zeros.filter((row) => row.key !== focused));
  const fromMacros = fields ? caloriesOfMacros(fields) : 0;
  const changed = (goal: Nutrition | null, key: Key) =>
    goal !== null && fields !== null && readNumber(fields[key]) !== shownValue(goal, key);
  const canSave =
    target !== null && current !== undefined && (current === null || ROWS.some((row) => changed(current, row.key)));

  const close = () => {
    Keyboard.dismiss();
    setClosing(true);
  };

  const run = async (kind: 'save' | 'remove', action: () => Promise<void>) => {
    if (busy || closing) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
      onChanged();
      close();
    } catch (failure) {
      setError(errorMessage(failure));
      if (kind === 'remove') setConfirming(false);
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run('save', () => {
      if (target === null) throw new Error('Fill in all four numbers, each more than 0.');
      return goalService.setGoal(target);
    });

  const change = (key: Key) => (text: string) => {
    setFields((previous) => previous && { ...previous, [key]: key === 'calories' ? groupCalories(text) : text });
  };

  return (
    <Sheet
      closing={closing}
      locked={busy !== null}
      onRequestClose={close}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={<PillButton label="Cancel" onPress={close} disabled={busy !== null} />}
          title="Daily goal"
          right={
            <PillButton
              label="Save"
              variant="go"
              onPress={save}
              busy={busy === 'save'}
              disabled={!canSave || busy === 'remove'}
            />
          }
        />
      }>
      {fields === null || current === undefined ? (
        loaded.error ? (
          <ErrorState title="I couldn't find your goal." message={loaded.error} onRetry={loaded.reload} />
        ) : slow ? (
          <LoadingState label="Finding your goal…" />
        ) : null
      ) : (
        <Animated.View entering={FadeIn.duration(motion.fade)} style={{ flex: 1 }}>
          <SheetIntro
            title={current === null ? "Let's set your first goal" : 'What are we aiming for?'}
            text={
              current === null ? 'It counts from today. Earlier days stay as they were.' : 'A change counts from today.'
            }
          />
          <Card>
            {ROWS.map((row, index) => {
              const next = ROWS[index + 1]?.key;
              const was = current !== null && changed(current, row.key) ? wasLabel(current, row.key) : null;
              const isFocused = focused === row.key;
              const inputWidth = inputWidths[row.key];
              return (
                <Pressable
                  key={row.key}
                  accessible={false}
                  onPress={() => inputs.current[row.key]?.focus()}
                  style={{
                    paddingHorizontal: spacing.md,
                    borderBottomWidth: index < ROWS.length - 1 ? 1 : 0,
                    borderColor: colors.track,
                  }}>
                  <Unseen
                    style={{ position: 'absolute', paddingLeft: spacing.xs }}
                    onLayout={(event) => {
                      const width = event.nativeEvent.layout.width;
                      setInputWidths((widths) => (widths[row.key] === width ? widths : { ...widths, [row.key]: width }));
                    }}>
                    {row.widest}
                  </Unseen>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: ROW_GAP, minHeight: sizes.touch }}>
                    {row.marker}
                    <Text style={[type.bodyMedium, { flex: 1, color: colors.ink2 }]}>{row.label}</Text>
                    {was !== null ? (
                      <Animated.Text
                        entering={FadeIn.duration(motion.fade)}
                        exiting={FadeOut.duration(motion.fade)}
                        style={[type.smallLabel, { marginRight: -spacing.xxs }]}>
                        was {was}
                      </Animated.Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={{
                          paddingHorizontal: 1,
                          paddingTop: UNDERLINE + 1,
                          paddingBottom: 1,
                          borderBottomWidth: UNDERLINE,
                          borderColor: isFocused ? colors.green : 'transparent',
                        }}>
                        <Unseen style={{ minWidth: VALUE_MIN_WIDTH }}>{fields[row.key] || PLACEHOLDER}</Unseen>
                        <TextInput
                          ref={(input) => {
                            inputs.current[row.key] = input;
                          }}
                          value={fields[row.key]}
                          onChangeText={change(row.key)}
                          onFocus={() => setFocused(row.key)}
                          onBlur={() => setFocused((key) => (key === row.key ? null : key))}
                          keyboardType={row.key === 'calories' ? 'number-pad' : 'decimal-pad'}
                          maxLength={MAX_LENGTH}
                          returnKeyType={next ? 'next' : 'done'}
                          submitBehavior={next ? 'submit' : 'blurAndSubmit'}
                          onSubmitEditing={() => (next ? inputs.current[next]?.focus() : undefined)}
                          autoFocus={current === null && row.key === 'calories'}
                          placeholder={PLACEHOLDER}
                          placeholderTextColor={colors.chevron}
                          selectTextOnFocus
                          editable={busy === null}
                          accessibilityLabel={`${row.label} goal in ${row.unit === 'g' ? 'grams' : 'kcal'}${was !== null ? `, was ${was}` : ''}`}
                          cursorColor={colors.green}
                          selectionColor={colors.greenSoft}
                          selectionHandleColor={colors.green}
                          style={[
                            type.value,
                            {
                              position: 'absolute',
                              top: UNDERLINE + 1,
                              bottom: 1,
                              right: 1,
                              ...(inputWidth === undefined ? { left: 1 } : { width: inputWidth }),
                              padding: 0,
                              textAlign: 'right',
                              fontFamily: fonts.bold,
                              color: isFocused ? colors.green : colors.ink,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[type.valueMute, { marginLeft: 5 }]}>{row.unit}</Text>
                    </View>
                  </View>
                  {row.key === 'calories' && fromMacros > 0 ? (
                    <Animated.Text
                      entering={FadeIn.duration(motion.fade)}
                      exiting={FadeOut.duration(motion.fade)}
                      accessibilityLabel={`Macros add up to ${fromMacros} kcal`}
                      style={[type.meta, { marginLeft: MARKER_WIDTH + ROW_GAP, marginTop: -spacing.sm, paddingBottom: spacing.sm }]}>
                      Macros add up to {formatCalories(fromMacros)} kcal
                    </Animated.Text>
                  ) : null}
                </Pressable>
              );
            })}
          </Card>
          {hint !== null ? <ErrorText message={hint} /> : null}
          <SectionLabel>When</SectionLabel>
          <Card>
            <View
              accessible
              accessibilityLabel={`Counts from today, ${shortDate(today)}`}
              style={{ minHeight: sizes.touch, flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md }}>
              <Text style={[type.bodyMedium, { flex: 1, color: colors.ink2 }]}>Counts from</Text>
              <Text style={type.value}>Today</Text>
              <Text style={[type.valueMute, { marginLeft: 5 }]}>{shortDate(today)}</Text>
            </View>
          </Card>
          {current !== null && !confirming ? (
            <Text style={[type.footnote, { marginTop: spacing.sm, marginHorizontal: 6 }]}>
              {yesterday} and earlier keep the goal they had. Only today and later change.
            </Text>
          ) : null}
          {error ? <ErrorText message={error} /> : null}
          <View style={{ flex: 1, minHeight: spacing.lg }} />
          {current === null ? null : confirming ? (
            <Card style={{ paddingTop: 14, paddingHorizontal: spacing.md, paddingBottom: spacing.sm }}>
              <Text accessibilityRole="header" style={type.label}>
                Remove the goal from today?
              </Text>
              <Text style={[type.bodyMute, { marginTop: spacing.xs }]}>
                Today and later have no goal. {yesterday} and earlier keep the goal they had.
              </Text>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, marginTop: spacing.xs }}>
                <TextButton label="Keep it" onPress={() => setConfirming(false)} disabled={busy !== null} />
                <TextButton
                  label="Remove"
                  tone="danger"
                  onPress={() => run('remove', () => goalService.removeGoal())}
                  busy={busy === 'remove'}
                  disabled={busy === 'save'}
                />
              </View>
            </Card>
          ) : (
            <TextButton
              label="Remove goal"
              tone="danger"
              align="center"
              onPress={() => setConfirming(true)}
              disabled={busy !== null}
            />
          )}
        </Animated.View>
      )}
    </Sheet>
  );
}
