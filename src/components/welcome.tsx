// What the home page shows to people who are not signed in.
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  type PressableProps,
  type ScrollView,
  type StyleProp,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Arrow, CarScene, FeatureIcon } from './art';
import { Logo } from './icons';
import { PageScroll } from './page-scroll';
import { ThemeButton } from './ui';
import { brand, themed, useTheme } from '../theme';

const features = [
  { icon: 'ticket', label: 'Ticket lookup' },
  { icon: 'mail', label: 'Email reminders' },
  { icon: 'car', label: 'Multiple vehicles' },
] as const;

const steps = [
  { title: 'Add your car', text: 'Sign in and enter your plate and state. That is all we need.' },
  {
    title: 'We check NYC every day',
    text: 'Each morning we look for new parking and camera tickets in the city’s public records.',
  },
  {
    title: 'You get an email',
    text: 'We write when a new ticket appears, and again when one is due within 7 days.',
  },
];

// From this width on, the text sits beside the car. Below it, everything is in one column.
const WIDE = 900;
const TABLET = 600;
const CONTENT = 1200;

/** Like CSS clamp(): grows from one size to another between two window widths, and then stops. */
function fluid(width: number, from: number, to: number, small: number, large: number) {
  const share = Math.min(1, Math.max(0, (width - from) / (to - from)));
  return Math.round(small + (large - small) * share);
}

/** Something to press. In a browser it also reacts to the mouse, and shows a ring for keyboards. */
function Press({
  style,
  hoverStyle,
  ...props
}: Omit<PressableProps, 'style'> & { style: StyleProp<ViewStyle>; hoverStyle: ViewStyle }) {
  const styles = useStyles();
  const [hovered, setHovered] = useState(false);
  const [ring, setRing] = useState(false);
  return (
    <Pressable
      {...props}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={(event) => {
        // Only for keyboards, not after a click. Phone apps have no "matches".
        const target = event.target as unknown as { matches?: (selector: string) => boolean };
        setRing(target.matches?.(':focus-visible') ?? false);
      }}
      onBlur={() => setRing(false)}
      style={({ pressed }) => [
        styles.press,
        style,
        hovered && hoverStyle,
        ring && styles.ring,
        pressed && { opacity: 0.7 },
      ]}
    />
  );
}

function TextLink({
  label,
  onPress,
  size = 16,
  strong,
}: {
  label: string;
  onPress: () => void;
  size?: number;
  strong?: boolean;
}) {
  const styles = useStyles();
  return (
    <Press
      accessibilityRole="link"
      onPress={onPress}
      style={styles.linkArea}
      hoverStyle={{ opacity: 0.65 }}
    >
      <Text style={[strong ? styles.linkStrong : styles.link, { fontSize: size }]}>{label}</Text>
    </Press>
  );
}

function ActionButton({
  label,
  onPress,
  main,
}: {
  label: string;
  onPress: () => void;
  main?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.button, main ? styles.buttonMain : styles.buttonOutline]}
      hoverStyle={main ? { opacity: 0.88 } : { backgroundColor: colors.field }}
    >
      <Text style={[styles.buttonText, main && { color: brand.onYellow }]}>{label}</Text>
      {main ? <Arrow size={18} /> : null}
    </Press>
  );
}

