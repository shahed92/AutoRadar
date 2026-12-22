// The shapes of the information the app works with.
// Violation mirrors the fields NYC Open Data returns for a plate search,
// so real records can replace the sample ones later.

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
  issuedOn: string;
  place: string;
  fineAmount: number;
  amountDue: number;
  isNew: boolean;
};
