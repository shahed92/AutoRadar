import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { CarIcon, Icon } from '../components/icons';
import { Blank, Button, ErrorText, SampleNote, Screen } from '../components/ui';
import { VehicleList } from '../components/vehicle-list';
import { useAppState } from '../state/app-state';
import { brand, fontFor, useTheme } from '../theme';

export default function MyVehicles() {
  const { colors } = useTheme();
  const { vehicles, loading, loadError, reload } = useAppState();
  const none = !loading && !loadError && vehicles.length === 0;
  const add = (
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
        {add}
      </Blank>
    );
  }
  return (
    <Screen>
      {loading ? (
        <Text style={{ ...fontFor(), fontSize: 17, color: colors.muted }}>Loading your vehicles…</Text>
      ) : null}
      {loadError ? (
        <View>
          <ErrorText>{loadError}</ErrorText>
          <Button kind="quiet" label="Try again" onPress={reload} />
        </View>
      ) : null}
      {vehicles.length > 0 ? <View style={{ alignSelf: 'flex-start', minWidth: 220 }}>{add}</View> : null}
      <VehicleList />
      <SampleNote>Preview: these vehicles are made up.</SampleNote>
    </Screen>
  );
}
