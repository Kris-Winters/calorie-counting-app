import { useEffect, useRef, useState } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, FadeIn, ReduceMotion } from 'react-native-reanimated';

import { formatPortion } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Card } from './cards';

const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);
const SMALLEST = 0.1;
const LARGEST = 10;
const HOLD_DELAY = 400;
const HOLD_REPEAT = 90;
const EPSILON = 1e-6;

const CHOICES = [
  { value: 0.5, label: '½', spoken: 'Half' },
  { value: 1, label: '1', spoken: 'One', caption: 'as written' },
  { value: 1.5, label: '1½', spoken: 'One and a half' },
  { value: 2, label: '2', spoken: 'Two' },
] as const;

function stepUp(portion: number): number {
  return Math.min(LARGEST, (Math.floor(portion * 10 + EPSILON) + 1) / 10);
}

function stepDown(portion: number): number {
  return Math.max(SMALLEST, (Math.ceil(portion * 10 - EPSILON) - 1) / 10);
}

function fineTuneValue(portion: number): string {
  const hundredths = Math.round(portion * 100);
  return hundredths % 10 === 0 ? (hundredths / 100).toFixed(1) : (hundredths / 100).toFixed(2);
}

type PortionRowProps = {
  portion: number;
  onChange: (portion: number) => void;
  disabled?: boolean;
  hint?: string;
};

export function PortionRow({ portion, onChange, disabled, hint }: PortionRowProps) {
  const value = fineTuneValue(portion);
  return (
    <Card style={{ padding: 6 }}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Portion"
        style={{
          flexDirection: 'row',
          gap: spacing.xs,
          padding: spacing.xs,
          borderRadius: radius.portionTrack,
          borderCurve: 'continuous',
          backgroundColor: colors.soft,
          boxShadow: shadows.field,
        }}>
        {CHOICES.map((choice) => (
          <Choice
            key={choice.value}
            label={choice.label}
            spoken={choice.spoken}
            caption={'caption' in choice ? choice.caption : undefined}
            selected={Math.abs(portion - choice.value) < EPSILON}
            disabled={disabled}
            hint={hint}
            onPress={() => onChange(choice.value)}
          />
        ))}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingTop: spacing.sm,
          paddingRight: spacing.xs,
          paddingBottom: spacing.xxs,
          paddingLeft: 10,
        }}>
        <Text style={[type.portionFineTune, { flex: 1 }]}>Fine-tune</Text>
        <StepButton
          glyph="−"
          label="Less"
          portion={portion}
          step={stepDown}
          onChange={onChange}
          disabled={disabled || portion <= SMALLEST + EPSILON}
          hint={hint}
        />
        <Text
          accessibilityLabel={`${value} times`}
          accessibilityLiveRegion="polite"
          style={[type.portionValue, { minWidth: 56, textAlign: 'center' }]}>
          {value} ×
        </Text>
        <StepButton
          glyph="+"
          label="More"
          portion={portion}
          step={stepUp}
          onChange={onChange}
          disabled={disabled || portion >= LARGEST - EPSILON}
          hint={hint}
        />
      </View>
    </Card>
  );
}

function Choice({
  label,
  spoken,
  caption,
  selected,
  disabled,
  hint,
  onPress,
}: {
  label: string;
  spoken: string;
  caption?: string;
  selected: boolean;
  disabled?: boolean;
  hint?: string;
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={spoken}
      accessibilityHint={hint ?? (caption ? 'The portion as written' : undefined)}
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      pressRetentionOffset={16}
      style={{ flex: 1 }}>
      <Animated.View
        style={{
          height: sizes.portionChoice,
          borderRadius: radius.portionChoice,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? colors.surface : pressed ? colors.portionChoicePressed : 'transparent',
          boxShadow: selected ? shadows.portionChoice : undefined,
          transform: [{ scale: pressed ? 0.95 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: motion.press,
          transitionTimingFunction: PRESS_EASING,
          opacity: disabled ? 0.45 : 1,
        }}>
        <Text style={[type.portionChoice, selected && { color: colors.green }]}>{label}</Text>
        {caption ? (
          <Text style={[type.portionCaption, { marginTop: 1 }, selected && { color: colors.portionCaptionOn }]}>
            {caption}
          </Text>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

function StepButton({
  glyph,
  label,
  portion,
  step,
  onChange,
  disabled,
  hint,
}: {
  glyph: string;
  label: string;
  portion: number;
  step: (portion: number) => number;
  onChange: (portion: number) => void;
  disabled?: boolean;
  hint?: string;
}) {
  const [pressed, setPressed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => stop, []);

  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  const startHold = () => {
    held.current = false;
    let current = portion;
    const repeat = () => {
      const next = step(current);
      if (next === current) return;
      held.current = true;
      current = next;
      onChange(next);
      timer.current = setTimeout(repeat, HOLD_REPEAT);
    };
    timer.current = setTimeout(repeat, HOLD_DELAY);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        if (!held.current) onChange(step(portion));
      }}
      onPressIn={() => {
        setPressed(true);
        startHold();
      }}
      onPressOut={() => {
        setPressed(false);
        stop();
      }}
      hitSlop={4}
      pressRetentionOffset={16}>
      <Animated.View
        style={{
          width: sizes.portionStep,
          height: sizes.portionStep,
          borderRadius: radius.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed && !disabled ? colors.divider : colors.soft,
          boxShadow: shadows.field,
          transform: [{ scale: pressed && !disabled ? 0.92 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: motion.press,
          transitionTimingFunction: PRESS_EASING,
          opacity: disabled ? 0.45 : 1,
        }}>
        <Text style={type.portionStep}>{glyph}</Text>
      </Animated.View>
    </Pressable>
  );
}

const appear = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);

export function PortionChip({ portion, style }: { portion: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View
      entering={appear}
      accessible
      accessibilityLabel={`Portion, ${Math.round(portion * 100) / 100} times`}
      style={[
        {
          height: sizes.portionChip,
          paddingHorizontal: 7,
          marginRight: 5,
          borderRadius: radius.portionChip,
          backgroundColor: colors.greenSoft,
          justifyContent: 'center',
        },
        style,
      ]}>
      <Text style={type.portionChip}>{formatPortion(portion)} ×</Text>
    </Animated.View>
  );
}
