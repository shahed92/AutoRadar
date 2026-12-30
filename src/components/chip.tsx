// Small pieces for reminders: a choice someone can press, and the colored status.
import { Pressable, Text, View } from 'react-native';

import type { Status } from '../reminders';
import { brand, themed } from '../theme';

/** One of several choices. The chosen one is filled in. */
export function Chip({
  label,
  chosen,
  many,
  onPress,
}: {
  label: string;
  chosen: boolean;
  /** Several can be chosen at once. */
  many?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole={many ? 'checkbox' : 'radio'}
      aria-checked={chosen}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, chosen && styles.chosen, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.chipText, chosen && { color: brand.onYellow }]}>{label}</Text>
    </Pressable>
  );
}

// The same in light and dark. The words next to the dot say the same as its color.
const looks: Record<Status, { color: string; label: string }> = {
  active: { color: '#1f9d61', label: 'Active' },
  soon: { color: '#f2b600', label: 'Expiring soon' },
  urgent: { color: '#f07400', label: 'Expiring this week' },
  expired: { color: '#d8213d', label: 'Expired' },
  missing: { color: '#8a8b94', label: 'Missing information' },
};

export function StatusLabel({ status }: { status: Status }) {
  const styles = useStyles();
  return (
    <View style={styles.status}>
      <View style={[styles.dot, { backgroundColor: looks[status].color }]} />
      <Text style={styles.statusText}>{looks[status].label}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  chip: {
    minHeight: 44,
    minWidth: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chosen: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  chipText: { fontSize: 16, fontWeight: '600', color: colors.ink },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: colors.field,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: colors.ink },
}));
