import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { messageFor } from '../../backend/types';
import { Button, colors, ErrorText, Plate, SampleNote, Screen } from '../../components/ui';
import { formatDate, formatMoney, formatWhen } from '../../format';
import { useAppState } from '../../state/app-state';

export default function VehicleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, violations, loading, checking, removeVehicle, markSeen } = useAppState();
  const vehicle = vehicles.find((v) => v.id === id);
  const items = violations.filter((t) => t.vehicleId === id);
  const due = items.reduce((sum, t) => sum + t.amountDue, 0);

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
      <View style={styles.top}>
        <Plate plate={vehicle.plate} state={vehicle.state} />
        <View>
          <Text style={styles.total}>{formatMoney(due)}</Text>
          <Text style={styles.detail}>due in total</Text>
        </View>
        {vehicle.paidCount > 0 ? (
          <View>
            <Text style={[styles.total, { color: colors.paid }]}>
              {formatMoney(vehicle.paidTotal)}
            </Text>
            <Text style={styles.detail}>
              paid so far, on {vehicle.paidCount} {vehicle.paidCount === 1 ? 'ticket' : 'tickets'}
            </Text>
          </View>
        ) : null}
      </View>

      {items.length === 0 ? (
        <Text style={styles.detail}>
          {vehicle.lastCheckedAt
            ? 'No parking or camera tickets found for this plate.'
            : checking
              ? 'Checking NYC records…'
              : 'This plate has not been checked yet.'}
        </Text>
      ) : (
        <View>
          {items.map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowText}>
                {newIds.includes(item.id) ? <Text style={styles.newLabel}>New</Text> : null}
                <Text style={styles.name}>{item.description}</Text>
                <Text style={styles.detail}>
                  {[formatDate(item.issuedOn), item.place].filter(Boolean).join(', ')}
                </Text>
                {item.status === 'due' && item.paidAmount > 0 ? (
                  <Text style={styles.detail}>{formatMoney(item.paidAmount)} already paid</Text>
                ) : null}
              </View>
              <Text style={[styles.amount, item.amountDue === 0 && { color: colors.paid }]}>
                {item.amountDue > 0 ? formatMoney(item.amountDue) : item.status === 'paid' ? `Paid ${formatMoney(item.paidAmount)}` : 'Closed'}
              </Text>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.detail}>
        {vehicle.lastCheckedAt ? `Last checked ${formatWhen(vehicle.lastCheckedAt)}. ` : ''}
        Includes New York City parking tickets and camera violations. New ones can take a week or
        more to appear. Tickets from police traffic stops and other cities are not included.
        {vehicle.paidCount > 0
          ? ' The paid total covers every NYC record for this plate, including late fees and older tickets not listed here.'
          : ''}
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

const styles = StyleSheet.create({
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
  total: { fontSize: 32, lineHeight: 36, fontWeight: '800', color: colors.ink },
  row: {
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowText: { flex: 1, gap: 3 },
  newLabel: {
    alignSelf: 'flex-start',
    backgroundColor: colors.alertSoft,
    color: colors.alert,
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600', color: colors.ink },
  detail: { fontSize: 15, lineHeight: 21, color: colors.muted },
  amount: { fontSize: 20, fontWeight: '700', color: colors.ink },
});
