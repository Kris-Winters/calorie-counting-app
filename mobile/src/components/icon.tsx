import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { colors } from '@/theme';

const ICONS = {
  flame: { ios: 'flame.fill', android: 'local_fire_department' },
  send: { ios: 'arrow.up', android: 'arrow_upward' },
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: ColorValue }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}

export function Flame({ size }: { size: number }) {
  return <Icon name="flame" size={size} color={colors.flame} />;
}
