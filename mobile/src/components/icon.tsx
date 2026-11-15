import { SymbolView } from 'expo-symbols';
import { useId } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors } from '@/theme';

const SYMBOLS = {
  send: { ios: 'arrow.up', android: 'arrow_upward' },
} as const;

const DRAWN = {
  clock: (
    <>
      <Circle cx={12} cy={12} r={8.6} />
      <Path d="M12 7.4V12l3.1 2" />
    </>
  ),
  bookmark: <Path d="M7.5 3.8h9a1.7 1.7 0 0 1 1.7 1.7v15l-6.2-4.3-6.2 4.3v-15a1.7 1.7 0 0 1 1.7-1.7z" />,
  pencil: <Path d="M14.2 5.8l4 4M4.8 19.2l1-4.4 10-10a1.8 1.8 0 0 1 2.6 0l.8.8a1.8 1.8 0 0 1 0 2.6l-10 10z" />,
  plus: <Path d="M12 5.5v13M5.5 12h13" />,
  day: (
    <>
      <Rect x={5} y={3.4} width={14} height={17.2} rx={3.2} />
      <Path d="M8.8 8.6h6.4M8.8 12.2h6.4M8.8 15.8h3.6" />
    </>
  ),
  dashboard: (
    <>
      <Rect x={3.8} y={3.8} width={7} height={9.4} rx={2.2} />
      <Rect x={13.2} y={3.8} width={7} height={5.2} rx={2.2} />
      <Rect x={13.2} y={11.4} width={7} height={8.8} rx={2.2} />
      <Rect x={3.8} y={15.6} width={7} height={4.6} rx={2.2} />
    </>
  ),
  modules: (
    <>
      <Rect x={3.8} y={3.8} width={7} height={7} rx={2.2} />
      <Rect x={13.2} y={3.8} width={7} height={7} rx={2.2} />
      <Rect x={3.8} y={13.2} width={7} height={7} rx={2.2} />
      <Path d="M16.7 13.6v6.2M13.6 16.7h6.2" />
    </>
  ),
  check: <Path d="M5.4 12.6l4.3 4.3 8.9-9.4" />,
  back: <Path d="M14.6 5.6L8.2 12l6.4 6.4" />,
  gear: (
    <>
      <Circle cx={12} cy={12} r={3} />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  box: (
    <>
      <Rect x={3} y={4} width={18} height={5} rx={1.6} />
      <Path d="M5 9v9.4A1.6 1.6 0 0 0 6.6 20h10.8a1.6 1.6 0 0 0 1.6-1.6V9M10 13h4" />
    </>
  ),
  sparkle: (
    <>
      <Path d="M10.5 3.5l1.7 4.8 4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8L4 10l4.8-1.7z" />
      <Path d="M17.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  target: (
    <>
      <Circle cx={12} cy={12} r={8.4} />
      <Circle cx={12} cy={12} r={4.2} />
      <Circle cx={12} cy={12} r={0.8} />
    </>
  ),
  moon: <Path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  scan: (
    <>
      <Path d="M3.8 8V6.3a2.5 2.5 0 0 1 2.5-2.5H8M16 3.8h1.7a2.5 2.5 0 0 1 2.5 2.5V8M20.2 16v1.7a2.5 2.5 0 0 1-2.5 2.5H16M8 20.2H6.3a2.5 2.5 0 0 1-2.5-2.5V16" />
      <Path d="M8 8.6v6.8M14.6 8.6v6.8M16.4 8.6v6.8" strokeWidth={1.9} />
      <Path d="M10.3 8.6v6.8M12.4 8.6v6.8" strokeWidth={1.1} />
    </>
  ),
  camera: (
    <>
      <Path d="M4.5 7.8h3l1.6-2.4h5.8l1.6 2.4h3a1.6 1.6 0 0 1 1.6 1.6v8.4a1.6 1.6 0 0 1-1.6 1.6h-15A1.6 1.6 0 0 1 2.9 17.8V9.4a1.6 1.6 0 0 1 1.6-1.6z" />
      <Circle cx={12} cy={13.2} r={3.4} />
    </>
  ),
  torch: <Path d="M13.2 2.8L5.6 13.2h5.6l-1.2 8 7.6-10.4h-5.6z" />,
  close: <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" strokeWidth={2.6} />,
  week: (
    <>
      <Rect x={3.6} y={11.4} width={4.4} height={8.8} rx={1.6} />
      <Rect x={9.8} y={4.2} width={4.4} height={16} rx={1.6} />
      <Rect x={16} y={8.2} width={4.4} height={12} rx={1.6} />
    </>
  ),
};

type DrawnName = keyof typeof DRAWN;

export type IconName = keyof typeof SYMBOLS | DrawnName;

function isDrawn(name: IconName): name is DrawnName {
  return name in DRAWN;
}

export function Icon({
  name,
  size = 24,
  color,
  filled,
}: {
  name: IconName;
  size?: number;
  color: ColorValue;
  filled?: boolean;
}) {
  if (!isDrawn(name)) {
    return <SymbolView name={SYMBOLS[name]} size={size} tintColor={color} />;
  }
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <G fill={filled ? color : 'none'} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {DRAWN[name]}
      </G>
    </Svg>
  );
}

export function Flame({ size }: { size: number }) {
  const gradientId = `flame${useId()}`;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.flameTop} />
          <Stop offset="1" stopColor={colors.flameBottom} />
        </LinearGradient>
      </Defs>
      <Path
        fill={`url(#${gradientId})`}
        d="M12.6 1.8c.5 3.1 4 4.9 5 8.5 1 3.7-.9 7.9-5.2 8.3-4.5.4-7.1-3.3-6.3-7 .3-1.5 1.1-2.8 2.2-3.7.1 1.5.7 2.5 1.8 2.9-.3-3.4.7-6.6 2.5-9z"
      />
      <Path
        fill={colors.flameCore}
        d="M12.2 11.5c1.6 1.5 2.3 3 1.9 4.5-.3 1.2-1.2 1.9-2.3 1.9-1.3 0-2.2-1-2.1-2.3.1-1.5 1.5-2.3 2.5-4.1z"
      />
    </Svg>
  );
}
