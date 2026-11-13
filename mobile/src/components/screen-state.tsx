import { ActivityIndicator, Text, View } from 'react-native';

import { colors, spacing, type } from '@/theme';

import { TextButton } from './buttons';

export function LoadingState({ label }: { label: string }) {
  return (
    <View style={{ paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.sm }}>
      <ActivityIndicator color={colors.green} accessibilityLabel={label} />
      <Text style={type.bodyMute}>{label}</Text>
    </View>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry: () => void }) {
  return (
    <View style={{ paddingVertical: spacing.xl, paddingHorizontal: spacing.md, alignItems: 'center', gap: spacing.xs }}>
      <Text style={[type.label, { textAlign: 'center' }]}>{title}</Text>
      <Text selectable style={[type.bodyMute, { textAlign: 'center' }]}>
        {message}
      </Text>
      <TextButton label="Try again" onPress={onRetry} align="center" />
    </View>
  );
}
