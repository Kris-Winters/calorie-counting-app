import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Line } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { formatPace, stepPace } from '@/helpers/coach';
import { formatCalories, formatWholeGrams } from '@/helpers/format';
import { colors, fonts, radius, shadows, sizes, spacing, type } from '@/theme';

import { Burger, BurgerSays } from './burger';
import { PressableScale } from './buttons';
import { Card, Dot, MACROS, MacroCapsule } from './cards';
import { Icon } from './icon';

export type Goal = { calories: number; protein: number; carbs: number; fat: number };

const CHOICE_HEIGHT = 53;
const RADIO = 20;

export function StepCount({ step, of }: { step: number; of: number }) {
  return (
    <Text style={[type.coachStep, { paddingRight: 4 }]}>
      {step} of {of}
    </Text>
  );
}

export function RoundBack({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return (
    <PressableScale
      label="Back"
      onPress={onPress}
      disabled={disabled}
      style={{
        width: sizes.pill,
        height: sizes.pill,
        borderRadius: sizes.pill / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      <Icon name="back" size={18} color={colors.ink} />
    </PressableScale>
  );
}

export function Progress({ step, of }: { step: number; of: number }) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${of}`}
      style={{ flexDirection: 'row', gap: 4, marginTop: 2, marginBottom: 20 }}>
      {Array.from({ length: of }, (_, index) => (
        <View
          key={index}
          style={{
            flex: 1,
            height: 3,
            borderRadius: 1.5,
            backgroundColor: index < step ? colors.green : colors.insetStripTrack,
          }}
        />
      ))}
    </View>
  );
}

export function Question({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text accessibilityRole="header" style={type.introTitle}>
        {title}
      </Text>
      {sub ? <Text style={[type.introText, { marginTop: 5 }]}>{sub}</Text> : null}
    </View>
  );
}

export function Radio({ on }: { on: boolean }) {
  return (
    <View
      style={{
        width: RADIO,
        height: RADIO,
        borderRadius: RADIO / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: on ? 0 : 2,
        borderColor: colors.ringNoGoal,
        backgroundColor: on ? colors.green : 'transparent',
      }}>
      {on ? <Icon name="check" size={13} color={colors.onGreen} /> : null}
    </View>
  );
}

export type Choice<T> = { value: T; label: string; about?: string; extra?: ReactNode; spoken?: string };

export function ChoiceList<T extends string>({
  choices,
  value,
  onChange,
  disabled,
}: {
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <Card style={{ overflow: 'hidden' }}>
      {choices.map((choice, index) => {
        const on = choice.value === value;
        return (
          <Pressable
            key={choice.value}
            accessibilityRole="radio"
            accessibilityLabel={[choice.label, choice.spoken ?? choice.about].filter(Boolean).join(', ')}
            accessibilityState={{ checked: on, disabled: !!disabled }}
            disabled={disabled}
            onPress={() => onChange(choice.value)}
            style={({ pressed }) => ({
              minHeight: CHOICE_HEIGHT,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingVertical: 11,
              paddingHorizontal: 14,
              borderTopWidth: index === 0 ? 0 : 1,
              borderColor: colors.track,
              backgroundColor: on ? 'rgba(224, 239, 227, 0.55)' : pressed ? colors.soft : 'transparent',
            })}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={type.coachChoice}>{choice.label}</Text>
              {choice.about ? <Text style={[type.coachChoiceAbout, { marginTop: 2 }]}>{choice.about}</Text> : null}
              {choice.extra ? <View style={{ marginTop: 6 }}>{choice.extra}</View> : null}
            </View>
            <Radio on={on} />
          </Pressable>
        );
      })}
    </Card>
  );
}

export function MacroCapsules({ goal }: { goal: Goal }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
      {MACROS.map((macro) => (
        <MacroCapsule key={macro.key} macro={macro} grams={formatWholeGrams(goal[macro.key])} />
      ))}
    </View>
  );
}

export function GoButton({
  label,
  onPress,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const ready = !disabled;
  return (
    <PressableScale label={label} onPress={onPress} disabled={disabled} busy={busy} style={{ opacity: 1 }}>
      <View
        style={{
          height: sizes.logButton,
          borderRadius: radius.logButton,
          borderCurve: 'continuous',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          backgroundColor: ready || busy ? colors.green : colors.greenPale,
          boxShadow: ready || busy ? shadows.logButton : undefined,
        }}>
        {busy ? <ActivityIndicator size="small" color={colors.onGreen} /> : null}
        <Text style={[type.logButton, ready || busy ? null : { color: colors.onGreenPale }]}>{label}</Text>
      </View>
    </PressableScale>
  );
}

export function QuietButton({
  label,
  onPress,
  tone = 'ink',
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  tone?: 'ink' | 'danger' | 'green';
  disabled?: boolean;
  busy?: boolean;
}) {
  const color = tone === 'danger' ? colors.danger : tone === 'green' ? colors.greenInk : colors.ink2;
  return (
    <PressableScale
      label={label}
      onPress={onPress}
      disabled={disabled}
      busy={busy}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
      {busy ? <ActivityIndicator size="small" color={color} /> : null}
      <Text style={[type.logButton, { color }]}>{label}</Text>
    </PressableScale>
  );
}

export function BurnCard({ expenditure, was, children }: { expenditure: number; was?: number | null; children?: ReactNode }) {
  return (
    <Card style={{ paddingVertical: 14, paddingHorizontal: 15 }}>
      <Text style={type.coachLabel}>Approx. burn</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 6 }}>
        <Text style={type.coachBig}>{formatCalories(expenditure)}</Text>
        <Text style={[type.coachUnit, { flex: 1 }]}>kcal a day</Text>
        {was != null && was !== expenditure ? <Text style={type.footnote}>was {formatCalories(was)}</Text> : null}
      </View>
      {children}
    </Card>
  );
}

export function NewGoalCard({ proposal, now }: { proposal: Goal; now: Goal | null }) {
  return (
    <Card style={{ paddingTop: 14, paddingHorizontal: 15, paddingBottom: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[type.coachLabel, { flex: 1 }]}>Your new goal</Text>
        {now ? <Text style={type.footnote}>now {formatCalories(now.calories)} kcal</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 6, marginBottom: 8 }}>
        <Text style={type.coachHuge}>{formatCalories(proposal.calories)}</Text>
        <Text style={type.coachUnit}>kcal a day</Text>
      </View>
      {MACROS.map((macro) => (
        <View
          key={macro.key}
          accessible
          accessibilityLabel={`${macro.label}, ${formatWholeGrams(proposal[macro.key])} grams${now ? `, now ${formatWholeGrams(now[macro.key])}` : ''}`}
          style={{
            height: 37,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            borderTopWidth: 1,
            borderColor: colors.track,
          }}>
          <Dot color={macro.color} size={8} />
          <Text style={[type.coachCompareName, { flex: 1, color: macro.ink }]}>{macro.label}</Text>
          {now ? (
            <Text style={[type.footnote, { marginRight: 10 }]}>now {formatWholeGrams(now[macro.key])} g</Text>
          ) : null}
          <Text style={type.coachCompareNew}>
            {formatWholeGrams(proposal[macro.key])}
            <Text style={type.coachAnswerUnit}> g</Text>
          </Text>
        </View>
      ))}
    </Card>
  );
}

const COMPARE_ROWS = [
  { key: 'calories', label: 'Calories', unit: 'kcal', color: colors.green, ink: colors.ink },
  ...MACROS.map((macro) => ({ key: macro.key, label: macro.label, unit: 'g', color: macro.color, ink: macro.ink })),
] as const;

// Wide enough for "1 815 kcal", the widest value a column holds.
const NOW_COLUMN = 82;
const NEW_COLUMN = 94;

export function CompareCard({ proposal, now }: { proposal: Goal; now: Goal | null }) {
  return (
    <Card style={{ paddingTop: 5, paddingBottom: 3, paddingHorizontal: 15 }}>
      <View style={{ height: 25, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }} />
        {now ? <Text style={[type.coachCompareHead, { width: NOW_COLUMN, textAlign: 'right' }]}>Now</Text> : null}
        {now ? <View style={{ width: 22 }} /> : null}
        <Text style={[type.coachCompareHead, { width: NEW_COLUMN, textAlign: 'right', color: colors.greenInk }]}>New</Text>
      </View>
      {COMPARE_ROWS.map((row, index) => {
        const format = row.key === 'calories' ? formatCalories : formatWholeGrams;
        return (
          <View
            key={row.key}
            accessible
            accessibilityLabel={`${row.label}, ${now ? `now ${format(now[row.key])}, ` : ''}new ${format(proposal[row.key])} ${row.unit === 'g' ? 'grams' : 'kcal'}`}
            style={{ minHeight: 37, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: colors.track }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Dot color={row.color} size={8} />
              <Text style={[type.coachCompareName, { color: row.ink }]}>{row.label}</Text>
            </View>
            {now ? (
              <>
                <Text numberOfLines={1} style={[type.coachCompareNow, { width: NOW_COLUMN, textAlign: 'right' }]}>
                  {format(now[row.key])}
                  <Text style={type.coachAnswerUnit}> {row.unit}</Text>
                </Text>
                <View style={{ width: 22, alignItems: 'center' }}>
                  <Icon name="arrowRight" size={13} color={colors.chevron} />
                </View>
              </>
            ) : null}
            <Text
              numberOfLines={1}
              style={[type.coachCompareNew, { width: NEW_COLUMN, textAlign: 'right' }, index === 0 ? { fontSize: 16.5 } : null]}>
              {format(proposal[row.key])}
              <Text style={type.coachAnswerUnit}> {row.unit}</Text>
            </Text>
          </View>
        );
      })}
    </Card>
  );
}

export function GoalStaysIntro({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 }}>
      <Burger size={50} />
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={type.introTitle}>
          Your goal stays
        </Text>
        <Text style={[type.introText, { marginTop: 3 }]}>{text}</Text>
      </View>
    </View>
  );
}

export function GoalStaysCard({ expenditure, goal }: { expenditure: number; goal: Goal }) {
  return (
    <Card style={{ paddingVertical: 14, paddingHorizontal: 15 }}>
      <Text style={type.coachLabel}>Approx. burn</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 6 }}>
        <Text style={[type.coachBig, { fontSize: 25 }]}>{formatCalories(expenditure)}</Text>
        <Text style={type.coachUnit}>kcal a day</Text>
      </View>
      <View style={{ height: 1, backgroundColor: colors.track, marginHorizontal: -15, marginTop: 12, marginBottom: 10 }} />
      <Text style={type.coachLabel}>Your goal</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 5, marginBottom: 8 }}>
        <Text style={[type.coachBig, { fontSize: 25 }]}>{formatCalories(goal.calories)}</Text>
        <Text style={type.coachUnit}>kcal a day</Text>
      </View>
      <MacroCapsules goal={goal} />
    </Card>
  );
}

const THUMB = 23;
const TRACK = 5;

export function PaceSlider({
  value,
  least,
  most,
  stop,
  onChange,
  disabled,
}: {
  value: number;
  least: number;
  most: number;
  stop: number;
  onChange: (pace: number) => void;
  disabled?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const share = (pace: number) => (most === least ? 0 : (pace - least) / (most - least));
  const usable = Math.max(0, width - THUMB);
  const left = (pace: number) => THUMB / 2 + share(pace) * usable;
  const stopped = stop < most;

  const pick = (x: number) => {
    if (usable <= 0) return;
    const raw = least + ((x - THUMB / 2) / usable) * (most - least);
    const stepped = Math.round(raw * 20) / 20;
    const next = Math.min(stop, Math.max(least, stepped));
    if (next !== value) onChange(next);
  };

  const pan = usePanGesture({
    enabled: !disabled,
    minDistance: 0,
    onActivate: (event) => {
      'worklet';
      scheduleOnRN(pick, event.x);
    },
    onUpdate: (event) => {
      'worklet';
      scheduleOnRN(pick, event.x);
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Pace"
        accessibilityValue={{ text: `${formatPace(value)} kg a week` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          const next = stepPace(value, event.nativeEvent.actionName === 'increment' ? 1 : -1);
          if (next >= least - 1e-9 && next <= stop + 1e-9) onChange(next);
        }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: 30, justifyContent: 'center' }}>
        {width > 0 ? (
          <>
            <View
              style={{
                position: 'absolute',
                left: THUMB / 2,
                width: left(stop) - THUMB / 2,
                top: (30 - TRACK) / 2,
                height: TRACK,
                borderRadius: TRACK / 2,
                backgroundColor: colors.insetStripTrack,
              }}
            />
            {stopped ? (
              <>
                <Svg
                  width={Math.max(0, width - THUMB / 2 - left(stop) - 5)}
                  height={2}
                  style={{ position: 'absolute', left: left(stop) + 5, top: 14 }}>
                  <Line x1={1} y1={1} x2="100%" y2={1} stroke={colors.ringNoGoalDashed} strokeWidth={2} strokeDasharray="0.01 5" strokeLinecap="round" />
                </Svg>
                <View
                  style={{
                    position: 'absolute',
                    left: left(stop) - 1.25,
                    top: 7,
                    width: 2.5,
                    height: 16,
                    borderRadius: 1.25,
                    backgroundColor: colors.faint,
                  }}
                />
              </>
            ) : null}
            <View
              style={{
                position: 'absolute',
                left: THUMB / 2,
                width: left(value) - THUMB / 2,
                top: (30 - TRACK) / 2,
                height: TRACK,
                borderRadius: TRACK / 2,
                backgroundColor: colors.green,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: left(value) - THUMB / 2,
                top: (30 - THUMB) / 2,
                width: THUMB,
                height: THUMB,
                borderRadius: THUMB / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.surface,
                boxShadow: '0 2px 7px rgba(60, 40, 15, 0.28), 0 0 0 1px rgba(74, 52, 24, 0.06)',
              }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green }} />
            </View>
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

export function PaceCard({
  pace,
  least,
  most,
  stop,
  expenditure,
  calories,
  onChange,
  disabled,
}: {
  pace: number;
  least: number;
  most: number;
  stop: number;
  expenditure: number | null;
  calories: number | null;
  onChange: (pace: number) => void;
  disabled?: boolean;
}) {
  const difference = expenditure !== null && calories !== null ? calories - expenditure : null;
  return (
    <Card style={{ paddingTop: 15, paddingHorizontal: 15, paddingBottom: 13 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        <Text style={[type.coachHuge, { fontSize: 36, lineHeight: 40 }]}>{formatPace(pace)}</Text>
        <Text style={[type.coachUnit, { fontSize: 15 }]}>kg a week</Text>
      </View>
      <View style={{ marginTop: 12 }}>
        <PaceSlider value={pace} least={least} most={most} stop={stop} onChange={onChange} disabled={disabled} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 }}>
        <Text style={type.coachTick}>{formatPace(least)}</Text>
        <Text style={type.coachTick}>{formatPace(most)}</Text>
      </View>
      <View style={{ height: 1, backgroundColor: colors.track, marginHorizontal: -15, marginTop: 13, marginBottom: 11 }} />
      <View style={{ minHeight: 44, justifyContent: 'center' }}>
        {calories !== null && expenditure !== null && difference !== null ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
              <Text style={[type.coachBig, { fontSize: 22, lineHeight: 26, color: colors.green }]}>
                {formatCalories(calories)}
              </Text>
              <Text style={type.coachUnit}>kcal a day</Text>
            </View>
            <Text style={[type.footnote, { marginTop: 3 }]}>
              {formatCalories(Math.abs(difference))} {difference <= 0 ? 'under' : 'over'} your {formatCalories(expenditure)}
            </Text>
          </>
        ) : (
          <ActivityIndicator color={colors.green} />
        )}
      </View>
    </Card>
  );
}

export function FastestSays() {
  return (
    <View style={{ marginTop: 12 }}>
      <BurgerSays size={46}>This is as fast as I go. Faster would leave you too little to eat.</BurgerSays>
    </View>
  );
}

const ROW = 38;
const SHOWN = 5;

export function WheelColumn({
  items,
  index,
  onChange,
  label,
  flex = 1,
}: {
  items: readonly string[];
  index: number;
  onChange: (index: number) => void;
  label: string;
  flex?: number;
}) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [centre, setCentre] = useState(index);
  const settled = useRef(index);

  useEffect(() => {
    if (settled.current !== index) {
      settled.current = index;
      setCentre(index);
      ref.current?.scrollTo({ y: index * ROW, animated: false });
    }
  }, [index]);

  const settle = (offset: number) => {
    const next = Math.max(0, Math.min(items.length - 1, Math.round(offset / ROW)));
    settled.current = next;
    setCentre(next);
    if (next !== index) onChange(next);
  };

  return (
    <View
      style={{ flex, height: ROW * SHOWN }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: items[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        const next = index + (event.nativeEvent.actionName === 'increment' ? 1 : -1);
        if (next >= 0 && next < items.length) onChange(next);
      }}>
      <ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: index * ROW }}
        contentContainerStyle={{ paddingVertical: ROW * 2 }}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const near = Math.max(0, Math.min(items.length - 1, Math.round(event.nativeEvent.contentOffset.y / ROW)));
          if (near !== centre) setCentre(near);
        }}
        onMomentumScrollEnd={(event) => settle(event.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(event) => {
          const velocity = event.nativeEvent.velocity?.y ?? 0;
          if (Math.abs(velocity) < 0.05) settle(event.nativeEvent.contentOffset.y);
        }}>
        {items.map((item, at) => {
          const distance = Math.abs(at - centre);
          return (
            <Pressable
              key={`${item}-${at}`}
              accessible={false}
              onPress={() => {
                ref.current?.scrollTo({ y: at * ROW, animated: true });
                settled.current = at;
                setCentre(at);
                if (at !== index) onChange(at);
              }}
              style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
              <Text
                style={[
                  distance === 0 ? type.coachWheelOn : type.coachWheel,
                  distance >= 2 ? { color: colors.leader, fontSize: 14 } : null,
                ]}>
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function WheelCard({ children }: { children: ReactNode }) {
  return (
    <Card style={{ paddingVertical: 3 }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 8,
          right: 8,
          top: 3 + ROW * 2,
          height: ROW,
          borderRadius: 12,
          borderCurve: 'continuous',
          backgroundColor: colors.soft,
        }}
      />
      <View style={{ flexDirection: 'row', paddingHorizontal: 8 }}>{children}</View>
    </Card>
  );
}

const CARET_ROOM = 6;

export function BigNumberField({
  text,
  onChangeText,
  unit,
  label,
  placeholder,
  decimal,
  onSubmit,
  editable = true,
}: {
  text: string;
  onChangeText: (text: string) => void;
  unit: string;
  label: string;
  placeholder: string;
  decimal?: boolean;
  onSubmit?: () => void;
  editable?: boolean;
}) {
  const [textWidth, setTextWidth] = useState(0);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Pressable accessible={false} onPress={() => input.current?.focus()} style={{ alignItems: 'center', paddingTop: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onLayout={(event) => setTextWidth(Math.ceil(event.nativeEvent.layout.width))}
          style={[type.weightInput, { position: 'absolute', opacity: 0 }]}>
          {text === '' ? placeholder : text}
        </Text>
        <TextInput
          ref={input}
          accessibilityLabel={label}
          value={text}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.microNone}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          autoFocus
          editable={editable}
          selectionColor={colors.green}
          cursorColor={colors.green}
          style={[
            type.weightInput,
            {
              width: textWidth + CARET_ROOM,
              padding: 0,
              textAlign: 'right',
              includeFontPadding: false,
              fontFamily: fonts.display,
            },
          ]}
        />
        <Text style={[type.weightInputUnit, { marginLeft: 6 }]}>{unit}</Text>
      </View>
      <View style={{ width: sizes.weightUnderline, height: 2.5, marginTop: 6, borderRadius: 2, backgroundColor: colors.green }} />
    </Pressable>
  );
}
