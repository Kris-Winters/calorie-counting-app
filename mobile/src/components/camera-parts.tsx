import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { colors, gradients, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { Burger } from './burger';
import { PressableScale } from './buttons';
import { Icon, type IconName } from './icon';

const appear = FadeIn.duration(motion.fade).reduceMotion(ReduceMotion.System);
const rise = FadeInDown.duration(motion.sheetOpen).reduceMotion(ReduceMotion.System);

export function GlassButton({
  icon,
  label,
  onPress,
  on = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  on?: boolean;
}) {
  return (
    <PressableScale
      label={label}
      onPress={onPress}
      style={{
        width: sizes.glassButton,
        height: sizes.glassButton,
        borderRadius: sizes.glassButton / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? colors.glassOn : colors.glass,
        boxShadow: shadows.glass,
      }}>
      <Icon name={icon} size={18} color={on ? colors.ink : colors.onCamera} filled={on && icon === 'torch'} />
    </PressableScale>
  );
}

export function CameraTopBar({ title, top, left, right }: { title: string; top: number; left: ReactNode; right?: ReactNode }) {
  return (
    <View
      style={{
        position: 'absolute',
        top: top + 6,
        left: spacing.md,
        right: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      {left}
      <Text accessibilityRole="header" style={[type.cameraTitle, { textShadowColor: 'rgba(0, 0, 0, 0.35)', textShadowRadius: 6 }]}>
        {title}
      </Text>
      {right ?? <View style={{ width: sizes.glassButton }} />}
    </View>
  );
}

export function ScanFrame({
  width,
  height,
  centerY,
  got,
  sweeping,
}: {
  width: number;
  height: number;
  centerY: number;
  got: boolean;
  sweeping: boolean;
}) {
  const reduced = useReducedMotion();
  const { corner, stroke } = sizes.scanFrame;
  const color = got ? colors.scanLine : colors.onCamera;
  const cornerStyle = { position: 'absolute', width: corner, height: corner, borderColor: color } as const;
  const edge = -stroke / 2;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: centerY - height / 2,
        left: '50%',
        marginLeft: -width / 2,
        width,
        height,
        borderRadius: radius.scanFrame,
        boxShadow: shadows.scanFrame,
      }}>
      <View
        style={[
          cornerStyle,
          { left: edge, top: edge, borderLeftWidth: stroke, borderTopWidth: stroke, borderTopLeftRadius: radius.scanFrame },
        ]}
      />
      <View
        style={[
          cornerStyle,
          { right: edge, top: edge, borderRightWidth: stroke, borderTopWidth: stroke, borderTopRightRadius: radius.scanFrame },
        ]}
      />
      <View
        style={[
          cornerStyle,
          { left: edge, bottom: edge, borderLeftWidth: stroke, borderBottomWidth: stroke, borderBottomLeftRadius: radius.scanFrame },
        ]}
      />
      <View
        style={[
          cornerStyle,
          {
            right: edge,
            bottom: edge,
            borderRightWidth: stroke,
            borderBottomWidth: stroke,
            borderBottomRightRadius: radius.scanFrame,
          },
        ]}
      />
      {sweeping ? (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 18,
              right: 18,
              top: '50%',
              height: 2.5,
              marginTop: -1.25,
              borderRadius: 2,
              backgroundColor: colors.scanLine,
              boxShadow: shadows.scanLine,
            },
            reduced
              ? null
              : {
                  animationName: {
                    from: { transform: [{ translateY: -height * 0.32 }] },
                    to: { transform: [{ translateY: height * 0.32 }] },
                  },
                  animationDuration: 1600,
                  animationIterationCount: 'infinite',
                  animationDirection: 'alternate',
                  animationTimingFunction: 'ease-in-out',
                },
          ]}
        />
      ) : null}
    </View>
  );
}

export function TrayAction({ label, onPress, tone = 'green' }: { label: string; onPress: () => void; tone?: 'green' | 'plain' }) {
  return (
    <PressableScale
      label={label}
      onPress={onPress}
      style={{
        height: 32,
        paddingHorizontal: 14,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: tone === 'green' ? colors.greenSoft : colors.soft,
      }}>
      <Text style={[type.trayAction, tone === 'plain' ? { color: colors.ink } : null]}>{label}</Text>
    </PressableScale>
  );
}

