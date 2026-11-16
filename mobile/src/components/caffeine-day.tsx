import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import type { CaffeineCurve } from '@/domain/meal/CaffeineCurve';
import type { Meal } from '@/domain/meal/Meal';
import {
  bedtimeMoment,
  caffeineRows,
  caffeineWindow,
  carriedOver,
  formatBedtime,
  formatMg,
} from '@/helpers/caffeine';
import { formatTime } from '@/helpers/format';
import { colors, fonts, sizes, spacing, type } from '@/theme';

import { CaffeineChartView } from './caffeine-chart';
import { Card, Dot, PortionTag, SectionLabel, spokenItemName } from './cards';
import { Cup } from './cup';

const CUP = sizes.cupCaffeine;

export function CaffeineCard({
  curve,
  day,
  bedtime,
  now,
}: {
  curve: CaffeineCurve;
  day: Date;
  bedtime: number | null;
  now: Date;
}) {
  const bedtimeAt = bedtimeMoment(day, bedtime, now);
  return (
    <Card style={{ marginTop: 2, paddingTop: 13, paddingHorizontal: 12, paddingBottom: 8 }}>
      <View
        accessible
        accessibilityLabel={`${formatMg(curve.levelAt(now))} milligrams of caffeine in you now`}
        style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingLeft: 4 }}>
        <Text numberOfLines={1} style={type.caffeineNow}>
          {formatMg(curve.levelAt(now))}
        </Text>
        <Text numberOfLines={1} style={[type.caffeineNowUnit, { flexShrink: 1 }]}>
          mg in you now
        </Text>
      </View>
      {bedtime !== null && bedtimeAt !== null ? (
        <View
          accessible
          accessibilityLabel={`${formatMg(curve.levelAt(bedtimeAt))} milligrams left at bedtime, ${formatBedtime(bedtime)}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5, marginLeft: 4 }}>
          <Dot color={colors.ink} size={8} />
          <Text numberOfLines={1} style={[type.caffeineAt, { flexShrink: 1 }]}>
            <Text style={type.caffeineAtStrong}>{formatMg(curve.levelAt(bedtimeAt))} mg</Text> left at bedtime,{' '}
            {formatBedtime(bedtime)}
          </Text>
        </View>
      ) : null}
      <View style={{ marginTop: 8 }}>
        <CaffeineChartView curve={curve} day={day} bedtime={bedtime} now={now} />
      </View>
    </Card>
  );
}

function Row({
  first,
  time,
  spoken,
  muted = false,
  amount,
  children,
}: {
  first: boolean;
  time: string;
  spoken: string;
  muted?: boolean;
  amount: number;
  children: ReactNode;
}) {
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{
        minHeight: sizes.caffeineRow,
        paddingLeft: spacing.md,
        paddingRight: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.line,
      }}>
      <Text numberOfLines={1} style={[type.time, { width: 42 }, muted ? { color: colors.timeMute } : null]}>
        {time}
      </Text>
      <Text numberOfLines={1} style={[type.microRowName, { flex: 1 }, muted ? { color: colors.navInactive } : null]}>
        {children}
      </Text>
      <Text numberOfLines={1} style={[type.microRowAmountStrong, muted ? { color: colors.navInactive } : null]}>
        {formatMg(amount)}
        <Text style={type.microRowUnit}> mg</Text>
      </Text>
    </View>
  );
}

export function CaffeineList({
  curve,
  meals,
  day,
  bedtime,
}: {
  curve: CaffeineCurve;
  meals: readonly Meal[];
  day: Date;
  bedtime: number | null;
}) {
  const { from } = caffeineWindow(day, bedtime);
  const left = carriedOver(curve, from);
  const showLeft = Math.round(left) >= 1;
  const rows = caffeineRows(meals);

  return (
    <>
      <SectionLabel>Today</SectionLabel>
      {!showLeft && rows.length === 0 ? (
        <Card style={{ paddingVertical: 14, paddingHorizontal: spacing.md }}>
          <Text style={[type.bodyMute, { fontFamily: fonts.medium, paddingRight: CUP.width + spacing.sm }]}>
            Nothing with caffeine logged today.
          </Text>
          <View style={{ position: 'absolute', right: spacing.md, top: 0, bottom: 0, justifyContent: 'center' }}>
            <Cup width={CUP.width} height={CUP.height} />
          </View>
        </Card>
      ) : (
        <Card style={{ paddingVertical: 2 }}>
          {showLeft ? (
            <Row
              first
              muted
              time={formatTime(from)}
              amount={left}
              spoken={`Left from yesterday, ${formatMg(left)} milligrams at ${formatTime(from)}`}>
              Left from yesterday
            </Row>
          ) : null}
          {rows.map((row, index) => (
            <Row
              key={row.key}
              first={!showLeft && index === 0}
              time={formatTime(row.at)}
              amount={row.amount}
              spoken={`${formatTime(row.at)}, ${spokenItemName(row.name, row.portion)}, ${formatMg(row.amount)} milligrams`}>
              <PortionTag portion={row.portion} />
              {row.name}
            </Row>
          ))}
        </Card>
      )}
    </>
  );
}
