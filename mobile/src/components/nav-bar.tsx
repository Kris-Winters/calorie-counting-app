import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, Text, View } from 'react-native';
import Animated, { cubicBezier, FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, motion, radius, shadows, sizes, type } from '@/theme';

import { PressableScale } from './buttons';
import { Icon, type IconName } from './icon';

const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);

export type TabName = 'dashboard' | 'day' | 'settings';

const TABS: readonly { name: TabName; label: string; icon: IconName }[] = [
  { name: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { name: 'day', label: 'Day', icon: 'day' },
  { name: 'settings', label: 'Settings', icon: 'gear' },
];

export function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

function usePillBottom(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom + sizes.navPill.aboveSafeArea, sizes.navPill.bottom);
}

export function useNavBarHeight(): number {
  return usePillBottom() + sizes.navPill.height;
}

export function NavBar({ active, onReselect }: { active: TabName; onReselect?: () => void }) {
  const router = useRouter();
  const bottom = usePillBottom();
  const keyboardShown = useKeyboardShown();
  if (keyboardShown) return null;

  const open = (tab: TabName) => {
    if (tab === active) onReselect?.();
    else if (tab === 'dashboard') router.navigate('/');
    else if (tab === 'day') router.navigate('/day');
    else router.navigate('/settings');
  };

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <View
        accessibilityRole="tablist"
        style={{
          height: sizes.navPill.height,
          flexDirection: 'row',
          gap: 2,
          padding: (sizes.navPill.height - sizes.navPill.item) / 2,
          borderRadius: radius.navPill,
          borderCurve: 'continuous',
          backgroundColor: colors.surface,
          boxShadow: shadows.navPill,
        }}>
        {TABS.map((tab) => (
          <PillTab
            key={tab.name}
            label={tab.label}
            icon={tab.icon}
            selected={tab.name === active}
            onPress={() => open(tab.name)}
          />
        ))}
      </View>
    </View>
  );
}

function PillTab({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={{ top: 4, bottom: 8 }}
      pressRetentionOffset={16}>
      <Animated.View
        style={{
          height: sizes.navPill.item,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 7,
          paddingLeft: 14,
          paddingRight: 17,
          borderRadius: radius.navPillItem,
          borderCurve: 'continuous',
          backgroundColor: selected ? colors.greenSoft : pressed ? colors.soft : colors.surface,
          transform: [{ scale: pressed ? 0.94 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: motion.press,
          transitionTimingFunction: PRESS_EASING,
        }}>
        <Icon name={icon} size={sizes.navPill.icon} color={selected ? colors.green : colors.navInactive} />
        <Text numberOfLines={1} style={selected ? type.navLabelActive : type.navLabel}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function DoneBar({ onPress }: { onPress: () => void }) {
  const bottom = usePillBottom();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <Animated.View entering={FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System)}>
        <PressableScale
          label="Done"
          onPress={onPress}
          style={{
            height: sizes.navPill.height,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingLeft: 22,
            paddingRight: 28,
            borderRadius: radius.navPill,
            borderCurve: 'continuous',
            backgroundColor: colors.green,
            boxShadow: shadows.doneBar,
          }}>
          <Icon name="check" size={19} color={colors.onGreen} />
          <Text style={type.doneBar}>Done</Text>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

export function BackButton() {
  const router = useRouter();
  return (
    <PressableScale
      label="Back"
      onPress={() => router.back()}
      style={{
        width: sizes.back,
        height: sizes.back,
        borderRadius: sizes.back / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surface,
        boxShadow: shadows.card,
      }}>
      <Icon name="back" size={20} color={colors.ink} />
    </PressableScale>
  );
}
