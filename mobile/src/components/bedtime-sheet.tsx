import { DateTimePicker, type DateTimePickerEvent } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { atTimeOfDay, DEFAULT_BEDTIME, formatBedtime, minutesOfDay } from '@/helpers/caffeine';
import { errorMessage } from '@/helpers/error-message';
import { sleepService } from '@/setup/sleep-service';
import { colors, sizes, spacing, type } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton, TextButton } from './buttons';
import { Card, ErrorText } from './cards';
import { Sheet, SheetHeader } from './sheet';

export function BedtimeSheet({
  current,
  onChanged,
  onClosed,
}: {
  current: number | null;
  onChanged: () => void;
  onClosed: () => void;
}) {
  const [bedtime, setBedtime] = useState(current ?? DEFAULT_BEDTIME);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const canSave = current === null || bedtime !== current;
  const value = atTimeOfDay(new Date(), bedtime);

  const run = async (kind: 'save' | 'remove', action: () => Promise<void>) => {
    if (busy || closing) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
      onChanged();
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(null);
    }
  };

  const picked = (event: DateTimePickerEvent, time?: Date) => {
    setPicking(false);
    if (event.type === 'set' && time) setBedtime(minutesOfDay(time));
  };

  return (
    <Sheet
      closing={closing}
      locked={busy !== null}
      onRequestClose={() => setClosing(true)}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={<PillButton label="Cancel" onPress={() => setClosing(true)} disabled={busy !== null} />}
          title="Bedtime"
          right={
            <PillButton
              label="Save"
              variant="go"
              onPress={() => run('save', () => sleepService.setBedtime(bedtime))}
              busy={busy === 'save'}
              disabled={!canSave || busy === 'remove'}
            />
          }
        />
      }>
      <SheetIntro title="When do you go to sleep?" text="It shows as a line on your caffeine curve." />
      <Card>
        <View
          style={{
            minHeight: sizes.touch + spacing.xs,
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: spacing.md,
            paddingRight: spacing.sm,
          }}>
          <Text style={[type.bodyMedium, { flex: 1, color: colors.ink2 }]}>Time</Text>
          {process.env.EXPO_OS === 'ios' ? (
            <View style={{ paddingVertical: spacing.sm }}>
              <DateTimePicker
                value={value}
                mode="time"
                display="compact"
                disabled={busy !== null}
                accentColor={colors.green}
                themeVariant="light"
                onChange={picked}
              />
            </View>
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Change the bedtime, now ${formatBedtime(bedtime)}`}
                accessibilityState={{ disabled: busy !== null }}
                disabled={busy !== null}
                onPress={() => setPicking(true)}
                style={({ pressed }) => ({
                  minHeight: sizes.touch,
                  justifyContent: 'center',
                  paddingHorizontal: spacing.xs,
                  opacity: pressed ? 0.55 : 1,
                })}>
                <Text style={type.value}>
                  {formatBedtime(bedtime)}
                  <Text style={type.valueMute}> ›</Text>
                </Text>
              </Pressable>
              {picking ? (
                <DateTimePicker
                  value={value}
                  mode="time"
                  is24Hour
                  themeVariant="light"
                  accentColor={colors.green}
                  onChange={picked}
                />
              ) : null}
            </>
          )}
        </View>
      </Card>
      <Text style={[type.footnote, { marginTop: spacing.sm, marginHorizontal: 6 }]}>The same time for every day.</Text>
      {error ? <ErrorText message={error} /> : null}
      <View style={{ flex: 1, minHeight: spacing.lg }} />
      {current !== null ? (
        <TextButton
          label="Remove bedtime"
          tone="danger"
          align="center"
          onPress={() => run('remove', () => sleepService.removeBedtime())}
          busy={busy === 'remove'}
          disabled={busy === 'save'}
        />
      ) : null}
    </Sheet>
  );
}
