import { Text, View } from 'react-native';

import type { DaySummary } from '@/domain/shared/DaySummary';
import { trendCaption, trendDays, trendSummary } from '@/helpers/calories-trend';
import { formatCalories } from '@/helpers/format';
import { colors, radius, shadows, type } from '@/theme';

import { PressableScale } from './buttons';
import { TrendSparkline } from './calories-trend-chart';

const TILE_HEIGHT = 116;

export function CaloriesTrendTile({
  summaries,
  today,
  onPress,
}: {
  summaries: readonly DaySummary[];
  today: Date;
  onPress: () => void;
}) {
  const days = trendDays(summaries, today, '1M');
  const summary = trendSummary(days);
  const average = summary.average;
  const todayLogged = days[days.length - 1]?.logged ?? false;
  const caption =
    average !== null ? trendCaption(days, '1M') : todayLogged ? 'Your trend starts tomorrow' : 'Log a day to start';
  const spoken =
    average !== null
      ? `Calories trend: ${formatCalories(average)} kcal. ${caption}. Opens the calories trend.`
      : `Calories trend: no days yet. ${caption}. Opens the calories trend.`;

  return (
    <PressableScale
      label={spoken}
      onPress={onPress}
      hitSlop={0}
      style={{
        height: TILE_HEIGHT,
        paddingTop: 11,
        paddingRight: 13,
        paddingBottom: 10,
        paddingLeft: 14,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <View style={{ height: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text numberOfLines={1} style={[type.tileLabel, { flexShrink: 1 }]}>
          Calories trend
        </Text>
        <Text style={[type.tileChevron, { marginTop: -3, marginRight: -2 }]}>›</Text>
      </View>
      {average !== null ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
          <Text numberOfLines={1} style={type.tileValue}>
            {formatCalories(average)}
          </Text>
          <Text numberOfLines={1} style={[type.tileUnit, { flexShrink: 1 }]}>
            kcal
          </Text>
        </View>
      ) : (
        <Text numberOfLines={1} style={[type.tileEmpty, { marginTop: 6 }]}>
          No days yet
        </Text>
      )}
      <View style={{ flex: 1, marginTop: 5, marginBottom: 3 }}>
        <TrendSparkline days={days} empty={average === null} />
      </View>
      <Text numberOfLines={1} style={type.tileCaption}>
        {caption}
      </Text>
    </PressableScale>
  );
}
