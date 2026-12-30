import assert from 'node:assert/strict';
import test from 'node:test';

import { draftFromPhoto, emptyDraft, expiresOn, newDetails, toReminder, whatIsMissing } from './drafts.ts';

const photo = { preview: 'blob:x', blurry: false };
const reading = (fields, changes = {}) => ({
  kind: 'insurance', kindSure: true, fields, dates: [], unreadable: false, ...changes,
});
const suggestion = { target: { id: 'a' }, why: 'The plate matches.' };
const sure = (value) => ({ value, sure: true });

test('nothing can be saved until the vehicle is confirmed', () => {
  const draft = draftFromPhoto('1', photo, reading({ expires: sure('2027-08-20') }), suggestion, null);
  assert.equal(draft.confirmed, false);
  assert.equal(whatIsMissing(draft, [draft]), 'Confirm the vehicle first.');
  assert.equal(whatIsMissing({ ...draft, confirmed: true }, []), '');
});
test('an unclear date must be checked, and a missing one stays empty', () => {
  const unclear = draftFromPhoto('1', photo, reading({ expires: { value: '2027-08-20', sure: false } }), suggestion, null);
  assert.match(whatIsMissing({ ...unclear, confirmed: true }, []), /check the expiration/);
  const missing = draftFromPhoto('1', photo, reading({}, { dates: ['2027-08-20'] }), suggestion, null);
  assert.equal(expiresOn(missing), null);
  assert.deepEqual(missing.seen, ['2027-08-20']);
});
test('two photos for one reminder are stopped', () => {
  const one = emptyDraft('1', { kind: 'insurance', date: '08/20/2027', target: { id: 'a' }, confirmed: true });
  const two = { ...one, id: '2' };
  assert.match(whatIsMissing(one, [one, two]), /Two photos/);
  assert.equal(whatIsMissing(one, [one, { ...two, kind: 'registration' }]), '');
});
test('a month is saved as its last day', () => {
  const draft = emptyDraft('1', { kind: 'inspection', monthOnly: true, month: 9, year: '2027', company: 'left over' });
  const saved = toReminder(draft, 'a');
  assert.equal(saved.expiresOn, '2027-09-30');
  assert.equal(saved.monthOnly, true);
  assert.equal(saved.company, '');
});
test('impossible dates are not accepted', () => {
  for (const date of ['02/30/2027', '6/2027', '01/01/1999', 'soon']) {
    assert.equal(expiresOn(emptyDraft('1', { date })), null, date);
  }
});
test('a photo does not replace what is already known about a vehicle', () => {
  const draft = emptyDraft('1', { make: 'Honda', modelYear: '2020' });
  assert.deepEqual(newDetails(draft, { make: 'Toyota', year: null }), { year: 2020 });
});
