import assert from 'node:assert/strict';
import test from 'node:test';

import { difference, formatOf } from './files.ts';
import { matchVehicles, targetKey } from './match.ts';
import { readDocument, vinIsValid } from './read.ts';

// Every document here is made up.
const read = (text, saved = [], confidence = 95) =>
  readDocument(
    text.trim().split('\n').map((l) => l.trim().split(/\s+/).map((t) => ({ text: t, confidence }))),
    saved,
  );
const value = (reading, field) => reading.fields[field]?.value;

const registration = `
  NEW YORK STATE REGISTRATION DOCUMENT
  Plate: ABC 1234
  2021 TOYOTA CAMRY 4DSD
  VIN 1HGCM82633A004352
  Issued 06/02/2025 Expires 06/15/2027`;
const insurance = `
  NEW YORK STATE INSURANCE IDENTIFICATION CARD
  GEICO GENERAL INSURANCE COMPANY
  Policy Number: 4412-99-8877
  Effective Date Expiration Date
  02/20/2027 08/20/2027
  2021 TOYOTA CAMRY 1HGCM82633A004352`;
const inspection = `
  VEHICLE INSPECTION
  Certificate No. 88123456
  EXPIRES
  SEP
  2027`;

test('registration', () => {
  const r = read(registration);
  assert.equal(r.kind, 'registration');
  assert.equal(r.kindSure, true);
  assert.deepEqual(r.fields.expires, { value: '2027-06-15', sure: true });
  assert.equal(value(r, 'plate'), 'ABC1234');
  assert.equal(value(r, 'state'), 'NY');
  assert.equal(value(r, 'make'), 'Toyota');
  assert.equal(value(r, 'model'), 'Camry');
  assert.equal(value(r, 'year'), '2021');
  assert.deepEqual(r.fields.vinLast4, { value: '4352', sure: true });
});
test('insurance, with headings above the dates', () => {
  const r = read(insurance);
  assert.equal(r.kind, 'insurance');
  assert.equal(value(r, 'company'), 'GEICO');
  assert.equal(value(r, 'effective'), '2027-02-20');
  assert.equal(value(r, 'expires'), '2027-08-20');
  assert.equal(value(r, 'reference'), '8877');
});
test('inspection month and year on their own rows need a check', () => {
  const r = read(inspection);
  assert.equal(r.kind, 'inspection');
  assert.deepEqual(r.fields.expires, { value: '2027-09', sure: false });
  assert.equal(value(r, 'reference'), '3456');
});
test('ways to write a date', () => {
  const cases = {
    'EXPIRES 6/5/27': '2027-06-05', 'EXP: 06-05-2027': '2027-06-05', 'Valid thru June 5, 2027': '2027-06-05',
    'Expiration date 2027-06-05': '2027-06-05', 'EXPIRES 05 JUN 2027': '2027-06-05', 'EXPIRES 09/2027': '2027-09',
    'Expires Sept 2027': '2027-09', 'Policy period 01/01/2027 to 07/01/2027': '2027-07-01',
    'EFFECTIVE 01/01/2027 EXPIRES 07/01/2027': '2027-07-01',
  };
  for (const [text, date] of Object.entries(cases)) assert.equal(value(read(text), 'expires'), date, text);
});
test('an expiration date is never guessed', () => {
  for (const text of [
    'INSURANCE POLICY\n03/04/2027', // No label
    'INSPECTION\nInspected 03/04/2026', // Another label
    'REGISTRATION\nDOB 03/04/1980',
    'REGISTRATION\nEXPIRES 02/30/2027', // No such day
    'REGISTRATION\nEXPIRES 13/13/2027',
    'INSURANCE\nEXPIRES 03/04/2027\nEXPIRES 09/04/2027', // Two answers
    'REGISTRATION\nEXPIRES',
    'REGISTRATION\nEXPIRES 03/04/2099',
  ]) assert.equal(value(read(text), 'expires'), undefined, text);
  assert.deepEqual(read('INSURANCE POLICY\n03/04/2027').dates, ['2027-03-04']);
});
test('unclear letters are flagged', () => {
  assert.equal(read('REGISTRATION\nEXPIRES 06/15/2027', [], 50).fields.expires.sure, false);
  assert.deepEqual(read('REGISTRATION\nEXPIRES O6/15/2027').fields.expires, { value: '2027-06-15', sure: false });
  assert.equal(value(read('REGISTRATI0N\nEXPIRAT1ON 06/15/2027'), 'expires'), '2027-06-15');
  assert.equal(
    read('INSURANCE\nEffective 09/01/2027 Expires 03/01/2027').fields.expires.sure, false,
  );
});
test('unknown documents and empty photos', () => {
  assert.equal(read('Happy birthday to you').kind, null);
  assert.deepEqual(readDocument([]), { kind: null, kindSure: false, fields: {}, dates: [] });
});
test('full VINs and policy numbers do not come out', () => {
  const out = JSON.stringify([read(registration), read(insurance)]);
  assert.doesNotMatch(out, /1HGCM8|4412|998877/);
});
test('VIN check', () => {
  assert.equal(vinIsValid('1HGCM82633A004352'), true);
  assert.equal(vinIsValid('1HGCM82633A004353'), false);
  assert.equal(vinIsValid('11111111111111111'), true);
});

