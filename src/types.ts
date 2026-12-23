// The shapes of the information the screens work with.

export type Vehicle = {
  id: string;
  plate: string;
  state: string;
  nickname: string;
  /** When we last compared this plate with NYC's records; null means not yet. */
  lastCheckedAt: string | null;
};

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
