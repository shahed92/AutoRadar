// Made-up records for the preview. Nothing here describes a real vehicle or ticket.
import type { Vehicle, Violation } from '../types';

export const sampleVehicles: Vehicle[] = [
  { id: 'v1', plate: 'SAMPLE1', state: 'NY', nickname: 'Family car', lastCheckedAt: '2026-12-22T14:00:00Z', paidTotal: 50, paidCount: 1 },
  { id: 'v2', plate: 'SAMPLE2', state: 'NJ', nickname: 'Work van', lastCheckedAt: '2026-12-22T14:00:00Z', paidTotal: 0, paidCount: 0 },
];

export const sampleViolations: Violation[] = [
  {
    id: 't1',
    vehicleId: 'v1',
    description: 'Speed camera in a school zone',
    issuedOn: '2026-12-16',
    place: 'Queens',
    amountDue: 50,
    paidAmount: 0,
    status: 'due',
    isNew: true,
  },
  {
    id: 't2',
    vehicleId: 'v1',
    description: 'No parking, street cleaning',
    issuedOn: '2026-11-09',
    place: 'Manhattan',
    amountDue: 65,
    paidAmount: 0,
    status: 'due',
    isNew: false,
  },
  {
    id: 't3',
    vehicleId: 'v1',
    description: 'Red light camera',
    issuedOn: '2026-08-03',
    place: 'Brooklyn',
    amountDue: 0,
    paidAmount: 50,
    status: 'paid',
    isNew: false,
  },
];
