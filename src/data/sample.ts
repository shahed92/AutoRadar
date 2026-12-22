// Made-up records for step 1. Nothing here describes a real vehicle or ticket.
import type { Vehicle, Violation } from '../types';

export const sampleVehicles: Vehicle[] = [
  { id: 'v1', plate: 'SAMPLE1', state: 'NY', nickname: 'Family car' },
  { id: 'v2', plate: 'SAMPLE2', state: 'NJ', nickname: 'Work van' },
];

export const sampleViolations: Violation[] = [
  {
    id: 't1',
    vehicleId: 'v1',
    description: 'Speed camera in a school zone',
    issuedOn: 'Dec 16, 2026',
    place: 'Queens',
    fineAmount: 50,
    amountDue: 50,
    isNew: true,
  },
  {
    id: 't2',
    vehicleId: 'v1',
    description: 'No parking, street cleaning',
    issuedOn: 'Nov 9, 2026',
    place: 'Manhattan',
    fineAmount: 65,
    amountDue: 65,
    isNew: false,
  },
  {
    id: 't3',
    vehicleId: 'v1',
    description: 'Red light camera',
    issuedOn: 'Aug 3, 2026',
    place: 'Brooklyn',
    fineAmount: 50,
    amountDue: 0,
    isNew: false,
  },
];
