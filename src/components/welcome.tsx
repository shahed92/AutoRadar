// What the home page shows to people who are not signed in.
import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CarScene, FeatureIcon, Logo } from './art';
import { Button, ThemeButton } from './ui';
import { brand, themed } from '../theme';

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
  strong,
}: {
  label: string;
  onPress: () => void;
  strong?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.linkArea}>
      <Text style={[styles.link, strong && styles.linkStrong]}>{label}</Text>
    </Pressable>
  );
}

export function Welcome() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 900;
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [stepsTop, setStepsTop] = useState(0);
  const signIn = () => router.push('/login');

  const text = (
    <View style={[styles.words, wide && styles.wordsWide]}>
      <Text accessibilityRole="header" style={[styles.title, wide && styles.titleWide]}>
        Drive more.{'\n'}
        <Text style={{ color: brand.yellow }}>Worry less.</Text>
      </Text>
      <Text style={[styles.intro, wide && styles.introWide]}>
        Check NYC parking and camera tickets. Get reminders before payments are due.
      </Text>
      <View style={wide ? styles.buttonsWide : styles.buttons}>
        <Button label="Get started →" accessibilityLabel="Get started" onPress={signIn} />
        <Button kind="outline" label="Check tickets" onPress={() => router.push('/search')} />
      </View>
      <Text style={[styles.note, wide && { textAlign: 'left' }]}>
        No account needed to check tickets.
      </Text>
      {wide ? null : (
        <View style={styles.account}>
          <Text style={styles.note}>Already have an account?</Text>
          <TextLink label="Sign in" onPress={signIn} strong />
        </View>
      )}
    </View>
  );

  return (
    <ScrollView
      ref={page}
      style={styles.page}
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + 40 }}
    >
      <View style={wide && styles.barWide}>
        <View style={[styles.width, styles.bar]}>
          <View style={styles.brand}>
            <Logo size={wide ? 48 : 40} />
            <Text style={[styles.brandName, wide && { fontSize: 28 }]}>AutoRadar</Text>
          </View>
          <View style={styles.links}>
            {wide ? (
              <>
                <TextLink
                  label="How it works"
                  onPress={() => page.current?.scrollTo({ y: stepsTop, animated: true })}
                />
                <TextLink label="Sign in" onPress={signIn} strong />
              </>
            ) : null}
            <ThemeButton />
          </View>
        </View>
      </View>

      <View style={[styles.width, wide ? styles.heroWide : styles.hero]}>
        {wide ? text : null}
        <View style={wide ? styles.sceneWide : styles.scene}>
          <CarScene />
        </View>
        {wide ? null : text}
      </View>

      <View style={styles.width}>
        <View style={[styles.features, wide && styles.featuresWide]}>
          {features.map(({ icon, label }, i) => (
            <View
              key={icon}
              style={[
                styles.feature,
                wide && styles.featureWide,
                wide && i > 0 && styles.featureLine,
              ]}
            >
              <FeatureIcon name={icon} />
              <Text style={styles.featureName}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View
        style={[styles.width, styles.how]}
        onLayout={(event) => setStepsTop(event.nativeEvent.layout.y)}
      >
        <Text accessibilityRole="header" style={styles.heading}>
          How it works
        </Text>
        <View style={wide ? styles.stepsWide : styles.steps}>
          {steps.map(({ title, text: detail }, i) => (
            <View key={title} style={[styles.step, wide && { flex: 1 }]}>
              <View style={styles.number}>
                <Text style={styles.numberText}>{i + 1}</Text>
              </View>
              <View style={styles.stepText}>
                <Text style={styles.featureName}>{title}</Text>
                <Text style={styles.detail}>{detail}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, backgroundColor: colors.surface },
  width: { width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: 20 },
  barWide: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 10 },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 64,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandName: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5, color: colors.ink },
  links: { flexDirection: 'row', alignItems: 'center', gap: 28 },
  linkArea: { minHeight: 44, justifyContent: 'center' },
  link: { fontSize: 17, color: colors.ink },
  linkStrong: { fontWeight: '700', textDecorationLine: 'underline' },
  hero: { gap: 12 },
  heroWide: { flexDirection: 'row', alignItems: 'center', gap: 24, paddingVertical: 40 },
  scene: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  sceneWide: { flex: 1.25 },
  words: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 16 },
  wordsWide: { flex: 1, maxWidth: 520 },
  title: {
    fontSize: 46,
    lineHeight: 50,
    fontWeight: '900',
    letterSpacing: -1.5,
    textAlign: 'center',
    color: colors.ink,
  },
  titleWide: { fontSize: 76, lineHeight: 82, letterSpacing: -3, textAlign: 'left' },
  intro: { fontSize: 19, lineHeight: 27, textAlign: 'center', color: colors.ink },
  introWide: { fontSize: 24, lineHeight: 34, textAlign: 'left' },
  buttons: { gap: 12, marginTop: 4 },
  buttonsWide: { flexDirection: 'row', gap: 14, marginTop: 8 },
  note: { fontSize: 16, lineHeight: 22, textAlign: 'center', color: colors.muted },
  account: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  features: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 16,
    paddingTop: 20,
    gap: 12,
  },
  featuresWide: { flexDirection: 'row', gap: 0, marginTop: 0, paddingTop: 28 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52 },
  featureWide: { flex: 1, justifyContent: 'center' },
  featureLine: { borderLeftWidth: 1, borderLeftColor: colors.line },
  featureName: { fontSize: 19, lineHeight: 25, fontWeight: '700', color: colors.ink },
  how: { paddingTop: 56, gap: 24 },
  heading: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.ink,
  },
  steps: { gap: 24 },
  stepsWide: { flexDirection: 'row', gap: 32 },
  step: { flexDirection: 'row', gap: 16 },
  stepText: { flex: 1, gap: 4 },
  number: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: brand.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 18, fontWeight: '800', color: brand.onYellow },
  detail: { fontSize: 17, lineHeight: 25, color: colors.muted },
}));
