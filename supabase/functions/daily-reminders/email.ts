// Writes the reminder email for one person. Kept apart from sending so it can be tested.

/** One row from the database function tickets_to_email. */
export type Ticket = {
  violation_id: string;
  user_id: string;
  email: string;
  plate: string;
  state: string;
  ticket_number: string;
  description: string;
  issued_on: string;
  place: string;
  amount_due: number;
  due_on: string;
  is_new: boolean;
  is_due_soon: boolean;
};

const APP = 'https://shahed92.github.io/AutoRadar/';
const PAY = 'https://a836-citypay.nyc.gov/citypay/Parking';
const MOST_LISTED = 20;

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function day(date: string) {
  const [year, month, dayOfMonth] = date.split('-').map(Number);
  return `${months[month - 1]} ${dayOfMonth}, ${year}`;
}

function money(amount: number) {
  const value = Number(amount);
  return `$${value.toFixed(Number.isInteger(value) ? 0 : 2)}`;
}

function safe(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Puts each person's tickets together, so nobody gets more than one email per run. */
export function byPerson<T extends { user_id: string }>(tickets: T[]) {
  const people = new Map<string, T[]>();
  for (const ticket of tickets) {
    people.set(ticket.user_id, [...(people.get(ticket.user_id) ?? []), ticket]);
  }
  return [...people.values()];
}

function subjectFor(fresh: Ticket[], dueSoon: Ticket[]) {
  if (fresh.length === 1) return `New ticket on ${fresh[0].plate}: ${money(fresh[0].amount_due)}`;
  if (fresh.length > 1) return `${fresh.length} new tickets on your vehicles`;
  if (dueSoon.length === 1) return `Ticket on ${dueSoon[0].plate} is due by ${day(dueSoon[0].due_on)}`;
  return `${dueSoon.length} tickets are due soon`;
}

export function writeEmail(tickets: Ticket[]) {
  // A ticket that is both new and due soon is listed once, as new.
  const fresh = tickets.filter((t) => t.is_new);
  const dueSoon = tickets.filter((t) => !t.is_new);
  const sections = [
    { title: fresh.length === 1 ? 'New ticket' : 'New tickets', items: fresh },
    { title: 'Due soon', items: dueSoon },
  ].filter((section) => section.items.length > 0);

  const lines = (t: Ticket) => [
    `${t.plate} (${t.state}): ${t.description}, ${money(t.amount_due)}`,
    `Issued ${[day(t.issued_on), t.place].filter(Boolean).join(', ')}. Ticket ${t.ticket_number}.`,
    `${t.is_due_soon || t.due_on >= today() ? 'Due by' : 'Was due'} ${day(t.due_on)}`,
  ];
  const more = (count: number) =>
    count > MOST_LISTED ? `And ${count - MOST_LISTED} more in the app.` : '';

  const notes = [
    'Due dates are worked out by AutoRadar as 30 days after the issue date. For a camera ticket, go by the notice NYC mailed you.',
    "If you already paid, NYC's records can take a few days to catch up. Do not pay twice.",
    'You get this email because you watch these plates in AutoRadar. To stop, remove the vehicle in the app.',
  ];

  const text = [
    ...sections.flatMap(({ title, items }) => [
      title.toUpperCase(),
      ...items.slice(0, MOST_LISTED).map((t) => lines(t).join('\n')),
      more(items.length),
    ]),
    `See your tickets: ${APP}`,
    `Pay on NYC's website: ${PAY}`,
    ...notes,
  ]
    .filter(Boolean)
    .join('\n\n');

  const html = [
    '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1a1a1a;max-width:560px">',
    ...sections.flatMap(({ title, items }) => [
      `<h2 style="font-size:20px;margin:24px 0 8px">${title}</h2>`,
      ...items.slice(0, MOST_LISTED).map((t) => {
        const [what, where, when] = lines(t).map(safe);
        return `<p style="margin:0 0 16px"><strong>${what}</strong><br>${where}<br><strong>${when}</strong></p>`;
      }),
      more(items.length) && `<p>${more(items.length)}</p>`,
    ]),
    `<p><a href="${APP}">See your tickets in AutoRadar</a><br><a href="${PAY}">Pay on NYC's website</a></p>`,
    ...notes.map((note) => `<p style="font-size:14px;color:#555555;margin:0 0 8px">${safe(note)}</p>`),
    '</div>',
  ]
    .filter(Boolean)
    .join('\n');

  return { subject: subjectFor(fresh, dueSoon), text, html };
}

/** The short version, for a notification on a phone. */
export function writePush(tickets: Ticket[]) {
  const fresh = tickets.filter((t) => t.is_new);
  const dueSoon = tickets.filter((t) => !t.is_new);
  const [only] = tickets;
  const body =
    tickets.length > 1
      ? 'Open AutoRadar to see them.'
      : only.is_new
        ? `${only.description}. ${only.due_on >= today() ? 'Due by' : 'Was due'} ${day(only.due_on)}.`
        : `${only.description}, ${money(only.amount_due)}.`;
  return { title: subjectFor(fresh, dueSoon), body };
}

/** Today's date in New York, as year-month-day. */
function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}
