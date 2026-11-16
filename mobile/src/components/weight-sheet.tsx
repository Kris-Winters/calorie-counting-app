import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import type { WeightTrend } from '@/domain/weight-entry/WeightTrend';
import { cleanWeightInput, earlierLine, formatWeight, parseWeightInput, weightOn } from '@/helpers/body-weight';
import { errorMessage } from '@/helpers/error-message';
import { formatLongDay } from '@/helpers/format';
import { weightService } from '@/setup/weight-service';
import { colors, fonts, sizes, spacing, type } from '@/theme';

import { PillButton } from './buttons';
import { ErrorText } from './cards';
import { Sheet, SheetHeader } from './sheet';

const CARET_ROOM = 6;
const UNIT_GAP = 6;
const UNDERLINE_ROOM = 24;

export function WeightSheet({
  trend,
  today,
  onSaved,
  onClosed,
}: {
  trend: WeightTrend;
  today: Date;
  onSaved: () => void;
  onClosed: () => void;
}) {
  const current = weightOn(trend.entries, today);
  const [text, setText] = useState(current === null ? '' : formatWeight(current));
  const [textWidth, setTextWidth] = useState(0);
  const [unitWidth, setUnitWidth] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const weight = parseWeightInput(text);
  const canSave = weight !== null && weight !== current;
  const earlier = earlierLine(trend.entries, today);
  const shown = text === '' ? '0.0' : text;

  const save = async () => {
    if (!canSave || busy || closing) return;
    setBusy(true);
    setError(null);
    try {
      await weightService.logWeight(weight);
      onSaved();
      setClosing(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      compact
      closing={closing}
      locked={busy}
      onRequestClose={() => setClosing(true)}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={<PillButton label="Cancel" onPress={() => setClosing(true)} disabled={busy} />}
          title="Body weight"
          right={<PillButton label="Save" variant="go" onPress={save} busy={busy} disabled={!canSave} />}
        />
      }>
      <View style={{ alignItems: 'center', paddingTop: spacing.md }}>
        <Text style={type.weightDayLine}>Today · {formatLongDay(today, today)}</Text>
        <View style={{ marginTop: spacing.sm, flexDirection: 'row', alignItems: 'baseline' }}>
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onLayout={(event) => setTextWidth(Math.ceil(event.nativeEvent.layout.width))}
            style={[type.weightInput, { position: 'absolute', opacity: 0 }]}>
            {shown}
          </Text>
          <TextInput
            accessibilityLabel="Weight in kg"
            value={text}
            onChangeText={(typed) => setText(cleanWeightInput(typed))}
            placeholder="0.0"
            placeholderTextColor={colors.microNone}
            keyboardType="decimal-pad"
            returnKeyType="done"
            onSubmitEditing={save}
            autoFocus
            editable={!busy}
            selectionColor={colors.green}
            cursorColor={colors.green}
            style={[
              type.weightInput,
              {
                width: textWidth + CARET_ROOM,
                padding: 0,
                textAlign: 'right',
                includeFontPadding: false,
                fontFamily: fonts.display,
              },
            ]}
          />
          <Text
            onLayout={(event) => setUnitWidth(Math.ceil(event.nativeEvent.layout.width))}
            style={[type.weightInputUnit, { marginLeft: UNIT_GAP }]}>
            kg
          </Text>
        </View>
        <View
          style={{
            width: Math.max(sizes.weightUnderline, textWidth + CARET_ROOM + UNIT_GAP + unitWidth + UNDERLINE_ROOM),
            height: 2.5,
            marginTop: 6,
            borderRadius: 2,
            backgroundColor: colors.green,
          }}
        />
        <Text style={[type.weightEarlier, { marginTop: 12 }]}>{earlier ?? 'Your first weigh-in'}</Text>
      </View>
      {error ? <ErrorText message={error} /> : null}
    </Sheet>
  );
}
