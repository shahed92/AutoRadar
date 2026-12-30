// The in-app reminders. Each shows at every step the person chose, until they press "Got it".
import { useState } from 'react';
import { Text, View } from 'react-native';

import { messageFor } from '../backend/types';
import { formatLongDate } from '../format';
import { readDate, today } from '../period';
import { currentStep, kindOf, needsNotice, timeLeft } from '../reminders';
import { useAppState } from '../state/app-state';
import { themed } from '../theme';
import { useAddReminders } from './add-reminders';
import { Button, ErrorText } from './ui';

export function ReminderNotices() {
  const styles = useStyles();
  const { vehicles, reminders, changeReminder } = useAppState();
  const open = useAddReminders();
  const [error, setError] = useState('');
  const now = readDate(today())!;
  const list = reminders
    .filter((r) => needsNotice(r, now))
    .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
  if (list.length === 0) return null;
  return (
    <View style={{ gap: 12 }}>
      {list.map((r) => {
        const { label, noun } = kindOf(r.kind);
        const vehicle = vehicles.find((v) => v.id === r.vehicleId);
        return (
          <View key={r.id} style={styles.notice}>
            <View style={styles.words}>
              <Text style={styles.title}>
                {vehicle?.plate}: {noun} {timeLeft(r.expiresOn, now)}
              </Text>
              <Text style={styles.text}>{formatLongDate(r.expiresOn, r.monthOnly)}</Text>
            </View>
            <View style={styles.actions}>
              <Button
                kind="outline"
                label="I renewed it"
                accessibilityLabel={`I renewed it: ${label}, ${vehicle?.plate}`}
                onPress={() => open({ kind: r.kind, vehicleId: r.vehicleId })}
              />
              <Button
                kind="quiet"
                label="Got it"
                accessibilityLabel={`Got it: ${label}, ${vehicle?.plate}`}
                onPress={async () => {
                  setError('');
                  try {
                    await changeReminder(r.id, { seenStep: currentStep(r, now) });
                  } catch (problem) {
                    setError(messageFor(problem));
                  }
                }}
              />
            </View>
          </View>
        );
      })}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const useStyles = themed((colors) => ({
  notice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.active,
  },
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 240, gap: 2 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.ink },
  text: { fontSize: 16, lineHeight: 22, color: colors.ink },
  actions: { flexDirection: 'row', gap: 8 },
}));
