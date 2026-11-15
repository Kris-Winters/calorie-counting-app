import { Text, View } from 'react-native';

import type { Nutrition } from '@/domain/shared/Nutrition';
import { formatDayAmount } from '@/helpers/format';
import { MICRONUTRIENTS, spokenUnit, TILE_MICRONUTRIENTS } from '@/helpers/micronutrients';
import { colors, radius, shadows, type } from '@/theme';

import { PressableScale } from './buttons';

const SHOWN = TILE_MICRONUTRIENTS.map((key) => MICRONUTRIENTS.find((item) => item.key === key)!);

export function MicrosTile({ total, onPress }: { total: Nutrition | null; onPress: () => void }) {
  const spoken = SHOWN.map((item) => {
    const amount = total?.micros[item.key] ?? null;
    return amount === null
      ? `${item.label} not known`
      : `${item.label} ${formatDayAmount(amount)} ${spokenUnit(item.unit)}`;
  }).join(', ');

  return (
    <PressableScale
      label={`Micros today: ${spoken}. Opens the micros of this week.`}
      onPress={onPress}
      hitSlop={0}
      style={{
        marginTop: 10,
        paddingTop: 10,
        paddingRight: 13,
        paddingBottom: 10,
        paddingLeft: 14,
        backgroundColor: colors.surface,
        borderRadius: radius.card,
        borderCurve: 'continuous',
        boxShadow: shadows.card,
      }}>
      <View style={{ height: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text numberOfLines={1} style={type.tileLabel}>
          Micros
        </Text>
        <Text numberOfLines={1} style={[type.microTileDay, { flexShrink: 1 }]}>
          · Today
        </Text>
        <Text style={[type.tileChevron, { marginTop: -3, marginRight: -2, marginLeft: 'auto' }]}>›</Text>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>
        {SHOWN.map((item, index) => {
          const amount = total?.micros[item.key] ?? null;
          return (
            <View
              key={item.key}
              style={{
                flex: 1,
                minWidth: 0,
                paddingLeft: index === 0 ? 0 : 10,
                borderLeftWidth: index === 0 ? 0 : 1,
                borderLeftColor: colors.soft,
              }}>
              <Text numberOfLines={1} style={type.microTileValue}>
                <Text style={amount === null ? { color: colors.microNone } : null}>
                  {amount === null ? '–' : formatDayAmount(amount)}
                </Text>
                <Text style={[type.microTileUnit, amount === null ? { color: colors.microNoneUnit } : null]}>
                  {' '}
                  {item.unit}
                </Text>
              </Text>
              <Text numberOfLines={1} style={[type.microTileName, { marginTop: 1 }]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </PressableScale>
  );
}
