import { type ReactNode, useState } from 'react';
import { Pressable, type StyleProp, Text, type TextStyle, View, type ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { formatCalories, formatWholeGrams, formatPortion } from '@/helpers/format';
import { colors, fonts, radius, shadows, sizes, spacing, type } from '@/theme';

import { MinusGlyph, SwipeToRemove, useSwipeRow } from './swipe-to-remove';

type Totals = { calories: number; protein: number; carbs: number; fat: number };

export const MACROS = [
  { key: 'protein', label: 'Protein', letter: 'P', color: colors.protein, ink: colors.proteinInk, tint: colors.proteinChip },
  { key: 'carbs', label: 'Carbs', letter: 'C', color: colors.carbs, ink: colors.carbsInk, tint: colors.carbsChip },
  { key: 'fat', label: 'Fat', letter: 'F', color: colors.fat, ink: colors.fatInk, tint: colors.fatChip },
] as const;

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        { backgroundColor: colors.surface, borderRadius: radius.card, borderCurve: 'continuous', boxShadow: shadows.card },
        style,
      ]}>
      {children}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={[type.section, { marginTop: spacing.md, marginBottom: spacing.sm, marginHorizontal: 6 }]}>
      {children}
    </Text>
  );
}

export function Dot({ color, size }: { color: string; size: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

export function Dash({ color }: { color: string }) {
  const { width, height } = sizes.macroDash;
  return <View style={{ width, height, borderRadius: height / 2, backgroundColor: color }} />;
}

export function DottedLeader({ lineHeight, lift = 8 }: { lineHeight: number; lift?: number }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        alignSelf: 'flex-start',
        height: lineHeight,
        justifyContent: 'flex-end',
        paddingBottom: lift,
        marginHorizontal: spacing.sm,
      }}>
      <Svg height={2} width="100%">
        <Line
          x1={1}
          y1={1}
          x2="100%"
          y2={1}
          stroke={colors.leader}
          strokeWidth={2}
          strokeDasharray="0.01 4"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 } as const;

function arcPath(center: number, r: number, from: number, to: number): string {
  const point = (angle: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return `${(center + r * Math.cos(rad)).toFixed(2)} ${(center + r * Math.sin(rad)).toFixed(2)}`;
  };
  return `M${point(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

function TotalsRing({ totals }: { totals: Totals }) {
  const { ring, stroke, least, overlap } = sizes.totalsCard;
  const r = (ring - stroke) / 2;
  const center = ring / 2;
  const shares = MACROS.map((macro) => totals[macro.key] * KCAL_PER_GRAM[macro.key]);
  const sum = shares.reduce((running, share) => running + share, 0);
  const spans = shares.map((share) => (share > 0 ? Math.max((360 * share) / sum, least) : 0));
  const largest = spans.indexOf(Math.max(...spans));
  spans[largest] += 360 - spans.reduce((running, span) => running + span, 0);
  const starts = spans.map((_, index) => spans.slice(0, index).reduce((running, span) => running + span, 0));
  const parts = MACROS.map((macro, index) => ({ color: macro.color, from: starts[index] })).filter(
    (_, index) => shares[index] > 0,
  );
  const last = parts.length - 1;
  return (
    <Svg width={ring} height={ring} accessible={false}>
      {parts.length <= 1 ? (
        <Circle cx={center} cy={center} r={r} fill="none" stroke={parts[0]?.color ?? colors.track} strokeWidth={stroke} />
      ) : (
        // Each part runs a little on beneath the next one, so every joint is one clean edge over solid colour.
        parts.map((part, index) => (
          <Path
            key={part.color}
            d={arcPath(center, r, index === 0 ? -overlap : part.from, index === last ? 360 : parts[index + 1].from + overlap)}
            fill="none"
            stroke={part.color}
            strokeWidth={stroke}
          />
        ))
      )}
    </Svg>
  );
}

export function NutritionCard({ totals }: { totals: Totals }) {
  const { height, ring, number } = sizes.totalsCard;
  return (
    <Card style={{ height, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 18, gap: 22 }}>
      <View style={{ width: ring, height: ring }}>
        <TotalsRing totals={totals} />
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          {/* Not selectable: on Android a selectable text shrinks again while drawing and lands above the centre. */}
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            accessibilityLabel={`${formatCalories(totals.calories)} kcal in total`}
            style={[type.totalsKcal, { maxWidth: number }]}>
            {formatCalories(totals.calories)}
          </Text>
        </View>
      </View>
      <View style={{ flex: 1, gap: 7 }}>
        {MACROS.map((macro) => (
          <View key={macro.key} style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <Text style={[type.totalsName, { color: macro.ink }]}>{macro.label}</Text>
            <DottedLeader lineHeight={type.totalsName.lineHeight} />
            <Text selectable style={type.totals}>
              {formatWholeGrams(totals[macro.key])}
            </Text>
            <Text style={[type.totalsUnit, { marginLeft: 3 }]}>g</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

export function totalOf(items: readonly { total(): Totals }[]): Totals {
  const totals = items.map((item) => item.total());
  const sum = (pick: (total: Totals) => number) => totals.reduce((running, total) => running + pick(total), 0);
  return {
    calories: sum((total) => total.calories),
    protein: sum((total) => total.protein),
    carbs: sum((total) => total.carbs),
    fat: sum((total) => total.fat),
  };
}

export function PortionTag({ portion }: { portion: number }) {
  if (portion === 1) return null;
  return <Text style={type.portionTag}>{formatPortion(portion)} × </Text>;
}

function spokenPortion(portion: number): string {
  if (portion === 0.5) return 'half';
  if (portion === 1.5) return 'one and a half';
  return `${Number(portion.toFixed(2))} times`;
}

export function spokenItemName(name: string, portion: number): string {
  return portion === 1 ? name : `${spokenPortion(portion)} ${name}`;
}

export function spokenTotals(totals: Totals): string {
  const macros = MACROS.map((macro) => `${macro.label.toLowerCase()} ${formatWholeGrams(totals[macro.key])} g`).join(', ');
  return `${formatCalories(totals.calories)} kcal, ${macros}`;
}

export function MacroCapsule({ macro, grams }: { macro: (typeof MACROS)[number]; grams: string }) {
  return (
    <View
      style={{
        height: sizes.capsule,
        marginVertical: (type.meta.lineHeight - sizes.capsule) / 2,
        paddingHorizontal: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        borderRadius: sizes.capsule / 2,
        backgroundColor: macro.tint,
      }}>
      <Text style={[type.capsuleLetter, { color: macro.ink }]}>{macro.letter}</Text>
      <Text style={type.capsule}>{grams} g</Text>
    </View>
  );
}

export function NutritionMeta({ nutrition }: { nutrition: Totals }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 5, marginTop: spacing.xs }}>
      <Text style={[type.metaKcal, { marginRight: 4 }]}>
        {formatCalories(nutrition.calories)}
        <Text style={type.meta}> kcal</Text>
      </Text>
      {MACROS.map((macro) => (
        <MacroCapsule key={macro.key} macro={macro} grams={formatWholeGrams(nutrition[macro.key])} />
      ))}
    </View>
  );
}

export function ItemCard({
  name,
  portion,
  total,
  onPress,
  onRemove,
  removeLabel = `Remove ${name}`,
  disabled,
}: {
  name: string;
  portion: number;
  total: Totals;
  onPress: () => void;
  onRemove: () => Promise<boolean>;
  removeLabel?: string;
  disabled?: boolean;
}) {
  return (
    <SwipeToRemove disabled={disabled} onRemove={onRemove} style={{ paddingBottom: spacing.sm }}>
      <ItemRow
        name={name}
        portion={portion}
        total={total}
        onPress={onPress}
        removeLabel={removeLabel}
        disabled={disabled}
      />
    </SwipeToRemove>
  );
}

function ItemRow({
  name,
  portion,
  total,
  onPress,
  removeLabel,
  disabled,
}: {
  name: string;
  portion: number;
  total: Totals;
  onPress: () => void;
  removeLabel: string;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  const { drag, remove } = useSwipeRow();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${spokenItemName(name, portion)}. ${spokenTotals(total)}`}
      accessibilityHint="Change this item"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityActions={remove ? [{ name: 'remove', label: removeLabel }] : undefined}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'remove') remove?.();
      }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}>
      <Card
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 12,
          paddingLeft: 12,
          paddingRight: 14,
          backgroundColor: pressed ? colors.soft : colors.surface,
        }}>
        <SwipeMark drag={drag} dimmed={!!disabled} />
        <View style={{ flex: 1 }}>
          <Text style={type.itemName}>
            <PortionTag portion={portion} />
            {name}
          </Text>
          <NutritionMeta nutrition={total} />
        </View>
        <Text style={type.itemChevron}>›</Text>
      </Card>
    </Pressable>
  );
}