const car = (id, plate, changes) => ({
  id, plate, state: 'NY', nickname: '', lastCheckedAt: null, make: '', model: '', year: null, vinLast4: '', ...changes,
});
const keys = (list) => list.map((s) => targetKey(s.target));

test('three photos of one new vehicle stay together', () => {
  const s = matchVehicles([registration, insurance, inspection].map((t) => read(t)), []);
  assert.deepEqual(keys(s), Array(3).fill('new NY ABC1234'));
});
test('a saved vehicle is recognized by plate, VIN, or make and year', () => {
  assert.deepEqual(keys(matchVehicles([read(registration, ['ABC1234'])], [car('a', 'ABC1234')])), ['a']);
  assert.deepEqual(keys(matchVehicles([read(insurance)], [car('a', 'X1', { vinLast4: '4352' }), car('b', 'X2')])), ['a']);
  const noVin = read('INSURANCE POLICY\n2021 TOYOTA CAMRY');
  const twin = { make: 'Toyota', year: 2021 };
  assert.deepEqual(keys(matchVehicles([noVin], [car('a', 'X1', twin), car('b', 'X2')])), ['a']);
  assert.deepEqual(keys(matchVehicles([noVin], [car('a', 'X1', twin), car('b', 'X2', twin)])), ['']);
});
test('photos of different vehicles are kept apart', () => {
  const other = read('NEW JERSEY REGISTRATION\nPlate: XYZ9876\nExpires 01/31/2028');
  const s = matchVehicles([read(registration), other, read(inspection)], [car('a', 'ABC1234')]);
  assert.deepEqual(keys(s), ['a', 'new NJ XYZ9876', '']);
});
test('the same plate in another state is another vehicle', () => {
  const s = matchVehicles([read(registration)], [car('a', 'ABC1234', { state: 'NJ' })]);
  assert.deepEqual(keys(s), ['new NY ABC1234']);
});

const bytes = (...parts) => new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...Buffer.from(p)] : p)));
test('only real pictures are accepted', () => {
  assert.equal(formatOf(bytes([0xff, 0xd8, 0xff, 0xe0])), 'jpeg');
  assert.equal(formatOf(bytes([0x89], 'PNG\r\n')), 'png');
  assert.equal(formatOf(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 ')), 'webp');
  assert.equal(formatOf(bytes([0, 0, 0, 24], 'ftypheic')), 'heic');
  for (const no of ['%PDF-1.7', 'GIF89a', '<svg xmlns', '', 'RIFF0000WAVE']) assert.equal(formatOf(bytes(no)), null, no);
  assert.equal(formatOf(bytes([0, 0, 0, 24], 'ftypmp42')), null);
});
test('pictures are compared step by step', () => {
  assert.equal(difference('ff00', 'ff00'), 0);
  assert.equal(difference('ff00', '0f01'), 5);
});
