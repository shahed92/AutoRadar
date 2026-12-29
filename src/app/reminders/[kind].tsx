// A short page for each reminder that is planned but not built yet.
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { Icon } from '../../components/icons';
import { Blank, Button } from '../../components/ui';
import { planned } from '../../reminders';
import { useTheme } from '../../theme';

export default function Reminder() {
  const { colors } = useTheme();
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const item = planned.find((p) => p.kind === kind);
  return (
    <>
      <Stack.Screen options={{ title: item?.label ?? 'Reminders' }} />
      <Blank
        icon={<Icon name={item?.icon ?? 'road'} size={96} color={colors.yellow} thick={1.4} />}
        title="Coming soon"
        text={item?.text ?? 'This reminder is not ready yet.'}
      >
        <Button label="Back to my vehicles" onPress={() => router.dismissTo('/')} />
      </Blank>
    </>
  );
}
