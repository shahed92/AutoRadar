// Run with: node --test supabase/functions/check-violations/
import assert from 'node:assert/strict';
import test from 'node:test';

import { addUpPaid, toViolation } from './nyc.ts';

const base = { summons_number: '1', issue_date: '12/16/2026', violation: 'FIRE HYDRANT', county: 'Kings', fine_amount: '115' };

test('an unpaid ticket keeps late fees in what is due', () => {
  const v = toViolation({ ...base, amount_due: '125.5', payment_amount: '0' });
  assert.deepEqual([v.amount_due, v.status, v.issued_on, v.place], [125.5, 'due', '2026-12-16', 'Brooklyn']);
});
test('a partly paid ticket is still due', () => {
  assert.equal(toViolation({ ...base, amount_due: '9.96', payment_amount: '68.14' }).status, 'due');
});
test('a paid ticket is paid', () => {
  assert.equal(toViolation({ ...base, amount_due: '0', payment_amount: '115' }).status, 'paid');
});
test('dismissed and expired tickets are closed, not paid', () => {
  assert.equal(toViolation({ ...base, amount_due: '0', payment_amount: '0' }).status, 'closed');
  assert.deepEqual([toViolation(base).status, toViolation(base).amount_due], ['closed', 0]);
});
test('unknown names and places stay readable', () => {
  const v = toViolation({ ...base, violation: 'BIKE LANE', county: undefined });
  assert.deepEqual([v.description, v.place], ['Bike lane', '']);
});
test('a record without a usable date is skipped', () => {
  assert.equal(toViolation({ ...base, issue_date: undefined }), null);
});
test('payments add up exactly, including part payments', () => {
  const paid = ['0.10', '0.20', '68.14', '0', undefined].map((payment_amount) =>
    toViolation({ ...base, amount_due: '5', payment_amount }),
  );
  assert.deepEqual(addUpPaid(paid), { paid_total: 68.44, paid_count: 3 });
});
