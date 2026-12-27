import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { messageFor } from '../../backend/types';
import { PeriodPicker } from '../../components/period-picker';
import { Button, colors, ErrorText, Plate, SampleNote, Screen } from '../../components/ui';
import { formatDate, formatMoney, formatWhen } from '../../format';
import { addUp, dueDate, readDate, today, within, yearsOf, type Period } from '../../period';
import { useAppState } from '../../state/app-state';

const PAGE = 50;

// The city's own search-and-pay page. AutoRadar only opens it and never handles a payment.
// Its results cannot be linked to: the city checks that a person is doing the search.
const PAY_ADDRESS = 'https://a836-citypay.nyc.gov/citypay/Parking';

export default function VehicleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { vehicles, violations, loading, checking, removeVehicle, markSeen } = useAppState();
  const vehicle = vehicles.find((v) => v.id === id);
  const items = violations.filter((t) => t.vehicleId === id);

  const [period, setPeriod] = useState<Period | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const chosen = within(items, period);
  const due = addUp(chosen.map((t) => t.amountDue));
  const dueElsewhere = addUp([...items.map((t) => t.amountDue), -due]);
  const now = readDate(today()) ?? '';
  const paidTickets = chosen.filter((t) => t.paidAmount > 0);

  // Remember which ones were new, so the label stays visible here
  // while the reminder on the previous screen is cleared.
  const [newIds, setNewIds] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [payError, setPayError] = useState('');
  const [copied, setCopied] = useState('');

  async function copy(text: string) {
    try {
      await Clipboard.setStringAsync(text);
      setCopied(text);
    } catch {
      // Some browsers refuse. The plate and ticket numbers are on screen to type instead.
      setCopied('');
    }
  }

  const unseen = items.filter((t) => t.isNew && !newIds.includes(t.id)).map((t) => t.id);
  const unseenKey = unseen.join();
  useEffect(() => {
    if (!unseenKey) return;
    setNewIds((current) => [...current, ...unseenKey.split(',')]);
    // If this fails, the reminder simply stays until the next visit.
    markSeen(id).catch(() => {});
    // Only when there is something new, not each time the list reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, unseenKey]);

  if (!vehicle && loading) return <Screen>{null}</Screen>;
  if (!vehicle) {
    return (
      <Screen>
        <Text style={styles.name}>This vehicle is no longer on your list.</Text>
        <Button label="Back to my vehicles" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Plate plate={vehicle.plate} state={vehicle.state} />

      {items.length > 0 ? (
        <PeriodPicker
          years={yearsOf(items)}
          onChange={(next) => {
            setPeriod(next);
            setVisible(PAGE);
          }}
        />
      ) : null}

      <View style={styles.totals}>
        <View style={styles.totalBox}>
          <Text style={styles.total}>{formatMoney(due)}</Text>
          <Text style={styles.detail}>due {period?.label ?? 'in total'}</Text>
        </View>
        <View style={styles.totalBox}>
          <Text style={[styles.total, { color: colors.paid }]}>
            {formatMoney(addUp(paidTickets.map((t) => t.paidAmount)))}
          </Text>
          <Text style={styles.detail}>
            paid {period?.label ?? 'so far'}, on {paidTickets.length}{' '}
            {paidTickets.length === 1 ? 'ticket' : 'tickets'}
          </Text>
        </View>
      </View>
      {dueElsewhere > 0 ? (
        <Text style={styles.elsewhere}>
          You also have {formatMoney(dueElsewhere)} due on tickets outside these dates.
        </Text>
      ) : null}

      {due + dueElsewhere > 0 ? (
        <View style={styles.pay}>
          <Button
            label="Copy plate and pay on NYC's site"
            onPress={async () => {
              setPayError('');
              // Copy without waiting: browsers only open a new tab as a direct result of the tap.
              copy(vehicle.plate);
              try {
                await Linking.openURL(PAY_ADDRESS);
              } catch {
                setPayError(`We could not open the page. Go to ${PAY_ADDRESS} in your browser.`);
              }
            }}
          />
          <ErrorText>{payError}</ErrorText>
          {copied === vehicle.plate ? (
            <Text accessibilityRole="alert" style={styles.copied}>
              Plate copied.
            </Text>
          ) : null}
          <Text style={styles.detail}>
            On NYC&apos;s page, choose &quot;Search By License Plate&quot;, paste {vehicle.plate},
            {vehicle.state === 'NY' ? '' : ` change the state to ${vehicle.state},`} and press Search
            to see every unpaid ticket. You pay the city directly. A payment can take a few days to
            show here.
          </Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <Text style={styles.detail}>
          {vehicle.lastCheckedAt
            ? 'No parking or camera tickets found for this plate.'
            : checking
              ? 'Checking NYC records…'
              : 'This plate has not been checked yet.'}
        </Text>
      ) : chosen.length === 0 ? (
        <Text style={styles.detail}>No tickets {period?.label}.</Text>
      ) : (
        <View>
          {chosen.slice(0, visible).map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowText}>
                {newIds.includes(item.id) ? <Text style={styles.newLabel}>New</Text> : null}
                <Text style={styles.name}>{item.description}</Text>
                <Text style={styles.detail}>
                  {[formatDate(item.issuedOn), item.place].filter(Boolean).join(', ')}
                </Text>
                {item.status === 'due' ? (
                  dueDate(item.issuedOn) < now ? (
                    <Text style={styles.late}>Was due {formatDate(dueDate(item.issuedOn))}</Text>
                  ) : (
                    <Text style={styles.dueBy}>Due by {formatDate(dueDate(item.issuedOn))}</Text>
                  )
                ) : null}
                {item.status === 'due' ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Copy ticket number ${item.ticketNumber}`}
                    hitSlop={8}
                    onPress={() => copy(item.ticketNumber)}
                  >
                    <Text style={styles.detail}>
                      Ticket {item.ticketNumber}{' '}
                      <Text style={styles.copy}>
                        {copied === item.ticketNumber ? 'Copied' : 'Copy'}
                      </Text>
                    </Text>
                  </Pressable>
                ) : null}
                {item.status === 'due' && item.paidAmount > 0 ? (
                  <Text style={styles.detail}>{formatMoney(item.paidAmount)} already paid</Text>
                ) : null}
              </View>
              <Text style={[styles.amount, item.amountDue === 0 && { color: colors.paid }]}>
                {item.amountDue > 0 ? formatMoney(item.amountDue) : item.status === 'paid' ? `Paid ${formatMoney(item.paidAmount)}` : 'Closed'}
              </Text>
            </View>
          ))}
        </View>
      )}

      {due > 0 ? (
        <Text style={styles.detail}>
          Due dates are worked out by AutoRadar as 30 days after the issue date, because NYC&apos;s
          records do not list them. For a camera ticket, go by the notice NYC mailed you.
        </Text>
      ) : null}

      {chosen.length > visible ? (
        <Button
          kind="quiet"
          label={`Show more (${chosen.length - visible} left)`}
          onPress={() => setVisible(visible + PAGE)}
        />
      ) : null}

      <Text style={styles.detail}>
        {vehicle.lastCheckedAt ? `Last checked ${formatWhen(vehicle.lastCheckedAt)}. ` : ''}
        Includes New York City parking tickets and camera violations. New ones can take a week or
        more to appear. Tickets from police traffic stops and other cities are not included.
        {period ? ' Dates are the day each ticket was issued, not the day it was paid.' : ''}
      </Text>

      {confirming ? (
        <View>
          <Text style={styles.name}>Stop watching {vehicle.plate}?</Text>
          <Button
            kind="danger"
            label="Yes, remove it"
            onPress={async () => {
              try {
                await removeVehicle(vehicle.id);
                if (router.canGoBack()) router.back();
                else router.replace('/');
              } catch (problem) {
                setError(messageFor(problem));
              }
            }}
          />
          <ErrorText>{error}</ErrorText>
          <Button kind="quiet" label="Keep it" onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <Button kind="danger" label="Remove this vehicle" onPress={() => setConfirming(true)} />
      )}
      <SampleNote>Preview: these violations are made up.</SampleNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pay: { gap: 8 },
  copied: { fontSize: 16, fontWeight: '600', color: colors.paid },
  copy: { fontWeight: '600', color: colors.plate },
  totals: { flexDirection: 'row', gap: 16 },
  totalBox: { flex: 1, gap: 2 },
  elsewhere: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.alert },
  total: { fontSize: 28, lineHeight: 33, fontWeight: '800', color: colors.ink },
  row: {
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowText: { flex: 1, gap: 3 },
  newLabel: {
    alignSelf: 'flex-start',
    backgroundColor: colors.alertSoft,
    color: colors.alert,
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '600', color: colors.ink },
  detail: { fontSize: 15, lineHeight: 21, color: colors.muted },
  dueBy: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.ink },
  late: { fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.alert },
  amount: { fontSize: 20, fontWeight: '700', color: colors.ink },
});
