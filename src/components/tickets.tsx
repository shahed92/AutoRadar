// Shows tickets, totals and the way to pay. Used for saved vehicles and for the public search.
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { formatDate, formatMoney } from '../format';
import { addUp, dueDate, readDate, today } from '../period';
import { ticketPicture } from '../search';
import type { Violation } from '../types';
import { Button, ErrorText } from './ui';
import { themed, useTheme } from '../theme';

const PAGE = 50;

// The city's own search-and-pay page. AutoRadar only opens it and never handles a payment.
// Its results cannot be linked to: the city checks that a person is doing the search.
const PAY_ADDRESS = 'https://a836-citypay.nyc.gov/citypay/Parking';

/** Remembers what was copied last, to show "Copied" next to it. */
function useCopy() {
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
  return { copied, copy };
}

export function Totals({ tickets, period }: { tickets: Violation[]; period?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const paid = tickets.filter((t) => t.paidAmount > 0);
  return (
    <View style={styles.totals}>
      <View style={styles.totalBox}>
        <Text style={styles.total}>{formatMoney(addUp(tickets.map((t) => t.amountDue)))}</Text>
        <Text style={styles.detail}>due {period ?? 'in total'}</Text>
      </View>
      <View style={styles.totalBox}>
        <Text style={[styles.total, { color: colors.paid }]}>
          {formatMoney(addUp(paid.map((t) => t.paidAmount)))}
        </Text>
        <Text style={styles.detail}>
          paid {period ?? 'so far'}, on {paid.length} {paid.length === 1 ? 'ticket' : 'tickets'}
        </Text>
      </View>
    </View>
  );
}

export function PayOnNyc({ plate, state }: { plate: string; state: string }) {
  const styles = useStyles();
  const { copied, copy } = useCopy();
  const [error, setError] = useState('');
  return (
    <View style={styles.pay}>
      <Button
        label="Copy plate and pay on NYC's site"
        onPress={async () => {
          setError('');
          // Copy without waiting: browsers only open a new tab as a direct result of the tap.
          copy(plate);
          try {
            await Linking.openURL(PAY_ADDRESS);
          } catch {
            setError(`We could not open the page. Go to ${PAY_ADDRESS} in your browser.`);
          }
        }}
      />
      <ErrorText>{error}</ErrorText>
      {copied === plate ? (
        <Text accessibilityRole="alert" style={styles.copied}>
          Plate copied.
        </Text>
      ) : null}
      <Text style={styles.detail}>
        On NYC&apos;s page, choose &quot;Search By License Plate&quot;, paste {plate},
        {state === 'NY' ? '' : ` change the state to ${state},`} and press Search to see every
        unpaid ticket. You pay the city directly. A payment can take a few days to show here.
      </Text>
    </View>
  );
}

export function TicketList({ tickets, newIds = [] }: { tickets: Violation[]; newIds?: string[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { copied, copy } = useCopy();
  const [visible, setVisible] = useState(PAGE);
  const [notOpened, setNotOpened] = useState('');
  const now = readDate(today()) ?? '';
  return (
    <>
      <View>
        {tickets.slice(0, visible).map((item) => {
          const due = dueDate(item.issuedOn);
          return (
            <View key={item.id} style={styles.row}>
              <View style={styles.rowText}>
                {newIds.includes(item.id) ? <Text style={styles.newLabel}>New</Text> : null}
                <Text style={styles.name}>{item.description}</Text>
                <Text style={styles.detail}>
                  {[formatDate(item.issuedOn), item.place].filter(Boolean).join(', ')}
                </Text>
                {item.status === 'due' ? (
                  <>
                    {due < now ? (
                      <Text style={styles.late}>Was due {formatDate(due)}</Text>
                    ) : (
                      <Text style={styles.dueBy}>Due by {formatDate(due)}</Text>
                    )}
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
                    {item.paidAmount > 0 ? (
                      <Text style={styles.detail}>{formatMoney(item.paidAmount)} already paid</Text>
                    ) : null}
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`View ticket ${item.ticketNumber} on NYC's site`}
                      onPress={() => {
                        setNotOpened('');
                        Linking.openURL(ticketPicture(item.ticketNumber)).catch(() =>
                          setNotOpened(item.id),
                        );
                      }}
                      style={({ pressed }) => [styles.view, pressed && { opacity: 0.6 }]}
                    >
                      <Text style={styles.viewText}>View ticket</Text>
                    </Pressable>
                    {notOpened === item.id ? (
                      <ErrorText>We could not open NYC&apos;s page. Please try again.</ErrorText>
                    ) : null}
                  </>
                ) : null}
              </View>
              <Text style={[styles.amount, item.amountDue === 0 && { color: colors.paid }]}>
                {item.amountDue > 0
                  ? formatMoney(item.amountDue)
                  : item.status === 'paid'
                    ? `Paid ${formatMoney(item.paidAmount)}`
                    : 'Closed'}
              </Text>
            </View>
          );
        })}
      </View>
      {tickets.some((t) => t.status === 'due') ? (
        <Text style={styles.detail}>
          Due dates are worked out by AutoRadar as 30 days after the issue date, because NYC&apos;s
          records do not list them. For a camera ticket, go by the notice NYC mailed you. View
          ticket opens NYC&apos;s own picture of the ticket, which may be missing for some.
        </Text>
      ) : null}
      {tickets.length > visible ? (
        <Button
          kind="quiet"
          label={`Show more (${tickets.length - visible} left)`}
          onPress={() => setVisible(visible + PAGE)}
        />
      ) : null}
    </>
  );
}

/** Good news: a plate without any tickets. The wording is the owner's. */
export function NoTickets({ plate }: { plate: string }) {
  const styles = useStyles();
  return (
    <View style={styles.none}>
      <Text style={styles.noneTitle}>
        <Text aria-hidden>✅ </Text>No tickets found
      </Text>
      <Text style={styles.noneMain}>No parking or camera violations were found for {plate}.</Text>
      <Text style={styles.noneDetail}>
        Recent violations may take a week or more to appear. Please double-check your license plate
        number.
      </Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  none: {
    alignItems: 'center',
    gap: 12,
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  noneTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
    color: colors.ink,
  },
  noneMain: { fontSize: 17, lineHeight: 24, textAlign: 'center', color: colors.ink },
  noneDetail: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.ink,
  },
  pay: { gap: 8 },
  copied: { fontSize: 16, fontWeight: '600', color: colors.paid },
  copy: { fontWeight: '600', color: colors.plate },
  totals: { flexDirection: 'row', gap: 16 },
  totalBox: {
    flex: 1,
    gap: 2,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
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
  view: {
    alignSelf: 'flex-start',
    minHeight: 44,
    marginTop: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  viewText: { fontSize: 16, fontWeight: '700', color: colors.ink },
  amount: { fontSize: 20, fontWeight: '700', color: colors.ink },
}));
