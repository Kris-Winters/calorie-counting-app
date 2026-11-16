import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import type { WeightTrend } from '@/domain/weight-entry/WeightTrend';
import { formatWeight, weightDays, weightOn } from '@/helpers/body-weight';
import type { Loaded } from '@/helpers/use-loader';
import { colors, radius, shadows, sizes, type } from '@/theme';

import { PressableScale } from './buttons';
import { WeightSparkline } from './weight-chart';

const TILE_HEIGHT = 116;
const TILE_DAYS = 14;

function TileFrame({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <PressableScale
      label={label}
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
      {children}
    </PressableScale>
  );
}

function Header() {
  return (
    <View style={{ height: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
      <Text numberOfLines={1} style={[type.tileLabel, { flexShrink: 1 }]}>
        Body weight
      </Text>
      <Text style={[type.tileChevron, { marginTop: -3, marginRight: -2 }]}>›</Text>
    </View>
  );
}

function Value({ weight }: { weight: number | null }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 6 }}>
      <Text numberOfLines={1} style={[type.tileValue, weight === null ? { color: colors.microNone } : null]}>
        {weight === null ? '–' : formatWeight(weight)}
      </Text>
      <Text numberOfLines={1} style={[type.tileUnit, weight === null ? { color: colors.microNoneUnit } : null]}>
        kg
      </Text>
    </View>
  );
}

export function WeightTile({
  trend,
  today,
  onOpen,
}: {
  trend: Loaded<WeightTrend>;
  today: Date;
  onOpen: () => void;
}) {
  const loaded = trend.data;
  if (loaded === undefined) {
    const failed = trend.error !== undefined;
    return (
      <TileFrame label={failed ? "Body weight: couldn't load. Tries again." : 'Body weight: loading'} onPress={failed ? trend.reload : onOpen}>
        <Header />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          {failed ? (
            <>
              <Text numberOfLines={1} style={type.tileEmpty}>
                Couldn&apos;t load
              </Text>
              <Text numberOfLines={1} style={type.tileCaption}>
                Tap to try again
              </Text>
            </>
          ) : (
            <ActivityIndicator color={colors.green} />
          )}
        </View>
      </TileFrame>
    );
  }
  const weight = weightOn(loaded.entries, today);
  const days = weightDays(loaded, today, TILE_DAYS);
  const spoken =
    weight === null
      ? 'Body weight: not logged today. Opens your body weight.'
      : `Body weight today: ${formatWeight(weight)} kg. Opens your body weight.`;
  return (
    <TileFrame label={spoken} onPress={onOpen}>
      <Header />
      <Value weight={weight} />
      <View style={{ flex: 1, justifyContent: 'center', marginTop: 4, marginBottom: 3 }}>
        <WeightSparkline days={days} height={sizes.weightTileChart} />
      </View>
      <Text numberOfLines={1} style={type.tileCaption}>
        {`Last ${TILE_DAYS} days`}
      </Text>
    </TileFrame>
  );
}
