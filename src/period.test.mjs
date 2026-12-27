// Run with: node --test src/period.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { addUp, dueDate, readDate, typeDate, within, yearPeriod, yearsOf } from './period.ts';

const tickets = ['2026-02-01', '2024-12-31', '2024-01-04', '2024-01-03', '2023-12-31'].map(
  (issuedOn) => ({ issuedOn }),
);
const dates = (list) => list.map((t) => t.issuedOn);

test('a year includes its first and last day only', () => {
  assert.deepEqual(dates(within(tickets, yearPeriod('2024'))), ['2024-12-31', '2024-01-04', '2024-01-03']);
});
test('From and To include both days', () => {
  assert.deepEqual(dates(within(tickets, { label: '', from: '2024-01-04', to: '2024-12-31' })), ['2024-12-31', '2024-01-04']);
});
test('no period means everything', () => assert.equal(within(tickets, null).length, 5));
test('only years with tickets are offered', () => {
  assert.deepEqual(yearsOf(tickets), ['2026', '2024', '2023']);
});
test('dates are read as month/day/year', () => {
  assert.equal(readDate('01/04/2024'), '2024-01-04');
  assert.equal(readDate('1/4/2024'), '2024-01-04');
});
test('dates that do not exist are refused', () => {
  for (const bad of ['02/30/2024', '13/01/2024', '02/29/2023', '01/04/24', '', 'today']) {
    assert.equal(readDate(bad), null, bad);
  }
  assert.equal(readDate('02/29/2024'), '2024-02-29');
});
test('slashes are added while typing, and can be deleted', () => {
  assert.equal(typeDate('01042024'), '01/04/2024');
  assert.equal(typeDate('010'), '01/0');
  assert.equal(typeDate('01/'), '01/');
  assert.equal(typeDate('1/4/2024'), '1/4/2024');
});
test('a ticket is due 30 days after it was issued', () => {
  assert.equal(dueDate('2026-12-01'), '2026-12-31');
  assert.equal(dueDate('2026-12-16'), '2027-01-15');
  assert.equal(dueDate('2024-01-31'), '2024-03-01');
  assert.equal(dueDate('2025-01-31'), '2025-03-02');
  assert.equal(dueDate('2026-10-20'), '2026-11-19');
});
test('money adds up to the cent', () => assert.equal(addUp([0.1, 0.2, 68.14]), 68.44));
