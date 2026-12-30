import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { messageFor } from '../../backend/types';
import { PeriodPicker } from '../../components/period-picker';
import { NoTickets, PayOnNyc, TicketList, Totals } from '../../components/tickets';
import { Button, ErrorText, Plate, SampleNote, Screen } from '../../components/ui';
import { formatMoney, formatWhen } from '../../format';
import { addUp, within, yearsOf, type Period } from '../../period';
import { useAppState } from '../../state/app-state';
import { themed } from '../../theme';

export default function VehicleDetail() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, violations, loading, checking, removeVehicle, markSeen } = useAppState();
  const vehicle = vehicles.find((v) => v.id === id);
  const items = violations.filter((t) => t.vehicleId === id);

  const [period, setPeriod] = useState<Period | null>(null);
  const chosen = within(items, period);
  const due = addUp(chosen.map((t) => t.amountDue));
  const dueElsewhere = addUp([...items.map((t) => t.amountDue), -due]);

  // Remember which ones were new, so the label stays visible here
  // while the reminder on the previous screen is cleared.
  const [newIds, setNewIds] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  const unseen = items.filter((t) => t.isNew && !newIds.includes(t.id)).map((t) => t.id);
  const unseenKey = unseen.join();
  useEffect(() => {
    if (!unseenKey) return;
    setNewIds((current) => [...current, ...unseenKey.split(',')]);
    // If this fails, the reminder simply stays until the next visit.
    markSeen(id).catch(() => {});
    // Only when there is something new, not each time the list reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, unseenKey]);

  if (!vehicle && loading) return <Screen>{null}</Screen>;
  if (!vehicle) {
    return (
      <Screen>
        <Text style={styles.name}>This vehicle is no longer on your list.</Text>
        <Button label="Back to my vehicles" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Plate plate={vehicle.plate} state={vehicle.state} />

      {items.length > 0 ? <PeriodPicker years={yearsOf(items)} onChange={setPeriod} /> : null}

      <Totals tickets={chosen} period={period?.label} />
      {dueElsewhere > 0 ? (
        <Text style={styles.elsewhere}>
          You also have {formatMoney(dueElsewhere)} due on tickets outside these dates.
        </Text>
      ) : null}

      {due + dueElsewhere > 0 ? <PayOnNyc plate={vehicle.plate} state={vehicle.state} /> : null}

      {items.length === 0 && vehicle.lastCheckedAt ? (
        <NoTickets detail="We found no parking or camera tickets for this plate. We will tell you when one appears." />
      ) : items.length === 0 ? (
        <Text style={styles.detail}>
          {checking ? 'Checking NYC records…' : 'This plate has not been checked yet.'}
        </Text>
      ) : chosen.length === 0 ? (
        <Text style={styles.detail}>No tickets {period?.label}.</Text>
      ) : (
        <TicketList key={period?.label} tickets={chosen} newIds={newIds} />
      )}

      <Text style={styles.detail}>
        {vehicle.lastCheckedAt ? `Last checked ${formatWhen(vehicle.lastCheckedAt)}. ` : ''}
        Includes New York City parking tickets and camera violations. New ones can take a week or
        more to appear. Tickets from police traffic stops and other cities are not included.
        {period ? ' Dates are the day each ticket was issued, not the day it was paid.' : ''}
      </Text>

      {confirming ? (
        <View>
          <Text style={styles.name}>Stop watching {vehicle.plate}?</Text>
          <Button
            kind="danger"
            label="Yes, remove it"
            onPress={async () => {
              try {
                await removeVehicle(vehicle.id);
                if (router.canGoBack()) router.back();
                else router.replace('/');
              } catch (problem) {
                setError(messageFor(problem));
              }
            }}
          />
          <ErrorText>{error}</ErrorText>
          <Button kind="quiet" label="Keep it" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Button kind="danger" label="Remove this vehicle" onPress={() => setConfirming(true)} />
      )}
      <SampleNote>Preview: these violations are made up.</SampleNote>
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  elsewhere: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.alert },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600', color: colors.ink },
  detail: { fontSize: 15, lineHeight: 21, color: colors.muted },
}));