export function CameraTray({
  bottom,
  title,
  text,
  tone = 'plain',
  busy = false,
  children,
}: {
  bottom: number;
  title: string;
  text?: string;
  tone?: 'plain' | 'error';
  busy?: boolean;
  children?: ReactNode;
}) {
  return (
    <Animated.View
      key={title}
      entering={appear}
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        left: spacing.md,
        right: spacing.md,
        bottom,
        flexDirection: 'row',
        alignItems: children ? 'flex-start' : 'center',
        gap: 6,
        paddingTop: children ? 12 : spacing.sm,
        paddingBottom: children ? 14 : spacing.sm,
        paddingLeft: spacing.sm,
        paddingRight: spacing.md,
        borderRadius: radius.tray,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        boxShadow: shadows.tray,
      }}>
      <Burger size={sizes.burgerTray} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text style={[type.trayTitle, { flexShrink: 1 }, tone === 'error' ? { color: colors.danger } : null]}>{title}</Text>
          {busy ? <ActivityIndicator size="small" color={colors.green} /> : null}
        </View>
        {text ? (
          <Text selectable style={[type.trayText, { marginTop: spacing.xxs }]}>
            {text}
          </Text>
        ) : null}
        {children ? <View style={{ marginTop: 10 }}>{children}</View> : null}
      </View>
    </Animated.View>
  );
}

export function CameraBubble({ bottom, busy, children }: { bottom: number; busy?: boolean; children: string }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <Animated.View
        key={children}
        entering={appear}
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs,
          paddingVertical: spacing.xs,
          paddingLeft: spacing.xs,
          paddingRight: spacing.md,
          borderRadius: 22,
          backgroundColor: colors.surface,
          boxShadow: shadows.tray,
        }}>
        <Burger size={40} />
        <Text style={type.bubbleLine}>{children}</Text>
        {busy ? <ActivityIndicator size="small" color={colors.green} style={{ marginLeft: spacing.xs }} /> : null}
      </Animated.View>
    </View>
  );
}

export function Shutter({ bottom, onPress, disabled }: { bottom: number; onPress: () => void; disabled: boolean }) {
  const { outer, inner, ring } = sizes.shutter;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom, alignItems: 'center' }}>
      <PressableScale label="Take the photo" onPress={onPress} disabled={disabled} hitSlop={10}>
        <View
          style={{
            width: outer,
            height: outer,
            borderRadius: outer / 2,
            borderWidth: ring,
            borderColor: colors.onCamera,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: colors.onCamera }} />
        </View>
      </PressableScale>
    </View>
  );
}

export function UnknownSheet({
  bottomInset,
  canPhoto,
  onPhoto,
  onType,
  onDismiss,
}: {
  bottomInset: number;
  canPhoto: boolean;
  onPhoto: () => void;
  onType: () => void;
  onDismiss: () => void;
}) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={appear} style={[StyleSheet.absoluteFill, { backgroundColor: colors.cameraScrim }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Scan another barcode"
        />
      </Animated.View>
      <Animated.View
        entering={rise}
        accessibilityViewIsModal
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 20,
          paddingBottom: bottomInset + spacing.lg,
          borderTopLeftRadius: radius.sheet,
          borderTopRightRadius: radius.sheet,
          backgroundColor: colors.sheet,
          backgroundImage: gradients.sheet,
        }}>
        <View
          style={{
            width: sizes.grab.width,
            height: sizes.grab.height,
            borderRadius: sizes.grab.height,
            backgroundColor: colors.grab,
            alignSelf: 'center',
            marginTop: spacing.sm,
            marginBottom: 6,
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Burger size={sizes.burgerUnknown} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={type.unknownTitle}>
              Never seen this one!
            </Text>
            <Text style={[type.unknownText, { marginTop: spacing.xs }]}>
              {canPhoto ? "Snap the nutrition label and I'll read it for you." : "Type the label in and I'll remember it."}
            </Text>
          </View>
        </View>
        {canPhoto ? (
          <View style={{ marginTop: 20 }}>
            <BigGreenButton icon="camera" label="Take a photo of the label" onPress={onPhoto} />
          </View>
        ) : null}
        <PressableScale label="Type it in instead" onPress={onType} style={{ alignSelf: 'center', marginTop: 6 }}>
          <Text style={[type.quietLink, { paddingVertical: 10, paddingHorizontal: spacing.md }]}>Type it in instead</Text>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

export function BigGreenButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressableScale
      label={label}
      onPress={onPress}
      style={{
        height: sizes.logButton,
        borderRadius: radius.logButton,
        borderCurve: 'continuous',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: colors.green,
        boxShadow: shadows.logButton,
      }}>
      <Icon name={icon} size={18} color={colors.onGreen} />
      <Text style={type.logButton}>{label}</Text>
    </PressableScale>
  );
}
