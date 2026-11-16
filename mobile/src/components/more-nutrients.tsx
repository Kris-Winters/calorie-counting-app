import { type ComponentRef, useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Animated, { cubicBezier, FadeIn, ReduceMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { MicronutrientKey } from '@/domain/shared/Micronutrients';
import { MICRONUTRIENTS, type MicronutrientUnit, spokenUnit } from '@/helpers/micronutrients';
import { colors, fonts, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Struck } from './cards';
import { PortionChip } from './portion-row';

const EASING = cubicBezier(0.23, 1, 0.32, 1);
const appear = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);

export type MicroAmount = { shown: string; struck: string | null };

type MoreNutrientsProps = {
  open: boolean;
  onToggle: () => void;
  amounts: Record<MicronutrientKey, MicroAmount>;
  portion: number;
  editing: MicronutrientKey | null;
  onEdit: (key: MicronutrientKey) => void;
  onDone: (key: MicronutrientKey) => void;
  onChange: (key: MicronutrientKey) => (text: string) => void;
  onClear: (key: MicronutrientKey) => void;
  disabled: boolean;
};

export function MoreNutrients({
  open,
  onToggle,
  amounts,
  portion,
  editing,
  onEdit,
  onDone,
  onChange,
  onClear,
  disabled,
}: MoreNutrientsProps) {
  const known = MICRONUTRIENTS.filter((item) => amounts[item.key].shown !== '').length;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={known > 0 ? `More nutrients, ${known} of 12 known` : 'More nutrients'}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={onToggle}
        style={{
          height: sizes.microRow,
          paddingLeft: spacing.md,
          paddingRight: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}>
        {({ pressed }) => (
          <>
            <FourDots />
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.6 : 1 }}>
              <Text numberOfLines={1} style={[type.label, { fontFamily: fonts.bold }]}>
                More nutrients
              </Text>
              {open && portion !== 1 ? <PortionChip portion={portion} style={{ marginLeft: 7, marginRight: 0 }} /> : null}
            </View>
            {!open && known > 0 ? (
              <Text numberOfLines={1} style={type.microCount}>
                {known} of 12 known
              </Text>
            ) : null}
            <Disclosure open={open} />
          </>
        )}
      </Pressable>
      {open ? (
        <Animated.View entering={appear}>
          <Key />
          <View style={{ marginHorizontal: spacing.sm, paddingBottom: spacing.sm, flexDirection: 'row', flexWrap: 'wrap' }}>
            {MICRONUTRIENTS.map((item, index) => {
              const next = MICRONUTRIENTS[index + 1]?.key ?? null;
              return (
                <Cell
                  key={item.key}
                  label={item.label}
                  unit={item.unit}
                  amount={amounts[item.key]}
                  left={index % 2 === 0}
                  editing={editing === item.key}
                  disabled={disabled}
                  portion={portion}
                  onStart={() => onEdit(item.key)}
                  onEnd={() => onDone(item.key)}
                  onNext={next ? () => onEdit(next) : null}
                  onChange={onChange(item.key)}
                  onClear={() => onClear(item.key)}
                />
              );
            })}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function FourDots() {
  return (
    <View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 11, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
        {[0, 1, 2, 3].map((dot) => (
          <View key={dot} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: colors.faint }} />
        ))}
      </View>
    </View>
  );
}

function Disclosure({ open }: { open: boolean }) {
  return (
    <Animated.View
      style={{
        width: sizes.microDisclosure,
        height: sizes.microDisclosure,
        borderRadius: sizes.microDisclosure / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: open ? colors.greenSoft : colors.soft,
        transform: [{ rotate: open ? '180deg' : '0deg' }],
        transitionProperty: ['transform', 'backgroundColor'],
        transitionDuration: motion.fade,
        transitionTimingFunction: EASING,
      }}>
      <Svg width={14} height={14} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no-hide-descendants">
        <Path
          d="M6 9.5l6 6 6-6"
          fill="none"
          stroke={open ? colors.green : colors.disclosure}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}

function Key() {
  return (
    <View
      accessible
      accessibilityLabel="A dash means not known, 0 means none"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: -6,
        paddingLeft: 44,
        paddingRight: spacing.md,
        paddingBottom: 9,
      }}>
      <Text style={[type.microKeyMark, { fontFamily: fonts.heavy }]}>–</Text>
      <Text style={type.microKey}>not known</Text>
      <View style={{ width: 3, height: 3, borderRadius: 1.5, marginHorizontal: 2, backgroundColor: colors.faint }} />
      <Text style={[type.microKeyMark, { fontFamily: fonts.heavy }]}>0</Text>
      <Text style={type.microKey}>none</Text>
    </View>
  );
}

