// The page for registration, insurance or inspection: one card for each vehicle.
import { useState } from 'react';
import { Text, View } from 'react-native';

import { messageFor } from '../backend/types';
import { formatDate, formatLongDate } from '../format';
import { readDate, today } from '../period';
import { photosWork } from '../photos/scan';
import { statusOf, STEPS, timeLeft, type kinds } from '../reminders';
import { useAppState } from '../state/app-state';
import { themed, useTheme } from '../theme';
import type { Vehicle } from '../types';
import { AddFromPhotos, useAddReminders } from './add-reminders';
import { Chip, StatusLabel } from './chip';
import { Icon } from './icons';
import { TextLink } from './review-card';
import { Blank, Button, ErrorText, Plate, SampleNote, Screen } from './ui';

type Item = (typeof kinds)[number];

export function ReminderPage({ item }: { item: Item }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { vehicles, loading, loadError, reload } = useAppState();

  if (!loading && !loadError && vehicles.length === 0) {
    return (
      <Blank
        icon={<Icon name={item.icon} size={96} color={colors.yellow} thick={1.4} />}
        title={`No ${item.noun} saved yet`}
        text="Add a photo, and we remind you before it runs out."
      >
        <AddFromPhotos big kind={item.kind} />
      </Blank>
    );
  }
  return (
    <Screen>
      <View style={styles.actions}>
        <AddFromPhotos kind={item.kind} />
      </View>
      {loading ? <Text style={styles.text}>Loading your vehicles…</Text> : null}
      {loadError ? (
        <View>
          <ErrorText>{loadError}</ErrorText>
          <Button kind="quiet" label="Try again" onPress={reload} />
        </View>
      ) : null}
      {vehicles.map((vehicle) => (
        <VehicleCard key={vehicle.id} item={item} vehicle={vehicle} />
      ))}
      <SampleNote>Preview: these dates are made up, and nothing is saved.</SampleNote>
    </Screen>
  );
}

const stepName = (days: number) =>
  days === 0 ? 'On the day' : days === 1 ? '1 day before' : `${days} days before`;

function VehicleCard({ item, vehicle }: { item: Item; vehicle: Vehicle }) {
  const styles = useStyles();
  const { reminders, changeReminder, removeReminder } = useAppState();
  const open = useAddReminders();
  const [choosing, setChoosing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');
  const now = readDate(today())!;
  const saved = reminders.find((r) => r.vehicleId === vehicle.id && r.kind === item.kind);

  async function attempt(work: Promise<void>) {
    setError('');
    try {
      await work;
    } catch (problem) {
      setError(messageFor(problem));
    }
  }

  const from = { kind: item.kind, vehicleId: vehicle.id };
  const numberName = item.kind === 'insurance' ? 'Policy' : 'Sticker';
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Plate plate={vehicle.plate} state={vehicle.state} />
        <StatusLabel status={statusOf(saved?.expiresOn, now)} />
      </View>
      {vehicle.nickname ? <Text style={styles.small}>{vehicle.nickname}</Text> : null}
      {saved ? (
        <>
          <View style={{ gap: 2 }}>
            <Text style={styles.date}>{formatLongDate(saved.expiresOn, saved.monthOnly)}</Text>
            <Text style={styles.text}>
              {timeLeft(saved.expiresOn, now).replace(/^e/, 'E')}
              {saved.monthOnly ? ', counted to the last day of the month' : ''}
            </Text>
          </View>
          {saved.company ? <Text style={styles.text}>Provider: {saved.company}</Text> : null}
          {saved.effectiveOn ? <Text style={styles.small}>Effective {formatDate(saved.effectiveOn)}</Text> : null}
          {saved.referenceLast4 ? (
            <Text style={styles.small}>
              {numberName} number ending in {saved.referenceLast4}
            </Text>
          ) : null}
          <Text style={styles.small}>
            {saved.remindersOn && saved.remindDays.length > 0
              ? `Reminders by email and in the app: ${[...saved.remindDays]
                  .sort((a, b) => b - a)
                  .map((d) => stepName(d).toLowerCase())
                  .join(', ')}.`
              : 'Reminders are off.'}
          </Text>
          {choosing ? (
            <View style={{ gap: 10 }}>
              <Text style={styles.text}>When should we remind you?</Text>
              <View style={styles.chips}>
                {STEPS.map((days) => {
                  const on = saved.remindersOn && saved.remindDays.includes(days);
                  return (
                    <Chip
                      key={days}
                      many
                      label={stepName(days)}
                      chosen={on}
                      onPress={() => {
                        const others = saved.remindersOn ? saved.remindDays.filter((d) => d !== days) : [];
                        const remindDays = on ? others : [...others, days];
                        attempt(changeReminder(saved.id, { remindDays, remindersOn: remindDays.length > 0 }));
                      }}
                    />
                  );
                })}
              </View>
              <View style={styles.actions}>
                <Button label="Done" onPress={() => setChoosing(false)} />
                <Button
                  kind="outline"
                  label={saved.remindersOn ? 'Turn off reminders' : 'Turn on all reminders'}
                  onPress={() =>
                    attempt(
                      changeReminder(
                        saved.id,
                        saved.remindersOn ? { remindersOn: false } : { remindersOn: true, remindDays: STEPS },
                      ),
                    )
                  }
                />
              </View>
            </View>
          ) : null}
          {removing ? (
            <View style={styles.actions}>
              <Button
                kind="danger"
                label="Yes, remove this date"
                onPress={async () => {
                  await attempt(removeReminder(saved.id));
                  setRemoving(false);
                }}
              />
              <Button kind="outline" label="Keep it" onPress={() => setRemoving(false)} />
            </View>
          ) : (
            <View style={styles.links}>
              <TextLink label="Edit" onPress={() => open({ reminder: saved })} />
              {photosWork ? <TextLink label="Update from a photo" onPress={() => open(from)} /> : null}
              {choosing ? null : <TextLink label="Change reminders" onPress={() => setChoosing(true)} />}
              <TextLink label="Remove" onPress={() => setRemoving(true)} />
            </View>
          )}
        </>
      ) : (
        <View style={styles.links}>
          {photosWork ? <TextLink label="Add from a photo" onPress={() => open(from)} /> : null}
          <TextLink label="Enter manually" onPress={() => open({ ...from, manual: true })} />
        </View>
      )}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const useStyles = themed((colors) => ({
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: {
    gap: 10,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  top: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  date: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.ink },
  text: { fontSize: 16, lineHeight: 23, color: colors.ink },
  small: { fontSize: 15, lineHeight: 21, color: colors.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
}));
