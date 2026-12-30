// Turning notifications on and off for this device.
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { backend } from '../backend';
import { FriendlyError, messageFor } from '../backend/types';
import {
  currentDevice,
  notificationStatus,
  turnOffDevice,
  turnOnDevice,
  type NotificationStatus,
} from '../notifications';
import { themed } from '../theme';
import { Button, ErrorText } from './ui';

const explain: Record<NotificationStatus, string> = {
  unavailable: 'Notifications are not available here. You still get every reminder by email.',
  'add-to-home':
    'On an iPhone or iPad, notifications work from the home screen. In Safari, tap Share, then Add to Home Screen, and open AutoRadar from its icon. If you already use the icon, delete it and add it again.',
  blocked:
    'Notifications are blocked for AutoRadar on this device. You can allow them in the device’s settings, under Notifications. You still get every reminder by email.',
  off: 'Get a notification on this device when a new ticket appears, again when an unpaid ticket is due within 7 days, and before your registration, insurance or inspection runs out. You keep getting the emails too.',
  on: 'Notifications are on for this device.',
};

/** On the vehicles page it shows only when there is something to do. */
export function Notifications({ always = false }: { always?: boolean }) {
  const styles = useStyles();
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let here = true;
    notificationStatus().then(
      async (found) => {
        if (here) setStatus(found);
        // Browsers sometimes change a device's address, so save the current one again.
        const device = found === 'on' ? await currentDevice() : null;
        if (device) await backend.saveDevice(device).catch(() => {});
      },
      () => here && setStatus('unavailable'),
    );
    return () => {
      here = false;
    };
  }, []);

  async function attempt(work: () => Promise<void>) {
    setError('');
    setNote('');
    try {
      await work();
    } catch (problem) {
      setError(messageFor(problem));
    }
  }

  async function sendTest() {
    const device = await currentDevice();
    if (!device || !(await backend.testDevice(device.endpoint))) {
      throw new FriendlyError(
        'The test could not be sent. Turn notifications off and on again, then try once more.',
      );
    }
    setNote('We sent a test notification. It can take a minute to arrive.');
  }

  const turnOn = () =>
    attempt(async () => {
      const device = await turnOnDevice(backend.pushKey);
      if (!device) return setStatus(await notificationStatus());
      try {
        await backend.saveDevice(device);
      } catch (problem) {
        await turnOffDevice().catch(() => {});
        throw problem;
      }
      setStatus('on');
      await sendTest();
    });

  const turnOff = () =>
    attempt(async () => {
      const device = await currentDevice();
      if (device) await backend.removeDevice(device.endpoint);
      await turnOffDevice();
      setStatus('off');
    });

  if (!status) return null;
  const worthShowing = status === 'off' || status === 'add-to-home' || note || error;
  if (!always && !worthShowing) return null;
  return (
    <View style={styles.box}>
      <Text accessibilityRole="header" style={styles.heading}>
        Notifications
      </Text>
      <Text style={styles.text}>{explain[status]}</Text>
      {note ? (
        <Text accessibilityLiveRegion="polite" style={styles.note}>
          {note}
        </Text>
      ) : null}
      <ErrorText>{error}</ErrorText>
      {status === 'off' ? (
        <Button
          kind={always ? 'primary' : 'outline'}
          label="Turn on notifications"
          onPress={turnOn}
        />
      ) : null}
      {status === 'on' && always ? (
        <>
          <Button
            kind="outline"
            label="Send a test notification"
            onPress={() => attempt(sendTest)}
          />
          <Button kind="quiet" label="Turn off notifications" onPress={turnOff} />
        </>
      ) : null}
    </View>
  );
}

const useStyles = themed((colors) => ({
  box: {
    gap: 12,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: colors.ink },
  text: { fontSize: 16, lineHeight: 23, color: colors.ink },
  note: { fontSize: 16, lineHeight: 23, fontWeight: '600', color: colors.paid },
}));
