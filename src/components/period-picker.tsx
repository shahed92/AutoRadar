// Lets someone look at all tickets, one year, or their own From and To dates.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { readDate, today, typeDate, yearPeriod, type Period } from '../period';
import { Button, ErrorText, Field } from './ui';
import { themed, useTheme } from '../theme';

export function PeriodPicker({
  years,
  onChange,
}: {
  years: string[];
  onChange: (period: Period | null) => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [choice, setChoice] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState(today);
  const [error, setError] = useState('');

  function choose(next: string) {
    setChoice(next);
    setError('');
    if (next === 'all') onChange(null);
    else if (next !== 'dates') onChange(yearPeriod(next));
  }

  function showDates() {
    const start = readDate(from);
    const end = readDate(to);
    if (!start || !end) {
      setError(`Enter the ${start ? 'To' : 'From'} date as month/day/year, like 01/04/2024.`);
    } else if (start > end) {
      setError('The From date must be before the To date.');
    } else {
      setError('');
      onChange({ label: 'in these dates', from: start, to: end });
    }
  }

  const options = [
    { key: 'all', label: 'All' },
    ...years.map((year) => ({ key: year, label: year })),
    { key: 'dates', label: 'From – To' },
  ];

  return (
    <View style={{ gap: 16 }}>
      <View style={styles.options}>
        {options.map(({ key, label }) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            aria-pressed={choice === key}
            onPress={() => choose(key)}
            style={[styles.option, choice === key && styles.chosen]}
          >
            <Text style={[styles.label, choice === key && { color: colors.surface }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {choice === 'dates' ? (
        <View style={{ gap: 12 }}>
          <View style={styles.dates}>
            <View style={{ flex: 1 }}>
              <Field
                label="From"
                value={from}
                onChangeText={(text) => setFrom(typeDate(text))}
                onSubmitEditing={showDates}
                placeholder="MM/DD/YYYY"
                inputMode="numeric"
                maxLength={10}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="To"
                value={to}
                onChangeText={(text) => setTo(typeDate(text))}
                onSubmitEditing={showDates}
                placeholder="MM/DD/YYYY"
                inputMode="numeric"
                maxLength={10}
              />
            </View>
          </View>
          <ErrorText>{error}</ErrorText>
          <Button label="Show these dates" onPress={showDates} />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = themed((colors) => ({
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: colors.field,
  },
  chosen: { backgroundColor: colors.ink },
  label: { fontSize: 16, fontWeight: '600', color: colors.ink },
  dates: { flexDirection: 'row', gap: 12 },
}));
