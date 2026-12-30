// Turns the words found in a photo into details for a reminder. Nothing here is a guess: a date
// counts as the expiration date only when the document itself says so. Anything else is left
// empty, and the dates that were seen are offered for the person to choose from.
// Full VINs and policy numbers never leave this file. Only their last 4 characters do.
import type { ReminderKind } from '../types';

export type Word = { text: string; confidence: number };
export type Line = Word[];

/** "sure" is false when the letters were hard to read, so the person is asked to check. */
export type Found = { value: string; sure: boolean };

export type Field =
  | 'plate' | 'state' | 'make' | 'model' | 'year' | 'vinLast4'
  | 'expires' | 'effective' | 'company' | 'reference';

export type Reading = {
  kind: ReminderKind | null;
  kindSure: boolean;
  /** "expires" is year-month-day, or year-month when the document gives only a month. */
  fields: Partial<Record<Field, Found>>;
  /** Every date in the photo, for when it is unclear which one is the expiration date. */
  dates: string[];
};

const CLEAR = 75; // Below this, the text reader itself says it is not confident.

const LONG_WORDS = [
  'REGISTRATION', 'INSURANCE', 'INSPECTION', 'EXPIRATION', 'EFFECTIVE', 'CERTIFICATE',
  'IDENTIFICATION', 'DEPARTMENT', 'EMISSIONS', 'LIABILITY',
];

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** Repairs a long word with a letter or two misread, such as EXPIRAT1ON. */
function repair(word: string) {
  const match = word.match(/^([^A-Z0-9]*)([A-Z0-9|]{8,15})([^A-Z0-9]*)$/);
  if (!match) return word;
  const near = LONG_WORDS.find((w) => distance(match[2], w) <= (w.length >= 10 ? 2 : 1));
  // INSPECTED and similar are words of their own, and must not become INSPECTION.
  return near && !/ED$/.test(match[2]) ? match[1] + near + match[3] : word;
}

type Row = { text: string; confidenceOf: (start: number, end: number) => number };

function toRow(line: Line): Row {
  let text = '';
  const spots: { start: number; end: number; confidence: number }[] = [];
  for (const word of line) {
    const fixed = repair(word.text.toUpperCase());
    if (text) text += ' ';
    spots.push({ start: text.length, end: text.length + fixed.length, confidence: word.confidence });
    text += fixed;
  }
  return {
    text,
    confidenceOf: (start, end) =>
      Math.min(...spots.filter((s) => s.start < end && s.end > start).map((s) => s.confidence)),
  };
}

// ---- Dates

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH =
  '(JAN(?:UARY)?|FEB(?:RUARY)?|MAR(?:CH)?|APR(?:IL)?|MAY|JUNE?|JULY?|AUG(?:UST)?|SEPT?(?:EMBER)?|OCT(?:OBER)?|NOV(?:EMBER)?|DEC(?:EMBER)?)\\b\\.?';
const N = '[\\dOIL]'; // O, I and L are often a misread 0 or 1.
const SEP = '\\s?[/.\\-]\\s?';

type Spot = { value: string; start: number; end: number; sure: boolean };

const digits = (text: string) => Number(text.replace(/O/g, '0').replace(/[IL]/g, '1'));
const fullYear = (text: string) => {
  const year = digits(text);
  return text.length > 2 ? year : year > 60 ? 1900 + year : 2000 + year;
};

