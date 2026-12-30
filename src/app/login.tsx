import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import { GoogleLogo } from '../components/art';
import { RobotCheck, robotKey } from '../components/robot-check';
import { PageScroll } from '../components/page-scroll';
import { Button, ErrorText, Field, SampleNote } from '../components/ui';
import { themed } from '../theme';

/** A white card on the warm background, like the welcome page. */
function Card({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return (
    <PageScroll
      keepOpen
      style={styles.page}
      contentContainerStyle={styles.around}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View style={styles.card}>{children}</View>
    </PageScroll>
  );
}

export default function Login() {
  const styles = useStyles();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const [googleReady, setGoogleReady] = useState(false);
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    // The button only appears once Google sign-in is set up, so it can never be a dead end.
    backend.googleReady().then(setGoogleReady, () => {});
  }, []);

  const [robotAnswer, setRobotAnswer] = useState('');
  const [round, setRound] = useState(0);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    backend.googleFailed().then((failed) => {
      if (failed) {
        setGoogleError('Google sign-in did not finish. Try again, or use a code by email.');
        // Take the problem out of the address, so refreshing the page does not repeat it.
        router.setParams({ code: undefined, error: undefined });
        router.setParams({ error_code: undefined, error_description: undefined });
      }
      // Opening or refreshing this address directly starts at the welcome page instead.
      else if (!router.canGoBack()) return router.replace('/');
      setChecked(true);
    });
  }, []);

  async function sendCode() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter an email address, like name@example.com.');
      return;
    }
    if (robotKey && !backend.isSample && !robotAnswer) {
      setError('Finish the robot check first, then press the button again.');
      return;
    }
    setError('');
    try {
      await backend.sendCode('email', email, robotAnswer || undefined);
      setCode('');
      setCodeSent(true);
    } catch (problem) {
      setError(messageFor(problem));
    } finally {
      // Each answer works once, so get a fresh one ready.
      setRobotAnswer('');
      setRound((n) => n + 1);
    }
  }

  async function checkCode() {
    if (!/^\d{6}$/.test(code)) {
      setError('Enter all 6 digits.');
      return;
    }
    setError('');
    try {
      await backend.checkCode('email', email, code);
    } catch (problem) {
      setError(messageFor(problem));
    }
  }

  if (!checked) return null;

  const robotCheck =
    robotKey && !backend.isSample ? <RobotCheck key={round} onAnswer={setRobotAnswer} /> : null;

  if (codeSent) {
    return (
      <Card>
        <Text accessibilityRole="header" style={styles.title}>
          Enter your code
        </Text>
        {backend.isSample ? null : (
          <Text style={styles.intro}>We sent a 6-digit code to {email.trim()}.</Text>
        )}
        <SampleNote>
          This is a preview, so no code was sent. Type any 6 digits to continue.
        </SampleNote>
        <Field
          key="code"
          label="6-digit code"
          value={code}
          onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
          onSubmitEditing={checkCode}
          error={error}
          placeholder="123456"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
        />
        <Button label="Sign in" onPress={checkCode} />
        {robotCheck}
        <Button kind="quiet" label="Send a new code" onPress={sendCode} />
        <Button
          kind="quiet"
          label="Use a different email"
          onPress={() => {
            setCodeSent(false);
            setCode('');
            setError('');
          }}
        />
      </Card>
    );
  }

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        Sign in
      </Text>
      <Text style={styles.intro}>
        Add your plate and we email you when a new ticket appears and before one is due. New here?
        Your account is made the first time you sign in.
      </Text>
      <ErrorText>{googleError}</ErrorText>
      {googleReady ? (
        <View style={styles.google}>
          <Button
            kind="outline"
            label="Continue with Google"
            icon={<GoogleLogo size={22} />}
            onPress={async () => {
              setGoogleError('');
              try {
                await backend.signInWithGoogle();
              } catch (problem) {
                setGoogleError(messageFor(problem));
              }
            }}
          />
          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.or}>or get a code by email</Text>
            <View style={styles.line} />
          </View>
        </View>
      ) : null}
      <Field
        key="email"
        label="Email address"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={sendCode}
        error={error}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
      />
      {robotCheck}
      <Button label="Send me a code" onPress={sendCode} />
      <Button kind="quiet" label="Privacy" onPress={() => router.push('/privacy')} />
      <Button kind="quiet" label="Back to the welcome page" onPress={() => router.dismissTo('/')} />
      <SampleNote>Preview: use a made-up address. Nothing you type is sent or saved.</SampleNote>
    </Card>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, backgroundColor: colors.backdrop },
  around: { padding: 16, paddingBottom: 40, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 520,
    gap: 20,
    padding: 28,
    borderRadius: 20,
    backgroundColor: colors.card,
    boxShadow: '0 4px 20px rgba(120, 85, 0, 0.12)',
  },
  title: {
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '900',
    letterSpacing: -1.2,
    color: colors.ink,
  },
  intro: { fontSize: 17, lineHeight: 25, color: colors.muted },
  google: { gap: 20 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: colors.line },
  or: { fontSize: 15, color: colors.muted, textAlign: 'center' },
}));
