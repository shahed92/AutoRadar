// Privacy, and erasing the account.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { backend } from '../backend';
import { messageFor } from '../backend/types';
import { Notifications } from '../components/notifications';
import { Button, ErrorText, SampleNote, Screen } from '../components/ui';
import { useAppState } from '../state/app-state';
import { themed } from '../theme';

export default function Account() {
  const styles = useStyles();
  const { me } = useAppState();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  return (
    <Screen>
      {me?.email ? <Text style={styles.text}>Signed in as {me.email}</Text> : null}
      <Notifications always />
      <Button
        kind="outline"
        label="What we store and why"
        onPress={() => router.push('/privacy')}
      />
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>
          Delete my account
        </Text>
        <Text style={styles.text}>
          This erases your account, your vehicles and their saved tickets from AutoRadar, and stops
          all reminders. It cannot be undone. It does not change anything you owe the city.
        </Text>
        {asking ? (
          <>
            <Text style={styles.sure}>Are you sure?</Text>
            <Button
              kind="danger"
              label="Yes, delete everything"
              onPress={async () => {
                setError('');
                try {
                  await backend.deleteAccount();
                } catch (problem) {
                  setError(messageFor(problem));
                }
              }}
            />
            <Button kind="outline" label="Keep my account" onPress={() => setAsking(false)} />
          </>
        ) : (
          <Button kind="danger" label="Delete my account" onPress={() => setAsking(true)} />
        )}
        <ErrorText>{error}</ErrorText>
      </View>
      <SampleNote>Preview: there is no real account, so nothing is deleted.</SampleNote>
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  section: { gap: 12 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: colors.ink },
  text: { fontSize: 17, lineHeight: 25, color: colors.ink },
  sure: { fontSize: 17, fontWeight: '700', color: colors.ink },
}));
