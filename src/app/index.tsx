import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, colors, Plate, SampleNote, Screen } from '../components/ui';
import { useAppState } from '../state/app-state';

export default function Vehicles() {
  const { vehicles, violations, signOut } = useAppState();
  const newest = violations.find((t) => t.isNew);
  const newestVehicle = vehicles.find((v) => v.id === newest?.vehicleId);

  return (
    <Screen>
      {newest && newestVehicle ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/vehicle/${newestVehicle.id}`)}
          style={styles.reminder}
        >
          <Text style={styles.reminderTitle}>New violation on {newestVehicle.plate}</Text>
          <Text style={styles.reminderText}>
            {newest.description}, ${newest.amountDue} due. Tap to see it.
          </Text>
        </Pressable>
      ) : null}

      {vehicles.length === 0 ? (
        <Text style={styles.empty}>No vehicles yet. Add one to start watching its plate.</Text>
      ) : null}

      <View>
        {vehicles.map((vehicle) => {
          const due = violations
            .filter((t) => t.vehicleId === vehicle.id)
            .reduce((sum, t) => sum + t.amountDue, 0);
          return (
            <Pressable
              key={vehicle.id}
              accessibilityRole="button"
              onPress={() => router.push(`/vehicle/${vehicle.id}`)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
            >
              <Plate plate={vehicle.plate} state={vehicle.state} />
              <View style={styles.rowText}>
                <Text style={styles.name}>{vehicle.nickname || 'Vehicle'}</Text>
                <Text style={[styles.due, due > 0 && { color: colors.alert, fontWeight: '600' }]}>
                  {due > 0 ? `$${due} due` : 'Nothing due'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Button label="Add a vehicle" onPress={() => router.push('/add-vehicle')} />
      <Button kind="quiet" label="Sign out" onPress={signOut} />
      <SampleNote>Preview: these vehicles and violations are made up.</SampleNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  reminder: { backgroundColor: colors.alert, borderRadius: 14, padding: 18, gap: 4 },
  reminderTitle: { color: '#ffffff', fontSize: 20, fontWeight: '700' },
  reminderText: { color: '#ffffff', fontSize: 16, lineHeight: 23 },
  empty: { fontSize: 17, lineHeight: 25, color: colors.muted },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowText: { flexGrow: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600', color: colors.ink },
  due: { fontSize: 16, color: colors.muted },
});
