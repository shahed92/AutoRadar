// Registration, insurance and inspection dates. Tolls are planned but not built yet.
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { Icon } from '../../components/icons';
import { ReminderPage } from '../../components/reminder-page';
import { Blank, Button } from '../../components/ui';
import { kinds } from '../../reminders';
import { useTheme } from '../../theme';

export default function Reminder() {
  const { colors } = useTheme();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const item = kinds.find((k) => k.kind === kind);
  if (item) {
    return (
      <>
        <Stack.Screen options={{ title: item.label }} />
        <ReminderPage key={item.kind} item={item} />
      </>
    );
  }
  const tolls = kind === 'tolls';
  return (
    <>
      <Stack.Screen options={{ title: tolls ? 'Tolls & E-ZPass' : 'Reminders' }} />
      <Blank
        icon={<Icon name="road" size={96} color={colors.yellow} thick={1.4} />}
        title="Coming soon"
        text={tolls ? 'Reminders about unpaid tolls and your E-ZPass.' : 'This reminder is not ready yet.'}
      >
        <Button label="Back to the dashboard" onPress={() => router.dismissTo('/')} />
      </Blank>
    </>
  );
}
