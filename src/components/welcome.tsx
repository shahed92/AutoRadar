// What the home page shows to people who are not signed in.
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, type ScrollView, Text, useWindowDimensions, View } from 'react-native';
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

function TextLink({
  label,
  onPress,
  size,
  strong,
}: {
  label: string;
  onPress: () => void;
  size: number;
  strong?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.linkArea}>
      <Text style={[strong ? styles.linkStrong : styles.link, { fontSize: size }]}>{label}</Text>
    </Pressable>
  );
}

function BigButton({
  label,
  onPress,
  u,
  main,
  children,
}: {
  label: string;
  onPress: () => void;
  u: number;
  main?: boolean;
  children?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        main ? styles.buttonMain : styles.buttonOutline,
        {
          height: Math.max(48, 60 * u),
          borderRadius: 12 * u,
          paddingHorizontal: (main ? 32 : 25) * u,
          gap: 12 * u,
        },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          main && { color: brand.onYellow },
          { fontSize: Math.max(17, 26 * u) },
        ]}
      >
        {label}
      </Text>
      {children}
    </Pressable>
  );
}

// The design was drawn as a card 1215 wide and 802 tall for computers, and a phone screen 376 wide.
// Every size below is from that drawing, times u, so the page keeps its proportions.
const CARD = { width: 1215, height: 802 };
const PHONE = 376;

