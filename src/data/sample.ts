// Made-up records for the preview. Nothing here describes a real vehicle or ticket.
import { STEPS } from '../reminders';
import type { Vehicle, VehicleReminder, Violation } from '../types';

export const sampleVehicles: Vehicle[] = [
  {
    id: 'v1',
    plate: 'SAMPLE1',
    state: 'NY',
    nickname: 'Family car',
    lastCheckedAt: '2026-12-22T14:00:00Z',
    make: 'Toyota',
    model: 'Camry',
    year: 2021,
    vinLast4: '',
  },
  {
    id: 'v2',
    plate: 'SAMPLE2',
    state: 'NJ',
    nickname: 'Work van',
    lastCheckedAt: '2026-12-22T14:00:00Z',
    make: '',
    model: '',
    year: null,
    vinLast4: '',
  },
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

/** Counted from today, so the preview always shows a date that is close and one that is not. */
const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const plain = {
  monthOnly: false,
  company: '',
  effectiveOn: null,
  referenceLast4: '',
  remindersOn: true,
  remindDays: STEPS,
  seenStep: null,
};

export const sampleReminders: VehicleReminder[] = [
  { ...plain, id: 'r1', vehicleId: 'v1', kind: 'registration', expiresOn: inDays(310) },
  { ...plain, id: 'r2', vehicleId: 'v1', kind: 'insurance', expiresOn: inDays(22), company: 'GEICO' },
  { ...plain, id: 'r3', vehicleId: 'v2', kind: 'registration', expiresOn: inDays(5) },
  { ...plain, id: 'r4', vehicleId: 'v2', kind: 'inspection', expiresOn: inDays(-12) },
];
