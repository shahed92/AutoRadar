// Made-up records for the preview. Nothing here describes a real vehicle or ticket.
import type { Vehicle, Violation } from '../types';

export const sampleVehicles: Vehicle[] = [
  { id: 'v1', plate: 'SAMPLE1', state: 'NY', nickname: 'Family car', lastCheckedAt: '2026-12-22T14:00:00Z' },
  { id: 'v2', plate: 'SAMPLE2', state: 'NJ', nickname: 'Work van', lastCheckedAt: '2026-12-22T14:00:00Z' },
];

export const sampleViolations: Violation[] = [
  {
    id: 't1',
    vehicleId: 'v1',
    ticketNumber: '0000000001',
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
    ticketNumber: '0000000002',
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
    ticketNumber: '0000000003',
    description: 'Red light camera',
    issuedOn: '2026-08-03',
    place: 'Brooklyn',
    amountDue: 0,
    paidAmount: 50,
    status: 'paid',
    isNew: false,
  },
  {
    id: 't4',
    vehicleId: 'v1',
    ticketNumber: '0000000004',
    description: 'Expired meter',
    issuedOn: '2024-05-14',
    place: 'Queens',
    amountDue: 0,
    paidAmount: 35,
    status: 'paid',
    isNew: false,
  },
];
