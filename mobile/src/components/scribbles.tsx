import { memo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';

const VIEW_BOX = { width: 170, height: 190 };
const TILE = { width: 250, height: 280 };
const SCALE = Math.min(TILE.width / VIEW_BOX.width, TILE.height / VIEW_BOX.height);
const OFFSET_X = (TILE.width - VIEW_BOX.width * SCALE) / 2;
const OFFSET_Y = (TILE.height - VIEW_BOX.height * SCALE) / 2;

const DRAWING = (
  <>
    <Path d="M22 30l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" />
    <Path d="M120 22c5-6 9 6 14 0s9 6 14 0" />
    <Path d="M84 96l12 4-9 9z" />
    <Path d="M30 132c-5 6 5 9 0 15s5 9 0 15" />
    <Circle cx={140} cy={128} r={5} />
    <Path d="M96 168l5 2M92 176l6-1" />
  </>
);

type Grid = { columns: number; rows: number };

export const Scribbles = memo(function Scribbles() {
  const [grid, setGrid] = useState<Grid>({ columns: 0, rows: 0 });

  const measure = ({ nativeEvent }: LayoutChangeEvent) => {
    const columns = Math.ceil(nativeEvent.layout.width / TILE.width);
    const rows = Math.ceil(nativeEvent.layout.height / TILE.height);
    setGrid((current) => (current.columns === columns && current.rows === rows ? current : { columns, rows }));
  };

  const tiles = [];
  for (let row = 0; row < grid.rows; row++) {
    for (let column = 0; column < grid.columns; column++) {
      tiles.push(
        <G
          key={`${column}-${row}`}
          transform={`translate(${column * TILE.width + OFFSET_X} ${row * TILE.height + OFFSET_Y}) scale(${SCALE})`}>
          {DRAWING}
        </G>,
      );
    }
  }

  return (
    <View
      onLayout={measure}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.layer}>
      {tiles.length > 0 ? (
        <Svg width={grid.columns * TILE.width} height={grid.rows * TILE.height}>
          <G
            fill="none"
            stroke={colors.scribble}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round">
            {tiles}
          </G>
        </Svg>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', opacity: 0.6 },
});
