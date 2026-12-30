// The person's vehicles, with what is due on each. The dashboard also shows their reminders.
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { formatLongDate, formatMoney } from '../format';
import { readDate, today } from '../period';
import { kinds, statusOf } from '../reminders';
import { useAppState } from '../state/app-state';
import { themed, useTheme } from '../theme';
import { StatusLabel } from './chip';
import { Icon } from './icons';
import { Plate } from './ui';

export function VehicleList({ withReminders }: { withReminders?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { vehicles, violations, reminders, checking } = useAppState();
  const now = readDate(today())!;
  return (
    <View style={styles.list}>
      {vehicles.map((vehicle) => {
        const due = violations
          .filter((t) => t.vehicleId === vehicle.id)
          .reduce((sum, t) => sum + t.amountDue, 0);
        const described = [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(' ');
        return (
          <View key={vehicle.id} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/vehicle/${vehicle.id}`)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
            >
              <Plate plate={vehicle.plate} state={vehicle.state} />
              <View style={styles.rowText}>
                <Text style={styles.name}>{vehicle.nickname || described || 'Vehicle'}</Text>
                {vehicle.nickname && described ? <Text style={styles.due}>{described}</Text> : null}
                <Text style={[styles.due, due > 0 && { color: colors.alert, fontWeight: '600' }]}>
                  {due > 0
                    ? `${formatMoney(due)} due`
                    : vehicle.lastCheckedAt
                      ? 'Nothing due'
                      : checking
                        ? 'Checking NYC records…'
                        : 'Not checked yet'}
                </Text>
              </View>
            </Pressable>
            {withReminders
              ? kinds.map((k) => {
                  const saved = reminders.find((r) => r.vehicleId === vehicle.id && r.kind === k.kind);
                  return (
                    <Pressable
                      key={k.kind}
                      accessibilityRole="link"
                      onPress={() => router.push(`/reminders/${k.kind}`)}
                      style={({ pressed }) => [styles.reminder, pressed && { opacity: 0.6 }]}
                    >
                      <Icon name={k.icon} size={22} color={colors.ink} />
                      <View style={styles.reminderText}>
                        <Text style={styles.reminderName}>{k.label}</Text>
                        {saved ? (
                          <Text style={styles.date}>
                            {formatLongDate(saved.expiresOn, saved.monthOnly)}
                            {saved.remindersOn ? '' : ', reminders off'}
                          </Text>
                        ) : null}
                      </View>
                      <StatusLabel status={statusOf(saved?.expiresOn, now)} />
                    </Pressable>
                  );
                })
              : null}
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themed((colors) => ({
  list: { gap: 14 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, padding: 18 },
  rowText: { flexGrow: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600', color: colors.ink },
  due: { fontSize: 16, color: colors.muted },
  reminder: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  reminderText: { flexGrow: 1, flexShrink: 1 },
  reminderName: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.ink },
  date: { fontSize: 15, lineHeight: 21, color: colors.muted },
}));