export function Welcome() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const tablet = !wide && width >= TABLET;
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [stepsTop, setStepsTop] = useState(0);
  const signIn = () => router.push('/login');
  const search = () => router.push('/search');

  const titleSize = wide ? fluid(width, WIDE, CONTENT, 56, 64) : fluid(width, 375, 768, 38, 48);
  const carWidth = wide
    ? fluid(width, WIDE, CONTENT, 400, 560)
    : Math.min(width - 32, fluid(width, 375, 768, 280, 360));

  const name = (
    <View style={styles.brand}>
      <Logo size={36} />
      <Text style={[styles.brandName, { fontSize: wide ? 26 : 24 }]}>AutoRadar</Text>
    </View>
  );

  const words = (
    <View style={wide ? styles.words : styles.wordsCentered}>
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          {
            fontSize: titleSize,
            lineHeight: Math.round(titleSize * 1.05),
            letterSpacing: titleSize * -0.03,
          },
          !wide && styles.centered,
        ]}
      >
        Drive more.{'\n'}
        <Text style={{ color: colors.yellow }}>Worry less.</Text>
      </Text>
      <Text style={[styles.intro, wide ? styles.introWide : styles.centered]}>
        Check NYC parking and camera tickets. Get reminders before payments are due.
      </Text>
      <View style={[styles.actions, (wide || tablet) && styles.actionsRow]}>
        <ActionButton label="Get started" onPress={signIn} main />
        <ActionButton label="Check tickets" onPress={search} />
      </View>
      {wide ? (
        <Text style={[styles.note, { marginTop: 16 }]}>No account needed to check tickets.</Text>
      ) : (
        <View style={styles.account}>
          <Text style={styles.note}>Already have an account?</Text>
          <TextLink label="Sign in" onPress={signIn} size={14} strong />
        </View>
      )}
    </View>
  );

  const featureList = (
    <View style={wide ? styles.features : tablet ? styles.featuresTablet : styles.featuresPhone}>
      {features.map(({ icon, label }, i) => (
        <View
          key={icon}
          style={[
            styles.feature,
            (wide || tablet) && styles.featureInRow,
            (wide || tablet) && i > 0 && styles.featureLine,
          ]}
        >
          <FeatureIcon name={icon} size={28} />
          <Text style={styles.featureName}>{label}</Text>
        </View>
      ))}
    </View>
  );

  const howItWorks = (
    <View style={{ gap: 24 }}>
      <Text accessibilityRole="header" style={styles.heading}>
        How it works
      </Text>
      <View style={wide || tablet ? styles.stepsRow : styles.steps}>
        {steps.map(({ title, text }, i) => (
          <View
            key={title}
            style={[styles.step, (wide || tablet) && { flex: 1 }, tablet && styles.stepUpright]}
          >
            <View style={styles.number}>
              <Text style={styles.numberText}>{i + 1}</Text>
            </View>
            <View style={tablet ? styles.stepTextUpright : styles.stepText}>
              <Text style={styles.stepName}>{title}</Text>
              <Text style={styles.detail}>{text}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const privacy = <TextLink label="Privacy" size={14} onPress={() => router.push('/privacy')} />;

  if (!wide) {
    return (
      <PageScroll
        style={{ flex: 1, backgroundColor: colors.card }}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 32 }}
      >
        <View style={[styles.narrow, tablet && { paddingHorizontal: 32 }]}>
          <View style={styles.narrowBar}>
            {name}
            <View style={styles.narrowTheme}>
              <ThemeButton />
            </View>
          </View>
          <View style={styles.narrowCar}>
            <CarScene width={carWidth} phone />
          </View>
          {words}
          <View style={styles.more}>
            {featureList}
            {howItWorks}
            <View style={{ alignItems: 'flex-start' }}>{privacy}</View>
          </View>
        </View>
      </PageScroll>
    );
  }

  const cardWidth = Math.min(width - 48, CONTENT);
  return (
    <PageScroll ref={page} style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.card, { width: cardWidth }]}>
        <View style={styles.bar}>
          {name}
          <View style={styles.links}>
            <TextLink
              label="How it works"
              onPress={() => page.current?.scrollTo({ y: stepsTop - 24, animated: true })}
            />
            <TextLink label="Sign in" onPress={signIn} strong />
            <ThemeButton />
          </View>
        </View>
        <View style={styles.hero}>
          {words}
          <CarScene width={carWidth} phone={false} />
        </View>
        {featureList}
      </View>

      <View
        style={[styles.card, { width: cardWidth, padding: 40 }]}
        onLayout={(event) => setStepsTop(event.nativeEvent.layout.y)}
      >
        {howItWorks}
      </View>
      {privacy}
    </PageScroll>
  );
}

// Spacing goes in steps of 8. Sizes are plain pixels, so nothing grows with the window by surprise.
const useStyles = themed((colors) => ({
  press: { transitionProperty: 'opacity, background-color', transitionDuration: '150ms' } as object,
  ring: { outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2, outlineColor: colors.ink },
  page: { flex: 1, backgroundColor: colors.backdrop },
  pageContent: { alignItems: 'center', gap: 24, paddingVertical: 24 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.sideLine,
  },
  bar: {
    height: 72,
    paddingHorizontal: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  links: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandName: { fontWeight: '800', letterSpacing: -0.5, color: colors.ink },
  linkArea: { minHeight: 44, justifyContent: 'center', borderRadius: 8 },
  link: { fontWeight: '500', color: colors.ink },
  linkStrong: { fontWeight: '600', textDecorationLine: 'underline', color: colors.ink },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 40,
    paddingRight: 24,
    paddingVertical: 40,
    gap: 24,
  },
  words: { flex: 1, alignItems: 'flex-start' },
  wordsCentered: { alignItems: 'center' },
  centered: { textAlign: 'center' },
  title: { fontWeight: '800', color: colors.ink },
  intro: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    marginTop: 16,
    maxWidth: 440,
    color: colors.muted,
  },
  introWide: { fontSize: 18, lineHeight: 28 },
  actions: { alignSelf: 'stretch', gap: 8, marginTop: 24 },
  actionsRow: { flexDirection: 'row', alignSelf: 'auto', gap: 16, marginTop: 32 },
  button: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 24,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonMain: { backgroundColor: colors.yellow },
  buttonOutline: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  buttonText: { fontSize: 16, fontWeight: '700', color: colors.ink },
  note: { fontSize: 14, lineHeight: 20, color: colors.muted },
  account: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  features: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 88,
    marginHorizontal: 40,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  featuresTablet: { flexDirection: 'row' },
  featuresPhone: { gap: 16 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureInRow: { flex: 1, height: 32, justifyContent: 'center' },
  featureLine: { borderLeftWidth: 1, borderLeftColor: colors.line },
  featureName: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: colors.ink },
  narrow: { width: '100%', maxWidth: 768, alignSelf: 'center', paddingHorizontal: 16 },
  narrowBar: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  narrowTheme: { position: 'absolute', right: 0 },
  narrowCar: { alignItems: 'center', marginTop: 8, marginBottom: 16 },
  more: {
    marginTop: 24,
    paddingTop: 24,
    gap: 40,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  heading: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: colors.ink },
  steps: { gap: 24 },
  stepsRow: { flexDirection: 'row', gap: 32 },
  step: { flexDirection: 'row', gap: 16 },
  stepUpright: { flexDirection: 'column' },
  stepText: { flex: 1, gap: 4 },
  stepTextUpright: { gap: 4 },
  stepName: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: colors.ink },
  number: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 14, fontWeight: '700', color: brand.onYellow },
  detail: { fontSize: 14, lineHeight: 22, color: colors.muted },
}));
