// The shapes of the information the screens work with.

export type Vehicle = {
  id: string;
  plate: string;
  state: string;
  nickname: string;
  /** When we last compared this plate with NYC's records; null means not yet. */
  lastCheckedAt: string | null;
  /** Everything NYC has recorded as paid for this plate, and on how many tickets. */
  paidTotal: number;
  paidCount: number;
};

export type NewVehicle = Pick<Vehicle, 'plate' | 'state' | 'nickname'>;

export type Violation = {
  id: string;
  vehicleId: string;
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