export function Welcome() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const wide = window.width >= 900;
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [stepsTop, setStepsTop] = useState(0);
  const signIn = () => router.push('/login');
  const search = () => router.push('/search');

  // On a computer, the whole card should fit in the window, as long as it stays easy to read.
  const fitting = ((window.height - 64) * CARD.width) / CARD.height;
  const cardWidth = Math.min(window.width - 48, 1440, Math.max(1040, fitting));
  const u = wide ? cardWidth / CARD.width : Math.min(window.width, 480) / PHONE;

  const title = (
    <Text
      accessibilityRole="header"
      style={[
        styles.title,
        wide
          ? { fontSize: 96 * u, lineHeight: 89 * u, letterSpacing: -3 * u }
          : { fontSize: 55 * u, lineHeight: 53 * u, letterSpacing: -1.8 * u, textAlign: 'center' },
      ]}
    >
      Drive more.{'\n'}
      <Text style={{ color: colors.yellow }}>Worry less.</Text>
    </Text>
  );
  const intro = 'Check NYC parking and camera tickets. Get reminders before payments are due.';

  const howItWorks = (
    <View style={{ gap: 24 }}>
      <Text accessibilityRole="header" style={styles.heading}>
        How it works
      </Text>
      <View style={wide ? styles.stepsWide : styles.steps}>
        {steps.map(({ title: name, text }, i) => (
          <View key={name} style={[styles.step, wide && { flex: 1 }]}>
            <View style={styles.number}>
              <Text style={styles.numberText}>{i + 1}</Text>
            </View>
            <View style={styles.stepText}>
              <Text style={styles.stepName}>{name}</Text>
              <Text style={styles.detail}>{text}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  const privacy = <TextLink label="Privacy" size={16} onPress={() => router.push('/privacy')} />;

  if (!wide) {
    return (
      <PageScroll
        style={{ flex: 1, backgroundColor: styles.card.backgroundColor }}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 40 }}
      >
        <View style={[styles.phone, { width: PHONE * u, paddingHorizontal: 16 * u }]}>
          <View style={[styles.phoneBar, { height: 76 * u }]}>
            <Logo size={48 * u} />
            <Text style={[styles.brandName, { fontSize: 31 * u }]}>AutoRadar</Text>
            <View style={styles.phoneTheme}>
              <ThemeButton />
            </View>
          </View>
          <View style={{ alignItems: 'center', marginTop: 12 * u }}>
            <CarScene width={340 * u} phone />
          </View>
          <View style={{ marginTop: 8 * u }}>{title}</View>
          <Text
            style={[
              styles.intro,
              { fontSize: 21.5 * u, lineHeight: 27 * u, marginTop: 14 * u, textAlign: 'center' },
            ]}
          >
            {intro}
          </Text>
          <View style={{ gap: 12 * u, marginTop: 26 * u }}>
            <BigButton label="Get started" onPress={signIn} u={0.94 * u} main>
              <Arrow size={24 * u} />
            </BigButton>
            <BigButton label="Check tickets" onPress={search} u={0.94 * u} />
          </View>
          <View style={[styles.account, { marginTop: 12 * u }]}>
            <Text style={[styles.note, { fontSize: 18.5 * u }]}>Already have an account?</Text>
            <TextLink label="Sign in" onPress={signIn} size={18.5 * u} strong />
          </View>
          <View style={styles.phoneMore}>
            <View style={{ gap: 14 }}>
              {features.map(({ icon, label }) => (
                <View key={icon} style={styles.phoneFeature}>
                  <FeatureIcon name={icon} size={42} />
                  <Text style={[styles.featureName, { fontSize: 20 }]}>{label}</Text>
                </View>
              ))}
            </View>
            {howItWorks}
            {privacy}
          </View>
        </View>
      </PageScroll>
    );
  }

  return (
    <PageScroll
      ref={page}
      style={styles.page}
      contentContainerStyle={{ alignItems: 'center', gap: 32, paddingVertical: 32 }}
    >
      <View style={[styles.card, { width: cardWidth }]}>
        <View style={[styles.bar, { height: 101 * u, paddingHorizontal: 47 * u }]}>
          <View style={[styles.brand, { gap: 16 * u }]}>
            <Logo size={63 * u} />
            <Text style={[styles.brandName, { fontSize: 39 * u }]}>AutoRadar</Text>
          </View>
          <View style={[styles.brand, { gap: 44 * u }]}>
            <TextLink
              label="How it works"
              size={Math.max(17, 24 * u)}
              onPress={() => page.current?.scrollTo({ y: stepsTop - 32, animated: true })}
            />
            <TextLink label="Sign in" size={Math.max(17, 24 * u)} onPress={signIn} strong />
            <ThemeButton />
          </View>
        </View>

        <View style={{ height: 582 * u }}>
          <View style={{ position: 'absolute', left: 520 * u, top: 31 * u }}>
            <CarScene width={680 * u} phone={false} />
          </View>
          <View style={{ position: 'absolute', left: 41 * u, top: 82 * u }}>
            {title}
            <Text
              style={[
                styles.intro,
                { width: 470 * u, fontSize: 30 * u, lineHeight: 34 * u, marginTop: 24 * u },
              ]}
            >
              {intro}
            </Text>
            <View style={{ flexDirection: 'row', gap: 14 * u, marginTop: 38 * u }}>
              <BigButton label="Get started" onPress={signIn} u={u} main>
                <Arrow size={26 * u} />
              </BigButton>
              <BigButton label="Check tickets" onPress={search} u={u} />
            </View>
            <Text style={[styles.note, { fontSize: Math.max(16, 21 * u), marginTop: 17 * u }]}>
              No account needed to check tickets.
            </Text>
          </View>
        </View>

        <View style={[styles.features, { height: 118 * u, marginHorizontal: 37 * u }]}>
          {features.map(({ icon, label }, i) => (
            <View
              key={icon}
              style={[styles.feature, { gap: 20 * u, height: 54 * u }, i > 0 && styles.featureLine]}
            >
              <FeatureIcon name={icon} size={62 * u} />
              <Text style={[styles.featureName, { fontSize: 26 * u }]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[styles.card, { width: cardWidth, padding: 41 * u }]}
        onLayout={(event) => setStepsTop(event.nativeEvent.layout.y)}
      >
        {howItWorks}
      </View>
      {privacy}
    </PageScroll>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, backgroundColor: colors.backdrop },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    boxShadow: '0 4px 20px rgba(120, 85, 0, 0.12)',
  },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brand: { flexDirection: 'row', alignItems: 'center' },
  brandName: { fontWeight: '900', letterSpacing: -0.8, color: colors.ink },
  linkArea: { minHeight: 44, justifyContent: 'center' },
  link: { fontWeight: '600', letterSpacing: -0.3, color: colors.ink },
  linkStrong: {
    fontWeight: '700',
    letterSpacing: -0.3,
    textDecorationLine: 'underline',
    color: colors.ink,
  },
  title: { fontWeight: '900', color: colors.ink },
  intro: { fontWeight: '400', color: colors.ink },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buttonMain: { backgroundColor: colors.yellow },
  buttonOutline: { borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card },
  buttonText: { fontWeight: '800', letterSpacing: -0.4, color: colors.ink },
  note: { fontWeight: '400', color: colors.ink },
  features: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1.5,
    borderTopColor: colors.line,
  },
  feature: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  featureLine: { borderLeftWidth: 1.5, borderLeftColor: colors.border },
  featureName: { fontWeight: '600', letterSpacing: -0.4, color: colors.ink },
  phone: { alignSelf: 'center' },
  phoneBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  phoneTheme: { position: 'absolute', right: 0 },
  phoneMore: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 24,
    paddingTop: 24,
    gap: 40,
  },
  phoneFeature: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  account: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  heading: { fontSize: 30, lineHeight: 36, fontWeight: '800', color: colors.ink },
  steps: { gap: 24 },
  stepsWide: { flexDirection: 'row', gap: 32 },
  step: { flexDirection: 'row', gap: 16 },
  stepText: { flex: 1, gap: 4 },
  stepName: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.ink },
  number: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 18, fontWeight: '800', color: brand.onYellow },
  detail: { fontSize: 17, lineHeight: 25, color: colors.muted },
}));