function SwipeMark({ drag, dimmed }: { drag: SharedValue<number>; dimmed: boolean }) {
  const rest = dimmed ? 0.45 : 1;
  const style = useAnimatedStyle(() => ({
    opacity: rest * interpolate(drag.get(), [0, 28], [1, 0], Extrapolation.CLAMP),
  }));
  return (
    <Animated.View style={style}>
      <MinusGlyph fill={colors.danger} bar={colors.onDanger} />
    </Animated.View>
  );
}

const OVER_PILL = {
  sm: { height: 18, paddingHorizontal: 7, fontSize: 11, lineHeight: 14 },
  md: { height: 21, paddingHorizontal: 9, fontSize: 12, lineHeight: 15 },
} as const;

export function OverPill({ label, size = 'sm', color }: { label: string; size?: 'sm' | 'md'; color?: string }) {
  const { height, paddingHorizontal, fontSize, lineHeight } = OVER_PILL[size];
  return (
    <View
      style={{
        height,
        paddingHorizontal,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.full,
        backgroundColor: color ?? colors.over,
      }}>
      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.bold,
          fontSize,
          lineHeight,
          letterSpacing: fontSize * 0.01,
          color: color === undefined ? colors.onOver : colors.ink,
          fontVariant: ['tabular-nums'],
        }}>
        {label}
      </Text>
    </View>
  );
}

// Android drops textDecorationLine when the text re-renders, so the strike is drawn as a line of its own.
export function Struck({ children, style }: { children: string; style: StyleProp<TextStyle> }) {
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants">
      <Text numberOfLines={1} style={style}>
        {children}
      </Text>
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '50%',
          height: STRIKE,
          marginTop: -STRIKE / 2,
          borderRadius: STRIKE / 2,
          backgroundColor: colors.struck,
        }}
      />
    </View>
  );
}

const STRIKE = 1.5;

export function ErrorText({ message }: { message: string }) {
  return (
    <Text selectable accessibilityLiveRegion="polite" style={[type.error, { marginTop: spacing.sm, marginHorizontal: 6 }]}>
      {message}
    </Text>
  );
}