function spokenAmount(label: string, unit: MicronutrientUnit, amount: MicroAmount): string {
  if (amount.shown === '') return `${label}, not known`;
  const now = `${label}, ${amount.shown} ${spokenUnit(unit)}`;
  return amount.struck === null ? now : `${now}, was ${amount.struck}`;
}

function Cell({
  label,
  unit,
  amount,
  left,
  editing,
  disabled,
  portion,
  onStart,
  onEnd,
  onNext,
  onChange,
  onClear,
}: {
  label: string;
  unit: MicronutrientUnit;
  amount: MicroAmount;
  left: boolean;
  editing: boolean;
  disabled: boolean;
  portion: number;
  onStart: () => void;
  onEnd: () => void;
  onNext: (() => void) | null;
  onChange: (text: string) => void;
  onClear: () => void;
}) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const empty = amount.shown === '';

  const frame = {
    width: '50%',
    minHeight: sizes.microCell,
    paddingTop: 7,
    paddingBottom: 6,
    paddingLeft: 10,
    paddingRight: editing ? 10 + sizes.microClear + spacing.sm : 10,
    borderTopWidth: 1,
    borderRightWidth: left ? 1 : 0,
    borderColor: colors.track,
  } as const;

  if (editing) {
    return (
      <View
        style={{
          ...frame,
          borderColor: 'transparent',
          borderRadius: radius.microEditing,
          borderCurve: 'continuous',
          backgroundColor: colors.greenSoft,
          boxShadow: shadows.microEditing,
        }}>
        <Text numberOfLines={1} style={[type.microLabel, { color: colors.greenInk }]}>
          {label}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
          <TextInput
            ref={input}
            autoFocus
            value={amount.shown}
            onChangeText={onChange}
            onBlur={onEnd}
            keyboardType="decimal-pad"
            returnKeyType={onNext ? 'next' : 'done'}
            submitBehavior={onNext ? 'submit' : 'blurAndSubmit'}
            onSubmitEditing={() => onNext?.()}
            selectTextOnFocus
            editable={!disabled}
            accessibilityLabel={`${label} in ${spokenUnit(unit)}`}
            accessibilityHint={portion === 1 ? undefined : 'Typing a number sets the portion back to 1'}
            cursorColor={colors.green}
            selectionColor={colors.greenSoft}
            selectionHandleColor={colors.green}
            style={[
              type.microValue,
              { fontFamily: fonts.bold, flexShrink: 1, minWidth: 12, height: 20, padding: 0, margin: 0, textAlignVertical: 'center' },
            ]}
          />
          <Text style={[type.microUnit, { marginLeft: 3 }]}>{unit}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Clear ${label}`}
          accessibilityHint="Makes it not known"
          onPress={() => {
            onClear();
            input.current?.blur();
          }}
          hitSlop={10}
          style={{
            position: 'absolute',
            right: spacing.sm,
            top: '50%',
            marginTop: -sizes.microClear / 2,
            width: sizes.microClear,
            height: sizes.microClear,
            borderRadius: sizes.microClear / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            boxShadow: shadows.microClear,
          }}>
          <Svg width={12} height={12} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no-hide-descendants">
            <Path
              d="M6.5 6.5l11 11M17.5 6.5l-11 11"
              fill="none"
              stroke={colors.goalChipChevron}
              strokeWidth={3.2}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenAmount(label, unit, amount)}
      accessibilityHint="Type an amount"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onStart}
      style={({ pressed }) => [frame, pressed ? { backgroundColor: colors.soft } : null]}>
      <Text numberOfLines={1} style={type.microLabel}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 2 }}>
        {amount.struck === null || empty ? null : (
          <View style={{ marginRight: 6 }}>
            <Struck style={type.microStruck}>{amount.struck}</Struck>
          </View>
        )}
        <Text
          numberOfLines={1}
          style={[
            type.microValue,
            empty ? { color: colors.microNone, fontFamily: type.microUnit.fontFamily } : { fontFamily: fonts.bold },
          ]}>
          {empty ? '–' : amount.shown}
        </Text>
        <Text style={[type.microUnit, { marginLeft: 3 }, empty ? { color: colors.microNoneUnit } : null]}>{unit}</Text>
      </View>
    </Pressable>
  );
}
