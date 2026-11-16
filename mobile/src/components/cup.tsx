import Svg, { G, Path } from 'react-native-svg';

import { colors } from '@/theme';

export function Cup({ width, height, line = 1.6 }: { width: number; height: number; line?: number }) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 44 40"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <G fill="none" stroke={colors.drawLine} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round">
        <Path
          d="M15 3.5c-2 2.4 2 4.2 0 6.8M22 2c-2.2 2.7 2.2 4.6 0 7.6"
          stroke={colors.drawSteam}
          strokeWidth={line - 0.1}
        />
        <Path d="M6.5 14h25v11.5c0 6.6-5.4 11-12.5 11S6.5 32.1 6.5 25.5Z" fill={colors.drawBowl} />
        <Path d="M8 17.5c6 1.6 16 1.6 22 0" stroke={colors.drawCoffee} strokeWidth={line * 1.875} />
        <Path d="M31.5 17.5h2.4a4.6 4.6 0 0 1 0 9.2h-3" />
        <Path d="M11 38h16" />
      </G>
    </Svg>
  );
}
