import { DateTimePicker, type DateTimePickerEvent } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { addDays, formatDay, formatTime, startOfDay } from '@/helpers/format';
import { colors, sizes, spacing, type } from '@/theme';

import { Card } from './cards';

type Props = {
  value: Date;
  onChange: (eatenAt: Date) => void;
  disabled?: boolean;
};

function withDay(base: Date, picked: Date): Date {
  return new Date(picked.getFullYear(), picked.getMonth(), picked.getDate(), base.getHours(), base.getMinutes());
}

function withTime(base: Date, picked: Date): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), picked.getHours(), picked.getMinutes());
}

export function EatenAtRow({ value, onChange, disabled }: Props) {
  const [picking, setPicking] = useState<'date' | 'time' | null>(null);
  const endOfToday = new Date(addDays(startOfDay(new Date()), 1).getTime() - 1);

  const picked = (mode: 'date' | 'time') => (event: DateTimePickerEvent, date?: Date) => {
    setPicking(null);
    if (event.type === 'set' && date) {
      onChange(mode === 'date' ? withDay(value, date) : withTime(value, date));
    }
  };

  return (
    <Card style={{ marginTop: spacing.xs + spacing.xxs, opacity: disabled ? 0.6 : 1 }}>
      <View
        style={{
          minHeight: sizes.touch + spacing.xs,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: spacing.md,
          paddingRight: spacing.sm,
        }}>
        <Text style={[type.bodyMedium, { flex: 1, color: colors.ink2 }]}>Eaten</Text>
        {process.env.EXPO_OS === 'ios' ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm }}>
            <DateTimePicker
              value={value}
              mode="date"
              display="compact"
              maximumDate={endOfToday}
              disabled={disabled}
              accentColor={colors.green}
              themeVariant="light"
              onChange={picked('date')}
            />
            <DateTimePicker
              value={value}
              mode="time"
              display="compact"
              disabled={disabled}
              accentColor={colors.green}
              themeVariant="light"
              onChange={picked('time')}
            />
          </View>
        ) : (
          <>
            <Part
              label={formatDay(value)}
              accessibilityLabel={`Change the day, now ${formatDay(value)}`}
              strong
              onPress={() => setPicking('date')}
              disabled={disabled}
            />
            <Part
              label={`${formatTime(value)} ›`}
              accessibilityLabel={`Change the time, now ${formatTime(value)}`}
              onPress={() => setPicking('time')}
              disabled={disabled}
            />
            {picking ? (
              <DateTimePicker
                value={value}
                mode={picking}
                is24Hour
                maximumDate={picking === 'date' ? endOfToday : undefined}
                themeVariant="light"
                accentColor={colors.green}
                onChange={picked(picking)}
              />
            ) : null}
          </>
        )}
      </View>
    </Card>
  );
}

function Part({
  label,
  accessibilityLabel,
  strong,
  onPress,
  disabled,
}: {
  label: string;
  accessibilityLabel: string;
  strong?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizes.touch,
        justifyContent: 'center',
        paddingHorizontal: spacing.xs,
        opacity: pressed ? 0.55 : 1,
      })}>
      <Text style={strong ? type.value : type.valueMute}>{label}</Text>
    </Pressable>
  );
}
