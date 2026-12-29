import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import { Button, colors, ErrorText, Field, SampleNote, Screen } from '../components/ui';
import { readSearch } from '../search';

export default function Login() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [queryError, setQueryError] = useState('');
  const [googleReady, setGoogleReady] = useState(false);
  const [googleError, setGoogleError] = useState('');

  useEffect(() => {
    // The button only appears once Google sign-in is set up, so it can never be a dead end.
    backend.googleReady().then(setGoogleReady, () => {});
  }, []);

  function search() {
    const wanted = readSearch(query);
    setQueryError(wanted ? '' : 'Enter a plate, or a 10-digit ticket number.');
    if (wanted) router.push({ pathname: '/search', params: { q: wanted.value } });
  }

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
        Know about a ticket before it grows
      </Text>
      <Text style={styles.intro}>
        Look up New York City parking and camera tickets. No account needed.
      </Text>
      <Field
        label="Plate or ticket number"
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={search}
        error={queryError}
        placeholder="ABC1234 or 1234567890"
        returnKeyType="search"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={14}
      />
      <Button label="Search tickets" onPress={search} />

      <View style={styles.signIn}>
        <Text accessibilityRole="header" style={styles.heading}>
          Get reminders
        </Text>
        <Text style={styles.intro}>
          Sign in and add your plate. We email you when a new ticket appears and before one is due.
        </Text>
      </View>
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
      <SampleNote>
        Preview: use a made-up address. Nothing you type is sent or saved.
      </SampleNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 34, lineHeight: 38, fontWeight: '800', color: colors.ink },
  intro: { fontSize: 17, lineHeight: 25, color: colors.muted },
  signIn: { gap: 6, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 24, marginTop: 4 },
  heading: { fontSize: 24, lineHeight: 30, fontWeight: '800', color: colors.ink },
  google: { gap: 12 },
  or: { fontSize: 15, color: colors.muted, textAlign: 'center' },
});
