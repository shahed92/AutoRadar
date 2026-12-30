import assert from 'node:assert/strict';
import test from 'node:test';

import { byPerson } from './email.ts';
import { writeVehicleEmail, writeVehiclePush } from './vehicle-email.ts';

const item = (changes = {}) => ({
  reminder_id: 'r1', user_id: 'ana', email: 'ana@example.com', plate: 'ANA1', state: 'NY', nickname: '',
  kind: 'insurance', expires_on: '2027-08-20', month_only: false, step: 30, days_left: 30,
  need_email: true, need_push: false, ...changes,
});

test('one date', () => {
  const { subject, text } = writeVehicleEmail([item()]);
  assert.equal(subject, 'Insurance for ANA1 expires in 30 days');
  assert.match(text, /ANA1 \(NY\): insurance expires in 30 days\nAug 20, 2027/);
});
test('the wording follows the days left', () => {
  const subject = (days_left) => writeVehicleEmail([item({ days_left })]).subject;
  assert.match(subject(1), /expires tomorrow$/);
  assert.match(subject(0), /expires today$/);
  assert.match(subject(-1), /expired yesterday$/);
});
test('a month says how it is counted', () => {
  const { text } = writeVehicleEmail([item({ kind: 'inspection', month_only: true, expires_on: '2027-09-30' })]);
  assert.match(text, /Sep 30, 2027, the last day of the month/);
});
test('several dates go in one email, and people are never mixed', () => {
  const groups = byPerson([item(), item({ user_id: 'ben' }), item({ kind: 'registration' })]);
  assert.deepEqual(groups.map((g) => g.length), [2, 1]);
  assert.equal(writeVehicleEmail(groups[0]).subject, '2 vehicle dates need your attention');
  assert.equal(writeVehiclePush(groups[0]).body, 'Open AutoRadar to see them.');
});
test('a nickname cannot add code to the email', () => {
  assert.doesNotMatch(writeVehicleEmail([item({ nickname: '<img src=x>' })]).html, /<img/);
});
