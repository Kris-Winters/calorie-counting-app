import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { colors, motion, radius, shadows, sizes, spacing, type } from '@/theme';

import { PressableScale } from './buttons';
import { Card } from './cards';
import { Icon } from './icon';

export function MealPhoto({
  uri,
  note,
  onRetake,
  counting = false,
}: {
  uri: string;
  note?: string;
  onRetake?: () => void;
  counting?: boolean;
}) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState(0);
  const { inset, chip } = sizes.mealPhoto;
  return (
    <View
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={{
        aspectRatio: sizes.mealPhoto.ratio,
        borderRadius: radius.mealPhoto,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: colors.track,
        boxShadow: shadows.card,
        marginBottom: spacing.sm,
      }}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" alt="Your photo of the meal" />
      {counting ? (
        <>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.photoDim }]} />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: spacing.lg,
                right: spacing.lg,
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
                      from: { transform: [{ translateY: -height * 0.36 }] },
                      to: { transform: [{ translateY: height * 0.36 }] },
                    },
                    animationDuration: 1600,
                    animationIterationCount: 'infinite',
                    animationDirection: 'alternate',
                    animationTimingFunction: 'ease-in-out',
                  },
            ]}
          />
        </>
      ) : null}
      {onRetake ? (
        <View style={{ position: 'absolute', top: inset, right: inset }}>
          <PressableScale label="Retake the photo" onPress={onRetake}>
            <View
              style={{
                height: chip,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingLeft: 9,
                paddingRight: 12,
                borderRadius: chip / 2,
                backgroundColor: colors.photoChip,
                boxShadow: shadows.photoChip,
              }}>
              <Icon name="retake" size={14} color={colors.onCamera} />
              <Text style={type.photoChip}>Retake</Text>
            </View>
          </PressableScale>
        </View>
      ) : null}
      {note ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: inset, right: inset, bottom: inset, flexDirection: 'row' }}>
          <View
            style={{
              flexShrink: 1,
              height: chip,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingLeft: 9,
              paddingRight: 12,
              borderRadius: chip / 2,
              backgroundColor: colors.noteChip,
              boxShadow: shadows.noteChip,
            }}>
            <Icon name="note" size={14} color={colors.ink2} />
            <Text numberOfLines={1} style={[type.noteChip, { flexShrink: 1 }]}>
              {note}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function NoteField({
  value,
  onChange,
  onSubmit,
}: {
  value: string;
  onChange: (note: string) => void;
  onSubmit: () => void;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onSubmitEditing={onSubmit}
      placeholder="e.g. cooked in butter"
      placeholderTextColor={colors.placeholder}
      multiline
      submitBehavior="blurAndSubmit"
      returnKeyType="done"
      autoCapitalize="sentences"
      maxLength={300}
      accessibilityLabel="Anything the photo can't show"
      cursorColor={colors.green}
      selectionColor={colors.greenSoft}
      selectionHandleColor={colors.green}
      style={[
        type.noteField,
        {
          minHeight: 46,
          maxHeight: 110,
          paddingHorizontal: 14,
          paddingTop: 13,
          paddingBottom: 13,
          marginBottom: spacing.sm + 2,
          borderRadius: radius.field,
          borderCurve: 'continuous',
          backgroundColor: focused ? colors.surface : colors.soft,
          boxShadow: focused ? shadows.fieldOn : shadows.field,
        },
      ]}
    />
  );
}

function Bar({ width }: { width: `${number}%` }) {
  return <View style={{ width, height: 11, borderRadius: 6, backgroundColor: colors.track }} />;
}

export function CountingPlaceholder() {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      accessible
      accessibilityLabel="Counting your meal"
      style={
        reduced
          ? null
          : {
              animationName: { from: { opacity: 1 }, to: { opacity: 0.5 } },
              animationDuration: motion.thinking,
              animationIterationCount: 'infinite',
              animationDirection: 'alternate',
              animationTimingFunction: 'ease-in-out',
            }
      }>
      <Card style={{ height: sizes.totalsCard.height, justifyContent: 'center', gap: 10, paddingHorizontal: 18 }}>
        <Bar width="46%" />
        <Bar width="70%" />
        <Bar width="58%" />
      </Card>
      {(['62%', '54%', '44%'] as const).map((width) => (
        <Card key={width} style={{ marginTop: spacing.sm, paddingVertical: 16, paddingHorizontal: spacing.md, gap: 9 }}>
          <Bar width={width} />
          <Bar width="36%" />
        </Card>
      ))}
    </Animated.View>
  );
}
