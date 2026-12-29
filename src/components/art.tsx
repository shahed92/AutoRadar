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
  ticket: 'M3 7h18v3.2a1.9 1.9 0 0 0 0 3.6V17H3v-3.2a1.9 1.9 0 0 0 0-3.6ZM15 7v10',
  mail: 'M3 5.5h18v13H3ZM3.5 6.5l8.5 6.5 8.5-6.5',
  car: 'M4.5 11 6.3 6.2A1.8 1.8 0 0 1 8 5h8a1.8 1.8 0 0 1 1.7 1.2L19.5 11M3 12.5A1.5 1.5 0 0 1 4.5 11h15a1.5 1.5 0 0 1 1.5 1.5V17H3ZM5 17v2h2.5v-2M16.5 17v2H19v-2M6.5 14h1.5M16 14h1.5',
};

/** Yellow icons with an outline, as in the design. */
export function FeatureIcon({ name, size = 40 }: { name: keyof typeof paths; size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d={paths[name]}
        fill={brand.yellow}
        stroke={colors.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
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

export function CarScene() {
  const { name, colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      style={styles.scene}
      accessible
      accessibilityRole="image"
      accessibilityLabel="A car in front of the New York skyline, with a reminder: payment due in 7 days"
    >
      <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={brand.yellow} stopOpacity={name === 'dark' ? 0.2 : 0.26} />
            <Stop offset="1" stopColor={brand.yellow} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="shadow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor="#000000" stopOpacity={0.55} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={40} y={0} width={620} height={360} fill="url(#glow)" />
      </Svg>
      <Image source={require('../../assets/skyline.webp')} style={place(0, 0, 680, 295)} />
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
      <View style={styles.noticeRow}>
        <View style={styles.notice}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path
              d="M12 2a1.8 1.8 0 0 0-1.8 1.8v.5A6.5 6.5 0 0 0 5.5 10.500v4L3.500 17.500h17L18.500 14.500v-4a6.500 6.500 0 0 0-4.700-6.200v-.5A1.800 1.800 0 0 0 12 2ZM9.500 19.500a2.500 2.500 0 0 0 5 0Z"
              fill={brand.yellow}
            />
          </Svg>
          <Text style={styles.noticeText}>Payment due in 7 days</Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((colors) => ({
  scene: { width: '100%', aspectRatio: WIDTH / HEIGHT },
  noticeRow: { position: 'absolute', top: '11%', left: '16%', right: '6%', alignItems: 'center' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.raised,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    boxShadow: '0 4px 18px rgba(0, 0, 0, 0.14)',
  },
  noticeText: { fontSize: 15, fontWeight: '700', color: colors.ink },
}));
