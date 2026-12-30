// The public search: one plate or one ticket number, straight from NYC's records.
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { backend } from '../backend';
import { NoTickets, PayOnNyc, TicketList, Totals } from '../components/tickets';
import { Button, ErrorText, Field, Plate, SampleNote, Screen } from '../components/ui';
import { readSearch, type Found } from '../search';
import { useAppState } from '../state/app-state';
import { themed } from '../theme';

export default function SearchTickets() {
  const styles = useStyles();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { signedIn } = useAppState();
  const [query, setQuery] = useState(q ?? '');
  const [queryError, setQueryError] = useState('');
  const [found, setFound] = useState<Found[] | null>(null);
  const [failed, setFailed] = useState(false);
  // Counts searches, so a slow old answer cannot replace a newer one.
  const latest = useRef(0);

  const look = useCallback(async () => {
    const mine = ++latest.current;
    setFailed(false);
    const wanted = readSearch(q ?? '');
    if (!wanted) return setFound(null);
    try {
      const answer = await backend.search(wanted);
      if (mine === latest.current) setFound(answer);
    } catch {
      if (mine === latest.current) setFailed(true);
    }
  }, [q]);

  useEffect(() => {
    setFound(null);
    look();
  }, [look]);

  function search() {
    const wanted = readSearch(query);
    setQueryError(wanted ? '' : 'Enter a plate, or a 10-digit ticket number.');
    if (!wanted) return;
    // The number is kept in the address, so refreshing the page shows the same tickets.
    if (wanted.value === q) {
      setFound(null);
      look();
    } else router.setParams({ q: wanted.value });
  }

  return (
    <Screen onRefresh={look} keepOpen={query !== (q ?? '')}>
      <Text accessibilityRole="header" style={styles.title}>
        Check tickets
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
      {!q ? null : failed ? (
        <View>
          <ErrorText>
            We could not reach NYC&apos;s records. Please try again in a minute.
          </ErrorText>
          <Button kind="quiet" label="Try again" onPress={look} />
        </View>
      ) : !found ? (
        <Text style={styles.detail}>Searching NYC records…</Text>
      ) : found.length === 0 && readSearch(q)?.kind === 'plate' ? (
        <NoTickets
          detail={`We found no parking or camera tickets for ${q}. New ones can take a week or more to appear, so check that the plate is right.`}
        />
      ) : found.length === 0 ? (
        // Not good news: a ticket number that is not found is usually mistyped or very new.
        <Text style={styles.detail}>
          We could not find ticket {q}. Check the number, and remember that new tickets can take a
          week or more to appear.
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
        onPress={() => {
          router.dismissTo('/');
          if (!signedIn) router.push('/login');
        }}
      />
      <SampleNote>Preview: these violations are made up.</SampleNote>
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  title: { fontSize: 34, lineHeight: 38, fontWeight: '900', letterSpacing: -1, color: colors.ink },
  vehicle: { gap: 20 },
  detail: { fontSize: 15, lineHeight: 21, color: colors.muted },
}));
