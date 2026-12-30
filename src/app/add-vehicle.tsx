import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { messageFor } from '../backend/types';
import { Button, ErrorText, Field, SampleNote, Screen } from '../components/ui';
import { useAppState } from '../state/app-state';
import { fontFor, useTheme } from '../theme';

export default function AddVehicle() {
  const { vehicles, addVehicle } = useAppState();
  const { colors } = useTheme();
  const [plate, setPlate] = useState('');
  const [state, setState] = useState('NY');
  const [nickname, setNickname] = useState('');
  const [errors, setErrors] = useState<{ plate?: string; state?: string }>({});
  const [saveError, setSaveError] = useState('');

  async function save() {
    // Plates are compared without spaces or dashes, so "ABC 1234" and "ABC-1234" match.
    const cleanPlate = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const cleanState = state.trim().toUpperCase();
    const next: typeof errors = {};
    if (cleanPlate.length < 2 || cleanPlate.length > 8) {
      next.plate = 'Enter the plate as 2 to 8 letters and numbers.';
    } else if (vehicles.some((v) => v.plate === cleanPlate && v.state === cleanState)) {
      next.plate = 'You already added this plate.';
    }
    if (!/^[A-Z]{2}$/.test(cleanState)) next.state = 'Use the 2-letter state, like NY.';
    setErrors(next);
    if (next.plate || next.state) return;

    setSaveError('');
    try {
      await addVehicle({ plate: cleanPlate, state: cleanState, nickname: nickname.trim() });
      router.back();
    } catch (problem) {
      setSaveError(messageFor(problem));
    }
  }

  return (
    <Screen keepOpen>
      <Field
        label="Plate number"
        value={plate}
        onChangeText={setPlate}
        error={errors.plate}
        placeholder="ABC1234"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={10}
      />
      <Field
        label="State"
        value={state}
        onChangeText={setState}
        error={errors.state}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={2}
      />
      <Field
        label="Nickname (optional)"
        value={nickname}
        onChangeText={setNickname}
        placeholder="My car"
        maxLength={30}
      />
      <Text style={{ ...fontFor(), fontSize: 15, lineHeight: 21, color: colors.muted }}>
        Only add vehicles you own or manage. You can add up to 20.
      </Text>
      <ErrorText>{saveError}</ErrorText>
      <Button label="Save vehicle" onPress={save} />
      <SampleNote>Preview: the plate is not looked up, and it is not saved.</SampleNote>
    </Screen>
  );
}
