// Run with: node --test supabase/functions/daily-reminders/email.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';

import { byPerson, writeEmail, writePush } from './email.ts';

const ticket = (changes = {}) => ({
  violation_id: 'v1', user_id: 'ana', email: 'ana@example.com', plate: 'ANA1', state: 'NY',
  ticket_number: '1234567890', description: 'Red light camera', issued_on: '2999-12-16',
  place: 'Queens', amount_due: 50, due_on: '3000-01-15', is_new: true, is_due_soon: false,
  ...changes,
});

test('people are never mixed', () => {
  const groups = byPerson([ticket(), ticket({ user_id: 'ben' }), ticket({ violation_id: 'v2' })]);
  assert.deepEqual(groups.map((g) => g.map((t) => t.user_id)), [['ana', 'ana'], ['ben']]);
});
test('one new ticket', () => {
  const { subject, text } = writeEmail([ticket()]);
  assert.equal(subject, 'New ticket on ANA1: $50');
  assert.match(text, /NEW TICKET\n\nANA1 \(NY\): Red light camera, \$50\nIssued Dec 16, 2999, Queens\. Ticket 1234567890\.\nDue by Jan 15, 3000/);
  assert.doesNotMatch(text, /DUE SOON/);
});
test('a ticket due soon', () => {
  const { subject, text } = writeEmail([ticket({ is_new: false, is_due_soon: true, amount_due: 57.5 })]);
  assert.equal(subject, 'Ticket on ANA1 is due by Jan 15, 3000');
  assert.match(text, /DUE SOON\n\nANA1 \(NY\): Red light camera, \$57\.50/);
});
test('notifications are short', () => {
  assert.deepEqual(writePush([ticket()]), {
    title: 'New ticket on ANA1: $50', body: 'Red light camera. Due by Jan 15, 3000.',
  });
  assert.deepEqual(writePush([ticket({ is_new: false, is_due_soon: true })]), {
    title: 'Ticket on ANA1 is due by Jan 15, 3000', body: 'Red light camera, $50.',
  });
  assert.deepEqual(writePush([ticket(), ticket({ is_new: false })]), {
    title: 'New ticket on ANA1: $50', body: 'Open AutoRadar to see them.',
  });
});
test('new and due soon is listed once', () => {
  const { text } = writeEmail([ticket({ is_due_soon: true })]);
  assert.equal(text.split('1234567890').length, 2);
});
test('a late find says the date has passed', () => {
  assert.match(writeEmail([ticket({ due_on: '2020-01-15' })]).text, /Was due Jan 15, 2020/);
});
test('both kinds, and long lists are cut', () => {
  const many = Array.from({ length: 25 }, (_, i) => ticket({ violation_id: `n${i}` }));
  const { subject, text } = writeEmail([...many, ticket({ is_new: false, is_due_soon: true })]);
  assert.equal(subject, '25 new tickets on your vehicles');
  assert.match(text, /And 5 more in the app\./);
  assert.match(text, /DUE SOON/);
});
test('text from outside cannot add code to the email', () => {
  const { html } = writeEmail([ticket({ description: '<img src=x onerror="x">' })]);
  assert.doesNotMatch(html, /<img/);
});
