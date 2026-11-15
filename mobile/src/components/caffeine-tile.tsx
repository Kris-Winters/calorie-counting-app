import { ActivityIndicator, Text, View } from 'react-native';

import type { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import { bedtimeMoment, formatBedtime, formatMg } from '@/helpers/caffeine';
import type { Loaded } from '@/helpers/use-loader';
import { colors, radius, shadows, sizes, type } from '@/theme';

import { PressableScale } from './buttons';
import { CaffeineSparkline } from './caffeine-chart';
import { Dot } from './cards';

const BODY_HEIGHT = sizes.caffeineTileChart.height;

export function CaffeineTile({
  curve,
  bedtime,
  day,
  now,
  onPress,
}: {
  curve: Loaded<CaffeineCurve>;
  bedtime: number | null;
  day: Date;
  now: Date;
  onPress: () => void;
}) {
  const loaded = curve.data;
  const failed = loaded === undefined && curve.error !== undefined;
  const bedtimeAt = bedtimeMoment(day, bedtime, now);
  const nowLevel = loaded?.levelAt(now) ?? 0;
  const bedtimeLevel = loaded !== undefined && bedtimeAt !== null ? loaded.levelAt(bedtimeAt) : null;

  let spoken = 'Caffeine: loading';
  if (failed) spoken = "Caffeine: couldn't load. Tries again.";
  else if (loaded !== undefined) {
    const atBedtime =
      bedtimeLevel !== null && bedtime !== null
        ? ` ${formatMg(bedtimeLevel)} milligrams at bedtime, ${formatBedtime(bedtime)}.`
        : '';
    spoken = `Caffeine now: ${formatMg(nowLevel)} milligrams.${atBedtime} Opens the caffeine curve.`;
  }

  return (
    <PressableScale
      label={spoken}
      onPress={failed ? curve.reload : onPress}
      hitSlop={0}
      style={{
        marginTop: 10,
        paddingTop: 10,
        paddingRight: 13,
        paddingBottom: 11,
        paddingLeft: 14,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <View style={{ height: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text numberOfLines={1} style={type.tileLabel}>
          Caffeine
        </Text>
        <Text numberOfLines={1} style={[type.microTileDay, { flexShrink: 1 }]}>
          · Now
        </Text>
        <Text style={[type.tileChevron, { marginTop: -3, marginRight: -2, marginLeft: 'auto' }]}>›</Text>
      </View>
      {loaded === undefined ? (
        <View style={{ height: BODY_HEIGHT, marginTop: 6, justifyContent: 'center' }}>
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
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 6 }}>
          <View style={{ flexShrink: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Text numberOfLines={1} style={type.tileValue}>
                {formatMg(nowLevel)}
              </Text>
              <Text numberOfLines={1} style={type.tileUnit}>
                mg
              </Text>
            </View>
            {bedtimeLevel !== null ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 }}>
                <Dot color={colors.ink} size={7} />
                <Text numberOfLines={1} style={[type.caffeineTileAt, { flexShrink: 1 }]}>
                  <Text style={type.caffeineTileAtStrong}>{formatMg(bedtimeLevel)} mg</Text> at bedtime
                </Text>
              </View>
            ) : null}
          </View>
          <CaffeineSparkline curve={loaded} day={day} bedtime={bedtime} now={now} />
        </View>
      )}
    </PressableScale>
  );
}
