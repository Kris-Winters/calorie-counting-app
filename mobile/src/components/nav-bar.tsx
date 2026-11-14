import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, Text, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { toDayKey } from '@/helpers/format';
import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Icon, type IconName } from './icon';

const PRESS_EASING = cubicBezier(0.23, 1, 0.32, 1);

export type TabName = 'day' | 'week' | 'savedMeals';

const TABS: readonly { name: TabName; label: string; icon: IconName }[] = [
  { name: 'day', label: 'Day', icon: 'day' },
  { name: 'week', label: 'Week', icon: 'week' },
  { name: 'savedMeals', label: 'Saved meals', icon: 'bookmark' },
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

export function useNavBarHeight(): number {
  const insets = useSafeAreaInsets();
  return sizes.navBar + Math.max(insets.bottom, sizes.navBarBottom);
}

function open(tab: TabName, weekOf: Date | undefined) {
  if (tab === 'day') router.navigate('/');
  else if (tab === 'savedMeals') router.navigate('/saved-meals');
  else if (weekOf) router.navigate({ pathname: '/week', params: { day: toDayKey(weekOf) } });
  else router.navigate('/week');
}

export function NavBar({
  active,
  weekOf,
  onReselect,
}: {
  active: TabName;
  weekOf?: Date;
  onReselect?: () => void;
}) {
  const height = useNavBarHeight();
  const keyboardShown = useKeyboardShown();
  if (keyboardShown) return null;

  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height,
        flexDirection: 'row',
        paddingTop: spacing.sm,
        paddingHorizontal: 14,
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.nav,
        borderTopRightRadius: radius.nav,
        boxShadow: shadows.nav,
      }}>
      {TABS.map((tab) => (
        <NavTab
          key={tab.name}
          label={tab.label}
          icon={tab.icon}
          selected={tab.name === active}
          onPress={() => (tab.name === active ? onReselect?.() : open(tab.name, weekOf))}
        />
      ))}
    </View>
  );
}

function NavTab({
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
      pressRetentionOffset={16}
      style={{ flex: 1, alignItems: 'center', gap: 3, height: sizes.navBar - spacing.sm }}>
      <Animated.View
        style={{
          width: sizes.navTab.width,
          height: sizes.navTab.height,
          borderRadius: radius.navTab,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? colors.greenSoft : pressed ? colors.soft : colors.surface,
          transform: [{ scale: pressed ? 0.94 : 1 }],
          transitionProperty: ['transform', 'backgroundColor'],
          transitionDuration: motion.press,
          transitionTimingFunction: PRESS_EASING,
        }}>
        <Icon name={icon} size={sizes.navIcon} color={selected ? colors.green : colors.navInactive} />
      </Animated.View>
      <Text numberOfLines={1} style={selected ? type.navLabelActive : type.navLabel}>
        {label}
      </Text>
    </Pressable>
  );
}
