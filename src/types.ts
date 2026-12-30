// The shapes of the information the screens work with.

export type Vehicle = {
  id: string;
  plate: string;
  state: string;
  nickname: string;
  /** When we last compared this plate with NYC's records; null means not yet. */
  lastCheckedAt: string | null;
  /** From photos, once the person confirmed them. Empty when unknown. */
  make: string;
  model: string;
  year: number | null;
  /** Only the end of the VIN is kept. It is enough to recognize the same vehicle again. */
  vinLast4: string;
};

export type VehicleDetails = Partial<Pick<Vehicle, 'make' | 'model' | 'year' | 'vinLast4'>>;

export type NewVehicle = Pick<Vehicle, 'plate' | 'state' | 'nickname'>;

export type Violation = {
  id: string;
  vehicleId: string;
  /** The number printed on the ticket, which NYC calls the violation or summons number. */
  ticketNumber: string;
  description: string;
  issuedOn: string; // year-month-day, such as 2026-12-16
  place: string;
  amountDue: number;
  paidAmount: number;
  /** "closed" covers tickets that were dismissed or have expired. */
  status: 'due' | 'paid' | 'closed';
  isNew: boolean;
};

export type LoginMethod = 'email' | 'phone';

export type ReminderKind = 'registration' | 'insurance' | 'inspection';

/** What the person confirms. A vehicle has at most one of each kind. */
export type NewReminder = {
  vehicleId: string;
  kind: ReminderKind;
  expiresOn: string; // year-month-day
  /** The document gave only a month, so expiresOn is that month's last day. */
  monthOnly: boolean;
  /** Insurance only. */
  company: string;
  effectiveOn: string | null;
  /** The last 4 characters of the policy or sticker number. */
  referenceLast4: string;
};

export type VehicleReminder = NewReminder & {
  id: string;
  remindersOn: boolean;
  /** Days before the date, from 60, 30, 15, 7, 1 and 0. */
  remindDays: number[];
  /** The last step someone pressed "Got it" on. */
  seenStep: number | null;
};
