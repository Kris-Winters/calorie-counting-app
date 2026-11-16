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

export function BurgerSays({
  size,
  children,
  tone = 'plain',
  small = false,
}: {
  size: number;
  children: string;
  tone?: 'plain' | 'error';
  small?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      <Burger size={size} />
      <View
        accessibilityLiveRegion="polite"
        style={{
          flexShrink: 1,
          marginBottom: small ? 7 : 14,
          paddingVertical: small ? 6 : 9,
          paddingHorizontal: small ? 11 : 14,
          backgroundColor: colors.surface,
          borderTopLeftRadius: radius.bubble,
          borderTopRightRadius: radius.bubble,
          borderBottomRightRadius: radius.bubble,
          borderBottomLeftRadius: radius.bubbleTail,
          boxShadow: shadows.card,
        }}>
        <Text
          selectable
          style={[small ? type.bubbleSmall : type.bodyMedium, { color: tone === 'error' ? colors.danger : colors.bubbleText }]}>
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
