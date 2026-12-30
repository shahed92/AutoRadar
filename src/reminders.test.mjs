import assert from 'node:assert/strict';
import test from 'node:test';

import { currentStep, endOfMonth, needsNotice, statusOf, timeLeft } from './reminders.ts';

const today = '2027-03-01';
const reminder = (changes) => ({
  expiresOn: '2027-03-21', remindersOn: true, remindDays: [60, 30, 15, 7, 1, 0], seenStep: null, ...changes,
});

test('each status starts on the right day', () => {
  const cases = [
    [undefined, 'missing'], ['2027-02-28', 'expired'], ['2027-03-01', 'urgent'],
    ['2027-03-08', 'urgent'], ['2027-03-09', 'soon'], ['2027-03-31', 'soon'], ['2027-04-01', 'active'],
  ];
  for (const [date, status] of cases) assert.equal(statusOf(date, today), status, date);
});
test('days left are counted across a clock change', () => {
  assert.equal(timeLeft('2027-03-16', '2027-03-12'), 'expires in 4 days');
  assert.equal(timeLeft('2027-02-28', today), 'expired yesterday');
});
test('the notice comes back at the next step only', () => {
  assert.equal(currentStep(reminder(), today), 30);
  assert.equal(needsNotice(reminder(), today), true);
  assert.equal(needsNotice(reminder({ seenStep: 30 }), today), false);
  assert.equal(needsNotice(reminder({ seenStep: 30 }), '2027-03-06'), true);
  assert.equal(needsNotice(reminder({ remindersOn: false }), today), false);
  assert.equal(needsNotice(reminder({ remindDays: [7] }), today), false);
  assert.equal(needsNotice(reminder({ expiresOn: '2027-06-01' }), today), false);
});
test('a month counts to its last day', () => {
  assert.equal(endOfMonth('2027-09'), '2027-09-30');
  assert.equal(endOfMonth('2028-02'), '2028-02-29');
});
