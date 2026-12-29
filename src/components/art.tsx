// The drawings: logo, small icons, and the car scene on the welcome page.
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { brand, themed, useTheme } from '../theme';

const dark = brand.onYellow;

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <Circle cx={20} cy={20} r={20} fill={brand.yellow} />
      <G fill="none" stroke={dark} strokeWidth={2.6} strokeLinecap="round">
        <Path d="M29.2 10.8A13 13 0 1 0 32.6 16.8" />
        <Path d="M25.3 14.7A7.5 7.5 0 1 0 27.3 18.2" />
        <Line x1={20} y1={20} x2={30.5} y2={9.5} stroke="#ffffff" />
      </G>
      <Circle cx={20} cy={20} r={2.6} fill={dark} />
    </Svg>
  );
}

const paths = {
  ticket:
    'M3.5 6.500h17a1 1 0 0 1 1 1v2.300a2.3 2.3 0 0 0 0 4.400v2.300a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-2.300a2.3 2.3 0 0 0 0-4.400V7.500a1 1 0 0 1 1-1Z',
  mail: 'M4 5h16a1.8 1.8 0 0 1 1.8 1.800v10.400A1.8 1.8 0 0 1 20 19H4a1.8 1.8 0 0 1-1.8-1.800V6.800A1.8 1.8 0 0 1 4 5ZM2.8 6.5 12 13l9.2-6.5',
  car: 'M3 11 5.3 5.800A2 2 0 0 1 7.1 4.600h9.800a2 2 0 0 1 1.8 1.200L21 11M1.8 13A2 2 0 0 1 3.8 11h16.400a2 2 0 0 1 2 2v4.500H1.800ZM3.6 17.500v2.200h2.600v-2.200M17.8 17.500v2.200h2.600v-2.200M5.5 14.200h1.200M17.3 14.200h1.2',
};

/** Yellow icons with a thick outline, as in the design. */
export function FeatureIcon({ name, size }: { name: keyof typeof paths; size: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d={paths[name]}
        transform={name === 'ticket' ? 'rotate(-12 12 12)' : undefined}
        fill={brand.yellow}
        stroke={colors.ink}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Google's own logo, which their rules ask sign-in buttons to show. */
export function GoogleLogo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

export function Arrow({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d="M2.5 12h18.500M13.5 4.5 21 12l-7.5 7.5"
        fill="none"
        stroke={dark}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SunMoon({ showing, color }: { showing: 'sun' | 'moon'; color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" aria-hidden>
      <G fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {showing === 'sun' ? (
          <Path d="M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        ) : (
          <Path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
        )}
      </G>
    </Svg>
  );
}

// The scene was drawn on a 680 by 495 canvas. Everything is placed as a share of that.
const WIDTH = 680;
const HEIGHT = 495;
const place = (x: number, y: number, width: number, height: number) =>
  ({
    position: 'absolute',
    left: `${(x / WIDTH) * 100}%`,
    top: `${(y / HEIGHT) * 100}%`,
    width: `${(width / WIDTH) * 100}%`,
    height: `${(height / HEIGHT) * 100}%`,
  }) as const;

/** On a phone the reminder card is a little larger compared with the car. */
export function CarScene({ width, phone }: { width: number; phone: boolean }) {
  const u = (width / WIDTH) * (phone ? 1.15 : 1);
  const { name, colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      style={{ width, height: (width / WIDTH) * HEIGHT }}
      accessible
      accessibilityRole="image"
      accessibilityLabel="A car in front of the New York skyline, with a reminder: payment due in 7 days"
    >
      <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={brand.yellow} stopOpacity={name === 'dark' ? 0.18 : 0.17} />
            <Stop offset="1" stopColor={brand.yellow} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="shadow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#000000" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={40} y={0} width={620} height={360} fill="url(#glow)" />
      </Svg>
      <Image source={require('../../assets/skyline.webp')} style={place(0, 0, 694, 295)} />
      <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <G fill="none" stroke={brand.yellow} strokeWidth={2.5}>
          <Ellipse cx={339} cy={403} rx={336} ry={76} />
          <Ellipse cx={338} cy={396} rx={294} ry={57} />
        </G>
        <Ellipse cx={345} cy={398} rx={265} ry={34} fill="url(#shadow)" />
        {[
          [89, 453],
          [526, 466],
        ].map(([x, y]) => (
          <G key={x}>
            <Circle cx={x} cy={y} r={20} fill={brand.yellow} opacity={0.25} />
            <Circle
              cx={x}
              cy={y}
              r={8}
              fill={colors.surface}
              stroke={brand.yellow}
              strokeWidth={6}
            />
          </G>
        ))}
      </Svg>
      <Image source={require('../../assets/car.webp')} style={place(70, 175, 560, 270)} />
      <View style={[styles.noticeRow, { top: (width / WIDTH) * (phone ? 32 : 61) }]}>
        <View
          style={[
            styles.notice,
            { gap: 16 * u, borderRadius: 12 * u, paddingHorizontal: 17 * u, height: 61 * u },
          ]}
        >
          <Svg width={42 * u} height={42 * u} viewBox="0 0 24 24">
            <Path
              d="M12 2a1.8 1.8 0 0 0-1.8 1.8v.5A6.5 6.5 0 0 0 5.5 10.500v4L3.5 17.500h17L18.5 14.500v-4a6.5 6.5 0 0 0-4.7-6.200v-.5A1.8 1.8 0 0 0 12 2ZM9.5 19.500a2.5 2.5 0 0 0 5 0Z"
              fill={brand.yellow}
            />
          </Svg>
          <Text numberOfLines={1} style={[styles.noticeText, { fontSize: 23.5 * u }]}>
            Payment due in 7 days
          </Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  noticeRow: { position: 'absolute', left: '20%', right: '8.5%', alignItems: 'center' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.raised,
    boxShadow: '0 4px 18px rgba(0, 0, 0, 0.14)',
  },
  noticeText: { fontWeight: '700', color: colors.ink },
}));
