import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';

export function Lunchbox({ width, height }: { width: number; height: number }) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 92 70"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <G fill="none" stroke={colors.drawLine} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
        <Path
          d="M10 26.5c0-2.2 1.8-4 4-4h64c2.2 0 4 1.8 4 4v30c0 4.4-3.6 8-8 8H18c-4.4 0-8-3.6-8-8Z"
          fill={colors.drawBowl}
        />
        <Path d="M46 23v41.5" stroke={colors.leader} />
        <Path
          d="M17 35.5c1.6-3.8 6-5.6 9.4-4 2.6-2.4 7.4-2.2 9.6.8 2.4 1.6 2.6 5 .6 6.8H18.2c-1.6-.6-1.8-2.2-1.2-3.6Z"
          fill={colors.drawOats}
        />
        <Path d="M18 46c5 2 13 2 18 0" stroke={colors.drawHerb} strokeWidth={3} opacity={0.9} />
        <Circle cx={57} cy={38} r={4.6} fill={colors.drawBerry} />
        <Circle cx={68.5} cy={41} r={4} fill={colors.drawBerry} />
        <Path d="M55.5 51c3.4 1.6 9.6 1.6 13.4-.6" stroke={colors.drawHerb} strokeWidth={3} opacity={0.9} />
        <Path d="M62 4.5h13v21l-6.5-4.6-6.5 4.6Z" fill={colors.greenSoft} stroke={colors.green} />
      </G>
    </Svg>
  );
}
