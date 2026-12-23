import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import { Button, colors, Field, SampleNote, Screen } from '../components/ui';
import type { LoginMethod } from '../types';

export default function Login() {
  const [method, setMethod] = useState<LoginMethod>('email');
  const [contact, setContact] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');

  function chooseMethod(next: LoginMethod) {
    setMethod(next);
    setContact('');
    setError('');
  }

  async function sendCode() {
    const valid =
      method === 'email'
        ? /^\S+@\S+\.\S+$/.test(contact.trim())
        : contact.replace(/\D/g, '').length >= 10;
    if (!valid) {
      setError(
        method === 'email'
          ? 'Enter an email address, like name@example.com.'
          : 'Enter a phone number with its area code.',
      );
      return;
    }
    setError('');
    try {
      await backend.sendCode(method, contact);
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
      await backend.checkCode(method, contact, code);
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
          <Text style={styles.intro}>We sent a 6-digit code to {contact.trim()}.</Text>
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
          label={method === 'email' ? 'Use a different email' : 'Use a different number'}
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
        Add your plate and get a reminder when a New York City violation appears on it.
      </Text>
      <View style={styles.tabs}>
        {(['email', 'phone'] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            aria-pressed={method === option}
            onPress={() => chooseMethod(option)}
            style={[styles.tab, method === option && styles.tabActive]}
          >
            <Text style={[styles.tabText, method === option && { color: colors.ink }]}>
              {option === 'email' ? 'Email' : 'Phone'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field
        key={method}
        label={method === 'email' ? 'Email address' : 'Phone number'}
        value={contact}
        onChangeText={setContact}
        onSubmitEditing={sendCode}
        error={error}
        placeholder={method === 'email' ? 'name@example.com' : '212 555 0100'}
        keyboardType={method === 'email' ? 'email-address' : 'phone-pad'}
        autoComplete={method === 'email' ? 'email' : 'tel'}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button label="Send me a code" onPress={sendCode} />
      <SampleNote>
        Preview: use a made-up address or number. Nothing you type is sent or saved.
      </SampleNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 34, lineHeight: 38, fontWeight: '800', color: colors.ink },
  intro: { fontSize: 17, lineHeight: 25, color: colors.muted },
  tabs: { flexDirection: 'row', backgroundColor: colors.field, borderRadius: 12, padding: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 16, fontWeight: '600', color: colors.muted },
});
