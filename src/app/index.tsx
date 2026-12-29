import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { CarIcon, Icon } from '../components/icons';
import { Notifications } from '../components/notifications';
import { Blank, Button, ErrorText, Plate, SampleNote, Screen } from '../components/ui';
import { Welcome } from '../components/welcome';
import { formatMoney } from '../format';
import { useAppState } from '../state/app-state';
import { brand, themed, useTheme } from '../theme';

function MyVehicles() {
  const styles = useStyles();
  const { colors } = useTheme();
  const {
    vehicles,
    violations,
    loading,
    loadError,
    reload,
    checking,
    checkFailed,
    checkViolations,
  } = useAppState();
  const newest = violations.find((t) => t.isNew);
  const newestVehicle = vehicles.find((v) => v.id === newest?.vehicleId);

  const none = !loading && !loadError && vehicles.length === 0;
  const addButton = (
    <Button
      label="Add a vehicle"
      big={none}
      icon={<Icon name="plus" size={19} color={brand.onYellow} thick={3} />}
      onPress={() => router.push('/add-vehicle')}
    />
  );

  if (none) {
    return (
      <Blank
        icon={<CarIcon width={110} color={colors.yellow} />}
        title="No vehicles yet"
        text="Add a vehicle to set up reminders."
      >
        {addButton}
      </Blank>
    );
  }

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
            {newest.description}, {formatMoney(newest.amountDue)} due. Tap to see it.
          </Text>
        </Pressable>
      ) : null}

      {loading ? <Text style={styles.empty}>Loading your vehicles…</Text> : null}
      {loadError ? (
        <View>
          <ErrorText>{loadError}</ErrorText>
          <Button kind="quiet" label="Try again" onPress={reload} />
        </View>
      ) : null}
      {vehicles.length > 0 ? <View style={styles.add}>{addButton}</View> : null}

      <View style={styles.list}>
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
                  {due > 0
                    ? `${formatMoney(due)} due`
                    : vehicle.lastCheckedAt
                      ? 'Nothing due'
                      : checking
                        ? 'Checking NYC records…'
                        : 'Not checked yet'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {checkFailed && !checking ? (
        <View>
          <ErrorText>
            We could not check NYC records just now. Amounts may be out of date.
          </ErrorText>
          <Button kind="quiet" label="Check again" onPress={checkViolations} />
        </View>
      ) : null}

      {vehicles.length > 0 ? (
        <Text style={styles.reminderNote}>
          We check NYC records every morning. We email you when a new ticket appears, and again when
          an unpaid ticket is due within 7 days.
        </Text>
      ) : null}

      {vehicles.length > 0 ? <Notifications /> : null}

      <SampleNote>Preview: these vehicles and violations are made up.</SampleNote>
    </Screen>
  );
}

export default function Home() {
  const { signedIn } = useAppState();
  return signedIn ? <MyVehicles /> : <Welcome />;
}

const useStyles = themed((colors) => ({
  reminder: { backgroundColor: brand.red, borderRadius: 14, padding: 18, gap: 4 },
  reminderTitle: { color: brand.onRed, fontSize: 20, fontWeight: '700' },
  reminderText: { color: brand.onRed, fontSize: 16, lineHeight: 23 },
  reminderNote: { fontSize: 15, lineHeight: 21, color: colors.muted },
  empty: { fontSize: 17, lineHeight: 25, color: colors.muted },
  add: { alignSelf: 'flex-start', minWidth: 220 },
  list: { gap: 14 },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  rowText: { flexGrow: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600', color: colors.ink },
  due: { fontSize: 16, color: colors.muted },
}));
