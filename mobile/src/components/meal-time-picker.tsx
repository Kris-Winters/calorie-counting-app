import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';

import { colors, spacing } from '@/theme';

import { SheetIntro } from './burger';
import { PillButton } from './buttons';
import { Card } from './cards';
import { Sheet, SheetHeader } from './sheet';

type Props = {
  value: Date;
  onPick: (time: Date) => void;
  onClosed: () => void;
};

export function MealTimePicker(props: Props) {
  if (process.env.EXPO_OS === 'ios') {
    return <MealTimeSheet {...props} />;
  }
  const { value, onPick, onClosed } = props;
  return (
    <DateTimePicker
      value={value}
      mode="time"
      is24Hour
      themeVariant="light"
      accentColor={colors.green}
      onValueChange={(_event, time) => {
        onClosed();
        onPick(time);
      }}
      onDismiss={onClosed}
    />
  );
}

function MealTimeSheet({ value, onPick, onClosed }: Props) {
  const [time, setTime] = useState(value);
  const [closing, setClosing] = useState(false);

  const set = () => {
    onPick(time);
    setClosing(true);
  };

  return (
    <Sheet
      closing={closing}
      onRequestClose={() => setClosing(true)}
      onClosed={onClosed}
      header={
        <SheetHeader
          left={<PillButton label="Cancel" onPress={() => setClosing(true)} />}
          title="Meal time"
          right={<PillButton label="Set" variant="go" onPress={set} />}
        />
      }>
      <SheetIntro title="What time?" text="The next meal you log goes in at this time." />
      <Card style={{ alignItems: 'center', paddingVertical: spacing.sm }}>
        <DateTimePicker
          value={time}
          mode="time"
          display="spinner"
          themeVariant="light"
          accentColor={colors.green}
          onValueChange={(_event, picked) => setTime(picked)}
        />
      </Card>
    </Sheet>
  );
}
