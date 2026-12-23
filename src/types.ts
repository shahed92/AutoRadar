// The shapes of the information the screens work with.

export type Vehicle = {
  id: string;
  plate: string;
  state: string;
  nickname: string;
};

export type Violation = {
  id: string;
  vehicleId: string;
  description: string;
  issuedOn: string; // year-month-day, such as 2026-12-16
  place: string;
  amountDue: number;
  isNew: boolean;
};

export type LoginMethod = 'email' | 'phone';
