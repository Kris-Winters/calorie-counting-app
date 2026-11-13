import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { colors, radius, shadows, sizes, spacing, type } from '@/theme';

const BURGER = require('@/assets/images/burger.png');

export function Burger({ size }: { size: number }) {
  return (
    <Image
      source={BURGER}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

export function BurgerSays({ size, children, tone = 'plain' }: { size: number; children: string; tone?: 'plain' | 'error' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      <Burger size={size} />
      <View
        accessibilityLiveRegion="polite"
        style={{
          flexShrink: 1,
          marginBottom: 14,
          paddingVertical: 9,
          paddingHorizontal: 14,
          backgroundColor: colors.surface,
          borderTopLeftRadius: radius.bubble,
          borderTopRightRadius: radius.bubble,
          borderBottomRightRadius: radius.bubble,
          borderBottomLeftRadius: radius.bubbleTail,
          boxShadow: shadows.card,
        }}>
        <Text selectable style={[type.bodyMedium, tone === 'error' ? { color: colors.danger } : null]}>
          {children}
        </Text>
      </View>
    </View>
  );
}

export function SheetIntro({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: 10 }}>
      <Burger size={sizes.burgerSheet} />
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={type.introTitle}>
          {title}
        </Text>
        <Text style={[type.introText, { marginTop: spacing.xs }]}>{text}</Text>
      </View>
    </View>
  );
}
