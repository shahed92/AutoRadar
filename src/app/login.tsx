import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import { Button, ErrorText, Field, SampleNote, Screen } from '../components/ui';
import { themed } from '../theme';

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

  async function sendCode() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter an email address, like name@example.com.');
      return;
    }
    setError('');
    try {
      await backend.sendCode('email', email);
      setCode('');
      setCodeSent(true);
    } catch (problem) {
      setError(messageFor(problem));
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

  if (codeSent) {
    return (
      <Screen>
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
      </Screen>
    );
  }

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Sign in
      </Text>
      <Text style={styles.intro}>
        Add your plate and we email you when a new ticket appears and before one is due. New here?
        Your account is made the first time you sign in.
      </Text>
      {googleReady ? (
        <View style={styles.google}>
          <Button
            kind="outline"
            label="Continue with Google"
            onPress={async () => {
              setGoogleError('');
              try {
                await backend.signInWithGoogle();
              } catch (problem) {
                setGoogleError(messageFor(problem));
              }
            }}
          />
          <ErrorText>{googleError}</ErrorText>
          <Text style={styles.or}>or get a code by email</Text>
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
      <Button kind="outline" label="Send me a code" onPress={sendCode} />
      {router.canGoBack() ? null : (
        <Button kind="quiet" label="About AutoRadar" onPress={() => router.replace('/')} />
      )}
      <SampleNote>Preview: use a made-up address. Nothing you type is sent or saved.</SampleNote>
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  title: { fontSize: 34, lineHeight: 38, fontWeight: '800', color: colors.ink },
  intro: { fontSize: 17, lineHeight: 25, color: colors.muted },
  google: { gap: 12 },
  or: { fontSize: 15, color: colors.muted, textAlign: 'center' },
}));
