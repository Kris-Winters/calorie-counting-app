import Svg, { Circle, G, Path } from 'react-native-svg';

import { colors } from '@/theme';

export function Bowl({ width, height, line = 1.6 }: { width: number; height: number; line?: number }) {
  const fine = line - 0.3;
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 56 44"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <G fill="none" stroke={colors.drawLine} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round">
        <Path
          d="M21 4.5c-2.2 2.6 2.2 4.6 0 7.4M28.5 2.5c-2.4 2.9 2.4 5 0 8.2M36 4.5c-2.2 2.6 2.2 4.6 0 7.4"
          stroke={colors.drawSteam}
          strokeWidth={line - 0.1}
        />
        <Path
          d="M6.5 20.5c0-1.1.9-1.9 2-1.9h39c1.1 0 2 .8 2 1.9 0 10.4-8.6 17.6-21.5 17.6S6.5 30.9 6.5 20.5Z"
          fill={colors.drawBowl}
        />
        <Path d="M8.2 25.4c6.4 2.3 32.8 2.3 39.6 0" stroke={colors.drawHerb} strokeWidth={line * 2} opacity={0.9} />
        <Path
          d="M12 30.5c5 4.6 10.4 6.4 16 6.4s11-1.8 16-6.4c-7.6 2.6-24.4 2.6-32 0Z"
          fill={colors.drawShade}
          stroke="none"
        />
        <Path d="M11.5 18.5c1.4-3.6 5.8-5.6 9.2-4.3 2.4-2.6 7.4-3 10.2-.5 3.4-1.6 8.4.4 9.6 4.8" fill={colors.drawOats} />
        <Path d="M17.5 17.8c1.6-1.1 3.4-1 4.6 0M27 16.9c1.6-1.1 3.4-1 4.6.1" strokeWidth={fine} />
        <Circle cx={35.6} cy={16.2} r={2.1} fill={colors.drawBerry} strokeWidth={fine} />
        <Path d="M21.5 38.1h13" />
      </G>
    </Svg>
  );
}
