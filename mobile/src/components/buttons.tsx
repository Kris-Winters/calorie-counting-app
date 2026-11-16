import { type ReactNode, useState } from 'react';
import { ActivityIndicator, type Insets, Pressable, type StyleProp, Text, type ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';

import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Icon, type IconName } from './icon';

const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);

type PressableScaleProps = {
  onPress: () => void;
  label: string;
  disabled?: boolean;
  busy?: boolean;
  hitSlop?: number | Insets;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function PressableScale({ onPress, label, disabled, busy, hitSlop = 6, style, children }: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      disabled={inactive}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={hitSlop}
      pressRetentionOffset={16}>
      <Animated.View
        style={[
          {
            transform: [{ scale: pressed ? 0.97 : 1 }],
            transitionProperty: 'transform',
            transitionDuration: motion.press,
            transitionTimingFunction: PRESS_EASING,
            opacity: disabled ? 0.45 : 1,
          },
          style,
        ]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function PillButton({
  label,
  onPress,
  variant = 'plain',
  icon,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  variant?: 'plain' | 'go';
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
}) {
  const go = variant === 'go';
  const pale = go && disabled === true;
  const ink = pale ? colors.onGreenPale : go ? colors.onGreen : colors.ink;
  return (
    <PressableScale
      label={label}
      onPress={onPress}
      disabled={disabled}
      busy={busy}
      style={{
        height: sizes.pill,
        minWidth: sizes.pill,
        borderRadius: radius.full,
        paddingLeft: icon ? 11 : 15,
        paddingRight: 15,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: icon ? 6 : spacing.sm,
        backgroundColor: pale ? colors.greenPale : go ? colors.green : colors.surface,
        boxShadow: pale ? undefined : go ? shadows.go : shadows.card,
        ...(pale ? { opacity: 1 } : null),
      }}>
      {busy ? <ActivityIndicator size="small" color={go ? colors.onGreen : colors.green} /> : null}
      {icon ? <Icon name={icon} size={17} color={pale || go ? ink : colors.green} /> : null}
      <Text style={[type.label, { color: ink }]}>{label}</Text>
    </PressableScale>
  );
}

export function CloseButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return (
    <PressableScale
      label="Close"
      onPress={onPress}
      disabled={disabled}
      style={{
        width: sizes.pill,
        height: sizes.pill,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      <Icon name="close" size={20} color={colors.ink} />
    </PressableScale>
  );
}

export function TextButton({
  label,
  onPress,
  tone = 'green',
  size = 'md',
  disabled,
  busy,
  align = 'start',
}: {
  label: string;
  onPress: () => void;
  tone?: 'green' | 'danger';
  size?: 'sm' | 'md';
  disabled?: boolean;
  busy?: boolean;
  align?: 'start' | 'center';
}) {
  const color = tone === 'danger' ? colors.danger : colors.green;
  return (
    <PressableScale
      label={label}
      onPress={onPress}
      disabled={disabled}
      busy={busy}
      style={{
        alignSelf: align === 'center' ? 'center' : 'flex-start',
        minHeight: sizes.touch - spacing.sm,
        paddingHorizontal: align === 'center' ? spacing.md - spacing.xs : 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}>
      {busy ? <ActivityIndicator size="small" color={color} /> : null}
      <Text style={[size === 'sm' ? type.linkSmall : type.link, { color }]}>{label}</Text>
    </PressableScale>
  );
}

export function SoftPill({ icon, label, spoken, onPress }: { icon: IconName; label: string; spoken: string; onPress: () => void }) {
  return (
    <PressableScale
      label={spoken}
      onPress={onPress}
      style={{
        height: sizes.logPill,
        paddingLeft: 9,
        paddingRight: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderRadius: radius.full,
        backgroundColor: colors.greenSoft,
      }}>
      <Icon name={icon} size={14} color={colors.greenInk} />
      <Text style={type.goalChipStrong}>{label}</Text>
    </PressableScale>
  );
}
