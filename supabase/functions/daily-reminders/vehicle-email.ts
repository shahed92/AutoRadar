// Writes the email and notification about registration, insurance and inspection dates.
// Kept apart from sending so it can be tested.

/** One row from the database function vehicle_reminders_due. */
export type VehicleReminder = {
  reminder_id: string;
  user_id: string;
  email: string;
  plate: string;
  state: string;
  nickname: string;
  kind: 'registration' | 'insurance' | 'inspection';
  expires_on: string;
  month_only: boolean;
  step: number;
  days_left: number;
  need_email: boolean;
  need_push: boolean;
};

const APP = 'https://shahed92.github.io/AutoRadar/';
const names = { registration: 'Registration', insurance: 'Insurance', inspection: 'Inspection' };
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function day(date: string) {
  const [year, month, dayOfMonth] = date.split('-').map(Number);
  return `${months[month - 1]} ${dayOfMonth}, ${year}`;
}

function when(left: number) {
  if (left === 0) return 'expires today';
  if (left === 1) return 'expires tomorrow';
  if (left === -1) return 'expired yesterday';
  return left > 0 ? `expires in ${left} days` : `expired ${-left} days ago`;
}

function safe(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function subjectFor(items: VehicleReminder[]) {
  const [first] = items;
  return items.length === 1
    ? `${names[first.kind]} for ${first.plate} ${when(first.days_left)}`
    : `${items.length} vehicle dates need your attention`;
}

export function writeVehicleEmail(items: VehicleReminder[]) {
  const lines = items.map((r) => [
    `${r.plate} (${r.state})${r.nickname ? `, ${r.nickname}` : ''}: ${names[r.kind].toLowerCase()} ${when(r.days_left)}`,
    r.month_only
      ? `${day(r.expires_on)}, the last day of the month you saved`
      : day(r.expires_on),
  ]);
  const notes = [
    'Already renewed? Open AutoRadar and add a photo of the new document, or type the new date. The old reminders stop.',
    'These dates are the ones you saved, so please go by your own documents. You can change or turn off each reminder in the app.',
  ];
  return {
    subject: subjectFor(items),
    text: [...lines.map((l) => l.join('\n')), `Open AutoRadar: ${APP}`, ...notes].join('\n\n'),
    html: [
      '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1a1a1a;max-width:560px">',
      ...lines.map(([what, date]) => `<p style="margin:0 0 16px"><strong>${safe(what)}</strong><br>${safe(date)}</p>`),
      `<p><a href="${APP}">Open AutoRadar</a></p>`,
      ...notes.map((note) => `<p style="font-size:14px;color:#555555;margin:0 0 8px">${note}</p>`),
      '</div>',
    ].join('\n'),
  };
}

export function writeVehiclePush(items: VehicleReminder[]) {
  const [only] = items;
  return {
    title: subjectFor(items),
    body: items.length > 1 ? 'Open AutoRadar to see them.' : `${day(only.expires_on)}. Open AutoRadar to update it.`,
  };
}
