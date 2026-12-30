// Every vehicle's tickets in one place. The full list, dates and payment are on each vehicle's page.
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { NoTickets, TicketList, Totals } from '../components/tickets';
import { Button, ErrorText, Plate, SampleNote, Screen } from '../components/ui';
import { useAppState } from '../state/app-state';
import { themed } from '../theme';

export default function Tickets() {
  const styles = useStyles();
  const { vehicles, violations, loading, loadError, reload, checking } = useAppState();
  return (
    <Screen>
      {loading ? <Text style={styles.text}>Loading your tickets…</Text> : null}
      {loadError ? (
        <View>
          <ErrorText>{loadError}</ErrorText>
          <Button kind="quiet" label="Try again" onPress={reload} />
        </View>
      ) : null}
      {!loading && !loadError && vehicles.length === 0 ? (
        <>
          <Text style={styles.text}>Add a vehicle, and its NYC tickets show here.</Text>
          <Button label="Add a vehicle" onPress={() => router.push('/add-vehicle')} />
        </>
      ) : null}
      {vehicles.map((vehicle) => {
        const items = violations.filter((t) => t.vehicleId === vehicle.id);
        const unpaid = items.filter((t) => t.amountDue > 0);
        return (
          <View key={vehicle.id} style={styles.vehicle}>
            <Plate plate={vehicle.plate} state={vehicle.state} />
            {items.length > 0 ? (
              <>
                <Totals tickets={items} />
                {unpaid.length > 0 ? (
                  <TicketList tickets={unpaid} newIds={unpaid.filter((t) => t.isNew).map((t) => t.id)} />
                ) : (
                  <Text style={styles.text}>No unpaid tickets.</Text>
                )}
                <Button
                  kind="outline"
                  label={`See all tickets for ${vehicle.plate}`}
                  onPress={() => router.push(`/vehicle/${vehicle.id}`)}
                />
              </>
            ) : vehicle.lastCheckedAt ? (
              <NoTickets plate={vehicle.plate} />
            ) : (
              <Text style={styles.text}>
                {checking ? 'Checking NYC records…' : 'This plate has not been checked yet.'}
              </Text>
            )}
          </View>
        );
      })}
      <SampleNote>Preview: these violations are made up.</SampleNote>
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  vehicle: { gap: 16, paddingBottom: 12 },
  text: { fontSize: 17, lineHeight: 24, color: colors.muted },
}));
