// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';

import { groupByVehicle, readSearch, ticketPicture } from './search.ts';

test('a plate is cleaned up, and 10 digits are a ticket number', () => {
  assert.deepEqual(readSearch(' abc-1234 '), { kind: 'plate', value: 'ABC1234' });
  assert.deepEqual(readSearch('12345678'), { kind: 'plate', value: '12345678' });
  assert.deepEqual(readSearch('1234 5678 90'), { kind: 'ticket', value: '1234567890' });
});
test('anything else is refused', () => {
  for (const bad of ['', 'A', '123456789', 'ABCDEFGHI', '12345678901']) {
    assert.equal(readSearch(bad), null, bad);
  }
});
test('the same plate in two states is two vehicles, newest ticket first', () => {
  const record = (state, summons_number, issue_date) => ({
    plate: 'ABC1234',
    state,
    summons_number,
    issue_date,
    amount_due: '50',
  });
  const found = groupByVehicle([
    record('NJ', '1', '01/01/2026'),
    record('NY', '2', '01/01/2025'),
    record('NY', '3', '02/01/2026'),
  ]);
  assert.deepEqual(
    found.map((v) => [v.state, v.tickets.map((t) => t.ticketNumber)]),
    [
      ['NY', ['3', '2']],
      ['NJ', ['1']],
    ],
  );
  assert.equal(found[0].tickets[0].amountDue, 50);
});

test('the picture link carries only the ticket number, the way NYC writes it', () => {
  const link = new URL(ticketPicture('1234567890'));
  assert.equal(link.origin + link.pathname, 'https://nycserv.nyc.gov/NYCServWeb/ShowImage');
  let code = link.searchParams.get('searchID');
  for (let i = 0; i < 3; i++) code = Buffer.from(code, 'base64').toString();
  assert.equal(code, '1234567890');
});
