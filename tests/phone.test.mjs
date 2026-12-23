import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTunisianPhone } from '../app/lib/phone.ts';

test('normalizes Tunisian numbers', () => {
  assert.equal(normalizeTunisianPhone('+216 20 123 456'), '20123456');
  assert.equal(normalizeTunisianPhone('0021620123456'), '20123456');
  assert.equal(normalizeTunisianPhone('12345'), null);
});