function makeDate(year: number, month: number, day?: number) {
  if (year < 1900 || year > 2099 || month < 1 || month > 12) return null;
  const two = (n: number) => String(n).padStart(2, '0');
  if (day === undefined) return `${year}-${two(month)}`;
  if (day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;
  return `${year}-${two(month)}-${two(day)}`;
}

const monthNumber = (name: string) => MONTHS.indexOf(name.slice(0, 3)) + 1;

// Tried in this order, so that a full date is never cut down to a month.
const PATTERNS: [RegExp, (m: RegExpMatchArray) => string | null][] = [
  [
    new RegExp(`(?<![\\w/])(\\d{4})-(${N}{2})-(${N}{2})(?!\\w)`, 'g'),
    (m) => makeDate(digits(m[1]), digits(m[2]), digits(m[3])),
  ],
  [
    new RegExp(`(?<![\\w/.-])(${N}{1,2})${SEP}(${N}{1,2})${SEP}(${N}{4}|${N}{2})(?![\\w/])`, 'g'),
    (m) => makeDate(fullYear(m[3]), digits(m[1]), digits(m[2])),
  ],
  [
    new RegExp(`\\b${MONTH}\\s*(${N}{1,2})(?:ST|ND|RD|TH)?\\s*,?\\s+(\\d{4})\\b`, 'g'),
    (m) => makeDate(digits(m[3]), monthNumber(m[1]), digits(m[2])),
  ],
  [
    new RegExp(`(?<!\\w)(${N}{1,2})[\\s-]?${MONTH}[\\s,-]*(\\d{4}|\\d{2})\\b`, 'g'),
    (m) => makeDate(fullYear(m[3]), monthNumber(m[2]), digits(m[1])),
  ],
  [
    new RegExp(`\\b${MONTH}[\\s,/-]*(20\\d{2})\\b`, 'g'),
    (m) => makeDate(digits(m[2]), monthNumber(m[1])),
  ],
  [
    new RegExp(`(?<![\\w/.-])(${N}{1,2})\\s?[/-]\\s?(20\\d{2})(?![\\w/-])`, 'g'),
    (m) => makeDate(digits(m[2]), digits(m[1])),
  ],
];

function findDates(row: Row): Spot[] {
  const spots: Spot[] = [];
  for (const [pattern, read] of PATTERNS) {
    for (const match of row.text.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (spots.some((s) => start < s.end && end > s.start)) continue;
      const value = read(match);
      if (!value) continue;
      const repaired = match.slice(1).some((part) => /\d/.test(part) && /[OIL]/.test(part));
      spots.push({ value, start, end, sure: !repaired && row.confidenceOf(start, end) >= CLEAR });
    }
  }
  return spots.sort((a, b) => a.start - b.start);
}

// ---- What each date means

type Meaning = 'expires' | 'effective' | 'other';
const LABELS: [Meaning, RegExp][] = [
  [
    'expires',
    /\b(?:EXPIRATION|EXPIRES?|EXPIRY|EXPIRING|EXP|VALID (?:THRU|THROUGH|UNTIL|TO)|GOOD (?:THRU|THROUGH|UNTIL)|NOT VALID AFTER|INSPECTION DUE|RENEW BY)\b/g,
  ],
  ['effective', /\b(?:EFFECTIVE|EFF|VALID FROM|INCEPTION|ISSUED?|INSPECTED|INSPECTION DATE|FROM)\b/g],
  ['other', /\b(?:DOB|BIRTH|BORN|PRINTED|PAID|PURCHASED?|SOLD)\b/g],
];

function findLabels(text: string) {
  return LABELS.flatMap(([meaning, pattern]) =>
    [...text.matchAll(pattern)].map((m) => ({ meaning, start: m.index, end: m.index + m[0].length })),
  ).sort((a, b) => a.start - b.start);
}

type Meant = Spot & { meaning: Meaning | null };

/** Uses the label just before each date, a range such as "1/1/27 to 7/1/27", or headings above. */
function explainDates(rows: Row[]): Meant[] {
  return rows.flatMap((row, index) => {
    const dates = findDates(row);
    if (dates.length === 0) return [];
    const labels = findLabels(row.text);
    // A heading row has labels but no dates of its own, and can be one or two rows up.
    const above = [index - 1, index - 2]
      .filter((i) => i >= 0)
      .map((i) => (findDates(rows[i]).length === 0 ? findLabels(rows[i].text) : []))
      .find((found) => found.length > 0);
    return dates.map((date, i) => {
      const previous = dates[i - 1];
      const next = dates[i + 1];
      const between = (a?: Spot, b?: Spot) =>
        !!a && !!b && /^\s*(?:TO|THRU|THROUGH|UNTIL|-|–|—)\s*$/.test(row.text.slice(a.end, b.start));
      if (between(previous, date)) return { ...date, meaning: 'expires' as const };
      if (between(date, next)) return { ...date, meaning: 'effective' as const };
      const before = labels.filter((l) => l.end <= date.start && l.start >= (previous?.end ?? 0));
      const label = before[before.length - 1];
      if (label) return { ...date, meaning: label.meaning };
      if (labels.length === 0 && above?.length === dates.length) {
        return { ...date, meaning: above[i].meaning };
      }
      return { ...date, meaning: null };
    });
  });
}

/** The date with this meaning. If the photo gives two different ones, neither is used. */
function pick(dates: Meant[], meaning: Meaning): Found | undefined {
  const matching = dates.filter((d) => d.meaning === meaning);
  if (new Set(matching.map((d) => d.value)).size !== 1) return undefined;
  return { value: matching[0].value, sure: matching.some((d) => d.sure) };
}

/** Stickers can print EXPIRES, the month and the year on rows of their own. */
function stackedMonth(rows: Row[]): Found | undefined {
  const start = rows.findIndex((r) => findLabels(r.text).some((l) => l.meaning === 'expires'));
  if (start < 0) return undefined;
  const text = rows.slice(start, start + 4).map((r) => r.text).join(' ');
  const [found] = findDates({ text, confidenceOf: () => 0 });
  return found && { value: found.value, sure: false };
}

// ---- What kind of document it is

const CLUES: Record<ReminderKind, [RegExp, number][]> = {
  registration: [
    [/\bREGISTRATION\b/, 3], [/\bREGISTRANT\b/, 2], [/\bREGISTERED\b/, 2], [/\bPLATE\b/, 1],
    [/\bMOTOR VEHICLES?\b/, 1], [/\b(?:UNLADEN|CYL|WT|FUEL|BODY)\b/, 1],
  ],
  insurance: [
    [/\bINSURANCE\b/, 3], [/\bPOLICY\b/, 2], [/\bINSURED\b/, 2], [/\bNAIC\b/, 2], [/\bINSURER\b/, 2],
    [/\b(?:COVERAGE|LIABILITY)\b/, 1], [/\bIDENTIFICATION CARD\b/, 1], [/\bAGENT\b/, 1],
  ],
  inspection: [
    [/\bINSPECTION\b/, 3], [/\bINSPECT(?:ED|OR)\b/, 2], [/\bSTICKER\b/, 2], [/\bEMISSIONS?\b/, 2],
    [/\bSTATION\b/, 1], [/\bODOMETER\b/, 1], [/\bSAFETY\b/, 1],
  ],
};

function classify(text: string, company: boolean) {
  const scores = (Object.keys(CLUES) as ReminderKind[])
    .map((kind) => ({
      kind,
      score:
        CLUES[kind].reduce((sum, [clue, points]) => sum + (clue.test(text) ? points : 0), 0) +
        (kind === 'insurance' && company ? 2 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const [best, second] = scores;
  if (best.score < 3 || best.score === second.score) return { kind: null, kindSure: false };
  return { kind: best.kind, kindSure: best.score - second.score >= 2 };
}

// ---- The vehicle

const STATES: Record<string, string> = {
  ALABAMA: 'AL', ALASKA: 'AK', ARIZONA: 'AZ', ARKANSAS: 'AR', CALIFORNIA: 'CA', COLORADO: 'CO',
  CONNECTICUT: 'CT', DELAWARE: 'DE', FLORIDA: 'FL', GEORGIA: 'GA', HAWAII: 'HI', IDAHO: 'ID',
  ILLINOIS: 'IL', INDIANA: 'IN', IOWA: 'IA', KANSAS: 'KS', KENTUCKY: 'KY', LOUISIANA: 'LA',
  MAINE: 'ME', MARYLAND: 'MD', MASSACHUSETTS: 'MA', MICHIGAN: 'MI', MINNESOTA: 'MN',
  MISSISSIPPI: 'MS', MISSOURI: 'MO', MONTANA: 'MT', NEBRASKA: 'NE', NEVADA: 'NV',
  'NEW HAMPSHIRE': 'NH', 'NEW JERSEY': 'NJ', 'NEW MEXICO': 'NM', 'NEW YORK': 'NY',
  'NORTH CAROLINA': 'NC', 'NORTH DAKOTA': 'ND', OHIO: 'OH', OKLAHOMA: 'OK', OREGON: 'OR',
  PENNSYLVANIA: 'PA', 'RHODE ISLAND': 'RI', 'SOUTH CAROLINA': 'SC', 'SOUTH DAKOTA': 'SD',
  TENNESSEE: 'TN', TEXAS: 'TX', UTAH: 'UT', VERMONT: 'VT', 'WEST VIRGINIA': 'WV', VIRGINIA: 'VA',
  WASHINGTON: 'WA', WISCONSIN: 'WI', WYOMING: 'WY',
};

const MAKES: Record<string, string> = Object.fromEntries(
  [
    'Acura', 'Audi', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler', 'Dodge', 'Fiat', 'Ford',
    'Genesis', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia', 'Land Rover', 'Lexus',
    'Lincoln', 'Lucid', 'Maserati', 'Mazda', 'Mercedes-Benz', 'Mercury', 'Mini', 'Mitsubishi',
    'Nissan', 'Polestar', 'Pontiac', 'Porsche', 'Ram', 'Rivian', 'Saab', 'Saturn', 'Scion', 'Subaru',
    'Suzuki', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo', 'Harley-Davidson', 'Yamaha', 'Kawasaki',
  ].map((make) => [make.toUpperCase(), make]),
);
// The short forms some states print.
Object.assign(MAKES, {
  TOYOT: 'Toyota', HYUND: 'Hyundai', NISSA: 'Nissan', CHEVR: 'Chevrolet', CHEVY: 'Chevrolet',
  'ME/BE': 'Mercedes-Benz', MERCEDES: 'Mercedes-Benz', VOLKS: 'Volkswagen', INFIN: 'Infiniti',
  SUBAR: 'Subaru', LEXUS: 'Lexus', MITSU: 'Mitsubishi', CADIL: 'Cadillac', CHRYS: 'Chrysler',
});

const NOT_A_MODEL =
  /^(?:MAKE|MODEL|YEAR|VIN|BODY|TYPE|COLOR|PLATE|VEHICLE|OF|AND|THE|INSURANCE|SUBN|SEDAN|4DSD|2DSD|SUV|EXP|EXPIRES|NO|NUMBER|FINANCIAL|CREDIT|LEASE|MOTOR|MOTORS)$/;

const COMPANIES: [RegExp, string][] = [
  [/\bGEICO\b|GOVERNMENT EMPLOYEES INS/, 'GEICO'], [/\bPROGRESSIVE\b/, 'Progressive'],
  [/\bSTATE FARM\b/, 'State Farm'], [/\bALLSTATE\b/, 'Allstate'],
  [/\bLIBERTY MUTUAL\b/, 'Liberty Mutual'], [/\bTRAVELERS\b/, 'Travelers'], [/\bUSAA\b/, 'USAA'],
  [/\bNATIONWIDE\b/, 'Nationwide'], [/\bFARMERS\b/, 'Farmers'],
  [/\bAMERICAN TRANSIT\b/, 'American Transit'], [/\bHEREFORD\b/, 'Hereford'],
  [/\bMAYA ASSURANCE\b/, 'Maya Assurance'], [/\bPLYMOUTH ROCK\b/, 'Plymouth Rock'],
  [/\bNYCM\b|NEW YORK CENTRAL MUTUAL/, 'NYCM Insurance'], [/\bKEMPER\b/, 'Kemper'],
  [/\bMETLIFE\b/, 'MetLife'], [/\bESURANCE\b/, 'Esurance'], [/\bHARTFORD\b/, 'The Hartford'],
  [/\bERIE INS/, 'Erie Insurance'], [/\bAMICA\b/, 'Amica'], [/\bMERCURY INS/, 'Mercury Insurance'],
  [/\bNATIONAL GENERAL\b/, 'National General'], [/\bTHE GENERAL\b/, 'The General'],
  [/\bSAFECO\b/, 'Safeco'], [/\bBRISTOL WEST\b/, 'Bristol West'], [/\bDAIRYLAND\b/, 'Dairyland'],
  [/\bENCOMPASS\b/, 'Encompass'], [/\bLEMONADE\b/, 'Lemonade'], [/\bROOT INS/, 'Root'],
  [/\bCHUBB\b/, 'Chubb'], [/\bHANOVER INS/, 'The Hanover'],
];

/** The ninth character of a VIN is worked out from the others, so a misread one can be noticed. */
export function vinIsValid(vin: string) {
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) return false;
  const values = '0123456789.ABCDEFGH..JKLMN.P.R..STUVWXYZ';
  const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
  const sum = [...vin].reduce((total, c, i) => total + (values.indexOf(c) % 10) * weights[i], 0);
  return vin[8] === '0123456789X'[sum % 11];
}

/** Finds the first match in any row, and how clearly it was printed. */
function search(rows: Row[], pattern: RegExp) {
  for (const row of rows) {
    const match = row.text.match(pattern);
    if (match?.[1]) {
      const start = match.index! + match[0].lastIndexOf(match[1]);
      const sure = row.confidenceOf(start, start + match[1].length) >= CLEAR;
      return { value: match[1], sure };
    }
  }
  return undefined;
}

const clean = (text: string) => text.replace(/[^A-Z0-9]/g, '');

function findPlate(rows: Row[], savedPlates: string[]): Found | undefined {
  // A plate the person already saved is the strongest clue, wherever it is printed.
  for (const row of rows) {
    const words = row.text.split(' ').map(clean);
    for (let i = 0; i < words.length; i++) {
      const one = words[i];
      const two = one + (words[i + 1] ?? '');
      const saved = savedPlates.find((p) => p.length >= 4 && (p === one || p === two));
      if (saved) return { value: saved, sure: true };
    }
  }
  const found = search(
    rows,
    /\b(?:PLATE|PLT|TAG)(?:\s*(?:NO|NUMBER|NUM|#))?\s*[.:#]*\s*((?=[A-Z0-9 -]*\d)[A-Z0-9]{2,4}[ -][A-Z0-9]{2,5}|(?=[A-Z0-9]*\d)[A-Z0-9]{4,8})(?![A-Z0-9/])/,
  );
  const value = found && clean(found.value);
  return value && value.length >= 4 && value.length <= 8 ? { value, sure: found.sure } : undefined;
}

function findVehicle(rows: Row[]): Reading['fields'] {
  const fields: Reading['fields'] = {};
  const text = rows.map((r) => r.text).join('\n');

  for (const token of text.split(/[\s:#]+/).map(clean)) {
    if (token.length !== 17 || !/\d/.test(token) || !/[A-Z]/.test(token)) continue;
    const vin = token.replace(/[OQ]/g, '0').replace(/I/g, '1');
    fields.vinLast4 = { value: vin.slice(-4), sure: vinIsValid(vin) };
    if (fields.vinLast4.sure) break;
  }

  const names = [...text.matchAll(new RegExp(`\\b(${Object.keys(STATES).join('|')})\\b`, 'g'))];
  const short = text.match(/\bSTATE\s*:?\s*([A-Z]{2})\b/)?.[1];
  const states = new Set(names.map((m) => STATES[m[1]]));
  if (short && Object.values(STATES).includes(short)) fields.state = { value: short, sure: true };
  else if (states.size > 0) fields.state = { value: [...states][0], sure: states.size === 1 };

  for (const row of rows) {
    const words = row.text.split(' ');
    const at = words.findIndex((w, i) => {
      const word = w.replace(/^[^A-Z]+|[^A-Z]+$/g, '');
      // "Mercury Insurance" and "Ram" inside a name are not vehicles.
      return !!MAKES[word] && !/^INS/.test(words[i + 1] ?? '');
    });
    const two = words.findIndex((w, i) => MAKES[`${w} ${words[i + 1]}`]);
    const start = two >= 0 ? two : at;
    if (start < 0) continue;
    const name = two >= 0 ? `${words[two]} ${words[two + 1]}` : words[at].replace(/^[^A-Z]+|[^A-Z]+$/g, '');
    const year = row.text.match(/(?<![\d/.-])(19[89]\d|20[0-4]\d)(?![\d/.-])/)?.[1];
    const labelled = /\bMAKE\b/.test(row.text);
    // A lone make could be part of a name or address, so it needs a year or a label next to it.
    if (!year && !labelled) continue;
    const offset = row.text.indexOf(name);
    fields.make = {
      value: MAKES[name],
      sure: row.confidenceOf(offset, offset + name.length) >= CLEAR,
    };
    if (year) fields.year = { value: year, sure: true };
    const rest = words.slice(start + (two >= 0 ? 2 : 1)).map((w) => w.replace(/[^A-Z0-9-]/g, ''));
    const model = rest[0] === 'MODEL' ? rest[1] : rest[0];
    if (model && model.length <= 20 && !NOT_A_MODEL.test(model) && model !== year && !/^\d{4,}$/.test(model)) {
      const nice = /\d/.test(model) || model.length <= 3 ? model : model[0] + model.slice(1).toLowerCase();
      fields.model = { value: nice, sure: fields.make.sure };
    }
    break;
  }
  fields.year ??= search(rows, /\bYEAR\s*:?\s*(19[89]\d|20[0-4]\d)\b/);
  return fields;
}

function findCompany(rows: Row[]): Found | undefined {
  const text = rows.map((r) => r.text).join('\n');
  const known = COMPANIES.find(([pattern]) => pattern.test(text));
  if (known) return { value: known[1], sure: true };
  const named = search(rows, /^([A-Z&.' ]{3,40}?) (?:INSURANCE|INS|ASSURANCE|INDEMNITY|CASUALTY)\b.*\b(?:CO|COMPANY|CORP|GROUP)\b/);
  if (!named) return undefined;
  const nice = named.value.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return { value: nice.trim(), sure: false };
}

const lastFour = (found: Found | undefined) =>
  found && { value: clean(found.value).slice(-4), sure: found.sure };

export function readDocument(lines: Line[], savedPlates: string[] = []): Reading {
  const rows = lines.filter((l) => l.length > 0).map(toRow);
  const text = rows.map((r) => r.text).join('\n');
  const company = findCompany(rows);
  const { kind, kindSure } = classify(text, !!company);

  const dates = explainDates(rows);
  let expires = pick(dates, 'expires');
  const effective = pick(dates, 'effective');
  if (!expires && kind === 'inspection' && !dates.some((d) => d.meaning === 'expires')) {
    expires = stackedMonth(rows);
  }
  // An end before the start means that something was misread.
  if (expires && effective && expires.value < effective.value.slice(0, expires.value.length)) {
    expires = { ...expires, sure: false };
  }
  const nextYears = new Date().getFullYear() + 11;
  if (expires && (Number(expires.value.slice(0, 4)) > nextYears || expires.value < '2000')) {
    expires = undefined;
  }

  const fields: Reading['fields'] = { ...findVehicle(rows), expires };
  fields.plate = findPlate(rows, savedPlates);
  if (kind === 'insurance') {
    fields.company = company;
    fields.effective = effective && effective.value.length === 10 ? effective : undefined;
    fields.reference = lastFour(
      search(rows, /\bPOLICY\s*(?:NUMBER|NUM|NO|#)?\s*[.:#]*\s*((?=(?:[A-Z-]*\d){4})[A-Z0-9][A-Z0-9-]{4,19})(?![/\w])/),
    );
  }
  if (kind === 'inspection') {
    fields.reference = lastFour(
      search(rows, /\b(?:STICKER|CERTIFICATE|CERT|INSPECTION|SERIAL)\s*(?:NUMBER|NUM|NO|#)\s*[.:#]*\s*((?=(?:[A-Z-]*\d){4})[A-Z0-9-]{4,14})(?![/\w])/),
    );
  }
  for (const key of Object.keys(fields) as Field[]) if (!fields[key]) delete fields[key];

  return { kind, kindSure, fields, dates: [...new Set(dates.map((d) => d.value))] };
}
