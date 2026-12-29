// The public search results: one plate or one ticket number, straight from NYC's records.
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { backend } from '../backend';
import { PayOnNyc, TicketList, Totals } from '../components/tickets';
import { Button, colors, ErrorText, Plate, SampleNote, Screen } from '../components/ui';
import { readSearch, type Found } from '../search';
import { useAppState } from '../state/app-state';

export default function SearchResults() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { signedIn } = useAppState();
  const [found, setFound] = useState<Found[] | null>(null);
  const [failed, setFailed] = useState(false);

  const look = useCallback(async () => {
    setFound(null);
    setFailed(false);
    const search = readSearch(q ?? '');
    try {
      setFound(search ? await backend.search(search) : []);
    } catch {
      setFailed(true);
    }
  }, [q]);

  useEffect(() => {
    look();
  }, [look]);

  return (
    <Screen>
      {failed ? (
        <View>
          <ErrorText>We could not reach NYC&apos;s records. Please try again in a minute.</ErrorText>
          <Button kind="quiet" label="Try again" onPress={look} />
        </View>
      ) : !found ? (
        <Text style={styles.detail}>Searching NYC records…</Text>
      ) : found.length === 0 ? (
        <Text style={styles.detail}>
          No parking or camera tickets found for {q}. Check the number, and remember that new
          tickets can take a week or more to appear.
        </Text>
      ) : (
        found.map((vehicle) => (
          <View key={`${vehicle.state} ${vehicle.plate}`} style={styles.vehicle}>
            <Plate plate={vehicle.plate} state={vehicle.state} />
            <Totals tickets={vehicle.tickets} />
            {vehicle.tickets.some((t) => t.amountDue > 0) ? (
              <PayOnNyc plate={vehicle.plate} state={vehicle.state} />
            ) : null}
            <TicketList tickets={vehicle.tickets} />
          </View>
        ))
      )}
      <Text style={styles.detail}>
        These are New York City&apos;s public records. They cover parking tickets and camera
        violations, not police traffic stops or other cities.
      </Text>
      <Button
        kind="quiet"
        label={signedIn ? 'Back to my vehicles' : 'Sign in to get reminders for your car'}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace(signedIn ? '/' : '/login')
        }
      />
      <SampleNote>Preview: these violations are made up.</SampleNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  vehicle: { gap: 20 },
  detail: { fontSize: 15, lineHeight: 21, color: colors.muted },
});
