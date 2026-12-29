import { router } from 'expo-router';
import { Text } from 'react-native';

import { Button, Screen } from '../components/ui';
import { useTheme } from '../theme';

export default function NotFound() {
  const { colors } = useTheme();
  return (
    <Screen>
      <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>
        This page does not exist.
      </Text>
      <Button label="Go to the start" onPress={() => router.replace('/')} />
    </Screen>
  );
}
