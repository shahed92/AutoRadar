import { router } from 'expo-router';
import { Text } from 'react-native';

import { Button, Screen } from '../components/ui';

export default function NotFound() {
  return (
    <Screen>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>This page does not exist.</Text>
      <Button label="Go to the start" onPress={() => router.replace('/')} />
    </Screen>
  );
}
