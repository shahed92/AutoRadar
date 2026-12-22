import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, colors, Plate, SampleNote, Screen } from '../../components/ui';
import { useAppState } from '../../state/app-state';

export default function VehicleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, violations, removeVehicle, markSeen } = useAppState();
  const vehicle = vehicles.find((v) => v.id === id);
  const items = violations.filter((t) => t.vehicleId === id);
  const due = items.reduce((sum, t) => sum + t.amountDue, 0);

  // Remember which ones were new when the screen opened, so the label stays
  // visible here while the reminder on the previous screen is cleared.
  const [newIds] = useState(() => items.filter((t) => t.isNew).map((t) => t.id));
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    markSeen(id);
    // Only when a vehicle is opened, not each time the list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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
          <Text style={styles.total}>${due}</Text>
          <Text style={styles.detail}>due in total</Text>
        </View>
      </View>

      {items.length === 0 ? (
        <Text style={styles.detail}>No violations found for this plate.</Text>
      ) : (
        <View>
          {items.map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowText}>
                {newIds.includes(item.id) ? <Text style={styles.newLabel}>New</Text> : null}
                <Text style={styles.name}>{item.description}</Text>
                <Text style={styles.detail}>
                  {item.issuedOn}, {item.place}
                </Text>
              </View>
              <Text style={[styles.amount, item.amountDue === 0 && { color: colors.paid }]}>
                {item.amountDue > 0 ? `$${item.amountDue}` : 'Paid'}
              </Text>
            </View>
          ))}
        </View>
      )}

      {confirming ? (
        <View>
          <Text style={styles.name}>Stop watching {vehicle.plate}?</Text>
          <Button
            kind="danger"
            label="Yes, remove it"
            onPress={() => {
              router.back();
              removeVehicle(vehicle.id);
            }}
          />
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
