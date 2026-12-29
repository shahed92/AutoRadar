// The logo and the line icons used in the menu.
import Svg, { Circle, G, Path } from 'react-native-svg';

import { useTheme } from '../theme';

export function Logo({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={(size * 76) / 92} viewBox="0 0 92 76" aria-hidden>
      <G fill="none" stroke={colors.yellow} strokeLinecap="round">
        <Path d="M12 70A42.2 42.2 0 1 1 80 70" strokeWidth={7.6} />
        <Path d="M25 58.5A25 25 0 1 1 67 58.5" strokeWidth={7.2} />
      </G>
      <G fill={colors.yellow}>
        <Path d="M35.5 47C35.5 39 40 35 46 35S56.5 39 56.5 47C56.5 49.2 54 49.8 52.5 48.2 49 44.5 43 44.5 39.5 48.2 38 49.8 35.5 49.2 35.5 47Z" />
        <Path d="M46 55.5C48.5 60 54 63 54 68A8 8 0 0 1 38 68C38 63 43.5 60 46 55.5Z" />
      </G>
    </Svg>
  );
}

export function CarIcon({
  width,
  color,
  thick = 6.5,
}: {
  width: number;
  color: string;
  thick?: number;
}) {
  return (
    <Svg width={width} height={(width * 80) / 110} viewBox="0 0 110 80" aria-hidden>
      <G
        fill="none"
        stroke={color}
        strokeWidth={thick}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path d="M14 29.5H96A10.5 10.5 0 0 1 106.5 40V70A6.5 6.5 0 0 1 100 76.5H93A6.5 6.5 0 0 1 86.5 70V69A4 4 0 0 0 82.5 65H27.5A4 4 0 0 0 23.5 69V70A6.5 6.5 0 0 1 17 76.5H10A6.5 6.5 0 0 1 3.5 70V40A10.5 10.5 0 0 1 14 29.5Z" />
        <Path d="M14 28 22.5 10C24.5 5.5 27 3.5 32 3.5H78C83 3.5 85.5 5.5 87.5 10L96 28" />
        <Path d="M18 47H25M85 47H92" strokeWidth={7.5} />
      </G>
    </Svg>
  );
}

const lines = {
  road: 'M6.5 3 1.5 21M17.5 3 22.5 21M12 3V5.5M12 10.5V14M12 18.5V21',
  document:
    'M14 2.5H6.5A2.5 2.5 0 0 0 4 5V19A2.5 2.5 0 0 0 6.5 21.5H17.5A2.5 2.5 0 0 0 20 19V8.5ZM14 2.5V6.5A2 2 0 0 0 16 8.5H20M8.5 13H15.5M8.5 17H15.5',
  shield: 'M12 1.8 3.5 5V11.5C3.5 16.5 7 20 12 22.2 17 20 20.5 16.5 20.5 11.5V5Z',
  checklist:
    'M8 4.5H5.5A2 2 0 0 0 3.5 6.5V20A2 2 0 0 0 5.5 22H18.5A2 2 0 0 0 20.5 20V6.5A2 2 0 0 0 18.5 4.5H16M8 7V4.5H10A2 2 0 0 1 14 4.5H16V7ZM7.5 12 8.8 13.3 11.2 10.9M14 12H16.5M7.5 17 8.8 18.3 11.2 15.9M14 17H16.5',
  gear: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z',
  leave: 'M14 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H14M9 12H21.5M17 7.5 21.5 12 17 16.5',
  menu: 'M3 6H21M3 12H21M3 18H21',
  close: 'M4 4 20 20M20 4 4 20',
  back: 'M21 12H3M10.5 4.5 3 12 10.5 19.5',
  plus: 'M12 4V20M4 12H20',
};

export type IconName = keyof typeof lines;

export function Icon({
  name,
  size,
  color,
  thick = 1.7,
}: {
  name: IconName;
  size: number;
  color: string;
  thick?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <G
        fill="none"
        stroke={color}
        strokeWidth={thick}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d={lines[name]} />
        {name === 'gear' ? <Circle cx={12} cy={12} r={3} /> : null}
      </G>
    </Svg>
  );
}
