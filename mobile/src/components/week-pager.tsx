import { type ReactNode, useEffect, useRef, useState } from 'react';
import { FlatList, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, View, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { mondayOfPage, WEEK_PAGES, weekPage } from '@/helpers/week-pages';

const PAGES = Array.from({ length: WEEK_PAGES }, (_, page) => page);

export function WeekPager({
  shown,
  today,
  enabled = true,
  style,
  renderWeek,
  onSettle,
}: {
  shown: Date;
  today: Date;
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
  renderWeek: (monday: Date) => ReactNode;
  onSettle: (page: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const list = useRef<FlatList<number>>(null);
  const [width, setWidth] = useState<number | null>(null);
  const target = weekPage(shown, today);
  const at = useRef(target);

  useEffect(() => {
    if (at.current === target) return;
    at.current = target;
    if (width === null) return;
    list.current?.scrollToOffset({ offset: target * width, animated: !reduceMotion });
  }, [target, width, reduceMotion]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement } = event.nativeEvent;
    const page = Math.round(contentOffset.x / layoutMeasurement.width);
    at.current = page;
    if (page !== target) onSettle(page);
  };

  return (
    <View
      style={style}
      onLayout={(event) => {
        const measured = event.nativeEvent.layout.width;
        if (measured > 0 && measured !== width) setWidth(measured);
      }}>
      {width === null ? (
        renderWeek(mondayOfPage(target, today))
      ) : (
        <FlatList
          ref={list}
          horizontal
          pagingEnabled
          data={PAGES}
          extraData={renderWeek}
          keyExtractor={(page) => String(page)}
          initialScrollIndex={target}
          getItemLayout={(_data, index) => ({ length: width, offset: width * index, index })}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          windowSize={3}
          scrollEnabled={enabled}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={settle}
          onContentSizeChange={() => list.current?.scrollToOffset({ offset: at.current * width, animated: false })}
          renderItem={({ item }) => <View style={{ width }}>{renderWeek(mondayOfPage(item, today))}</View>}
        />
      )}
    </View>
  );
}
