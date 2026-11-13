import { type ReactNode, useState } from 'react';
import { Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { formatCalories, formatGrams } from '@/format';
import { colors, radius, shadows, spacing, type } from '@/theme';

import { Flame } from './icon';

type Totals = { calories: number; protein: number; carbs: number; fat: number };

export const MACROS = [
  { key: 'protein', label: 'Protein', letter: 'P', color: colors.protein },
  { key: 'carbs', label: 'Carbs', letter: 'C', color: colors.carbs },
  { key: 'fat', label: 'Fat', letter: 'F', color: colors.fat },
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

export function NutritionCard({ totals }: { totals: Totals }) {
  return (
    <Card style={{ paddingTop: spacing.md, paddingHorizontal: 18, paddingBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Flame size={30} />
        <Text selectable style={type.bigNumber}>
          {formatCalories(totals.calories)}
        </Text>
        <Text style={[type.bodyMute, { marginLeft: spacing.xs }]}>kcal in total</Text>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 14 }}>
        {MACROS.map((macro) => (
          <View key={macro.key} style={{ flex: 1, alignItems: 'center' }}>
            <Text selectable style={type.statValue}>
              {formatGrams(totals[macro.key])} g
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
              <Dot color={macro.color} size={7} />
              <Text style={type.small}>{macro.label}</Text>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

export function ItemCard({
  name,
  nutrition,
  onPress,
  disabled,
}: {
  name: string;
  nutrition: Totals;
  onPress: () => void;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Change this item"
      accessibilityState={{ disabled: !!disabled }}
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
          paddingLeft: spacing.md,
          paddingRight: 14,
          marginBottom: spacing.sm,
          backgroundColor: pressed ? colors.soft : colors.surface,
        }}>
        <View style={{ flex: 1 }}>
          <Text style={type.itemName}>{name}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, marginTop: spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Flame size={13} />
              <Text style={type.meta}>{formatCalories(nutrition.calories)} kcal</Text>
            </View>
            {MACROS.map((macro) => (
              <Text key={macro.key} style={type.meta}>
                <Text style={[type.metaLetter, { color: macro.color }]}>{macro.letter}:</Text>{' '}
                {formatGrams(nutrition[macro.key])}g
              </Text>
            ))}
          </View>
        </View>
        <Text style={type.itemChevron}>›</Text>
      </Card>
    </Pressable>
  );
}

export function ErrorText({ message }: { message: string }) {
  return (
    <Text selectable accessibilityLiveRegion="polite" style={[type.error, { marginTop: spacing.sm, marginHorizontal: 6 }]}>
      {message}
    </Text>
  );
}
