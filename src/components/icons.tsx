// The logo and the line icons used in the menu.
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '../theme';

/** A car under two radar arcs. On light pages it sits on a dark tile, so the yellow stays clear. */
export function Logo({ size = 40 }: { size?: number }) {
  const { name } = useTheme();
  const tile = name === 'light';
  return (
    <Svg
      width={size}
      height={size}
      viewBox={tile ? '89 95 1072 1072' : '188 195 872 872'}
      aria-hidden
    >
      {tile ? <Rect x={89} y={95} width={1072} height={1072} rx={230} fill="#0a0b0e" /> : null}
      <G fill="none" stroke="#fecd04" strokeWidth={74} strokeLinecap="round">
        <Path d="M236 567A393.6 393.6 0 0 1 1012 567" />
        <Path d="M374 563A265 265 0 0 1 874 563" />
      </G>
      <Path
        fill="#fecd04"
        fillRule="evenodd"
        d="M625 546C560 546 510 549 484 557C455 565 433 583 416 610L362 701C355 684 342 675 325 675H298C268 675 251 691 251 710C251 729 266 743 288 743H320C284 768 262 803 262 846V943C262 964 273 980 291 986V1025C291 1046 307 1061 328 1061H372C393 1061 408 1046 408 1025V987H844V1025C844 1046 860 1061 881 1061H923C944 1061 960 1046 960 1025V985C978 979 989 964 989 943V846C989 803 967 768 931 743H964C986 743 1001 729 1001 710C1001 691 984 676 950 676H927C910 676 897 684 890 701L837 610C820 583 798 565 769 557C743 549 690 546 625 546ZM387 731H865L807 625C797 607 785 598 768 595C740 590 690 588 625 588C560 588 512 590 487 595C470 598 456 607 446 625ZM332 804L455 833C467 836 474 842 480 852L488 866C494 877 488 885 476 885H360C345 885 334 877 327 864C320 850 315 836 311 824C308 811 317 801 332 804ZM919 804L799 833C787 836 780 842 774 852L767 866C761 877 767 885 779 885H892C907 885 918 877 925 864C932 850 936 836 940 824C943 811 934 801 919 804Z"
      />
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
  dashboard: 'M3.5 3.5H10V12H3.5ZM14 3.5H20.5V8H14ZM14 12H20.5V20.5H14ZM3.5 16H10V20.5H3.5Z',
  ticket:
    'M3 8.5V6.5A1.5 1.5 0 0 1 4.5 5H19.5A1.5 1.5 0 0 1 21 6.5V8.5A3.5 3.5 0 0 0 21 15.5V17.5A1.5 1.5 0 0 1 19.5 19H4.5A1.5 1.5 0 0 1 3 17.5V15.5A3.5 3.5 0 0 0 3 8.5ZM10 9.5H14M10 14.5H14',
  camera:
    'M8.5 5 7 7.5H4.5A2 2 0 0 0 2.5 9.5V18A2 2 0 0 0 4.5 20H19.5A2 2 0 0 0 21.5 18V9.5A2 2 0 0 0 19.5 7.5H17L15.5 5ZM15.7 13.5A3.7 3.7 0 1 1 8.3 13.5 3.7 3.7 0 0 1 15.7 13.5Z',
  picture:
    'M5 3.5H19A1.5 1.5 0 0 1 20.5 5V19A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5ZM3.5 16.5 8.5 11.5 16.5 20.5M13.5 16.5 16 14 20.5 18.5M16.7 8.5A1.2 1.2 0 1 1 14.3 8.5 1.2 1.2 0 0 1 16.7 8.5Z',
  pencil: 'M4 20 5 15.5 16 4.5A2.1 2.1 0 0 1 19.5 8L8.5 19ZM14 6.5 17.5 10',
  check: 'M4.5 12.5 9.5 17.5 19.5 7',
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
