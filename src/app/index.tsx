import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AddFromPhotos } from '../components/add-reminders';
import { CarIcon, Icon } from '../components/icons';
import { Notifications } from '../components/notifications';
import { ReminderNotices } from '../components/reminder-notices';
import { Blank, Button, ErrorText, SampleNote, Screen } from '../components/ui';
import { VehicleList } from '../components/vehicle-list';
import { Welcome } from '../components/welcome';
import { formatMoney } from '../format';
import { useAppState } from '../state/app-state';
import { brand, themed, useTheme } from '../theme';

function Dashboard() {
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
      kind="outline"
      big={none}
      icon={<Icon name="plus" size={19} color={colors.ink} thick={3} />}
      onPress={() => router.push('/add-vehicle')}
    />
  );

  if (none) {
    return (
      <Blank
        icon={<CarIcon width={110} color={colors.yellow} />}
        title="No vehicles yet"
        text="Add a vehicle, or start with a photo of its registration."
      >
        <AddFromPhotos big />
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
      {vehicles.length > 0 ? (
        <View style={styles.actions}>
          <AddFromPhotos />
          {addButton}
        </View>
      ) : null}

      <ReminderNotices />

      <VehicleList withReminders />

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
          an unpaid ticket is due within 7 days. Registration, insurance and inspection reminders go out
          on the days you choose.
        </Text>
      ) : null}

      {vehicles.length > 0 ? <Notifications /> : null}

      <SampleNote>Preview: these vehicles and violations are made up.</SampleNote>
    </Screen>
  );
}

export default function Home() {
  const { signedIn } = useAppState();
  return signedIn ? <Dashboard /> : <Welcome />;
}

const useStyles = themed((colors) => ({
  reminder: { backgroundColor: brand.red, borderRadius: 14, padding: 18, gap: 4 },
  reminderTitle: { color: brand.onRed, fontSize: 20, fontWeight: '700' },
  reminderText: { color: brand.onRed, fontSize: 16, lineHeight: 23 },
  reminderNote: { fontSize: 15, lineHeight: 21, color: colors.muted },
  empty: { fontSize: 17, lineHeight: 25, color: colors.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
}));
