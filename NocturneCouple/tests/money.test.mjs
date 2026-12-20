import test from 'node:test';
import assert from 'node:assert/strict';
import { formatCents, formatDigits, parseMoney } from '../public/money.js';

test('formata centavos e milhares sem arredondar', () => {
  for (const [cents, expected] of [[0,'R$ 0,00'],[1,'R$ 0,01'],[101,'R$ 1,01'],[4000,'R$ 40,00'],[123456,'R$ 1.234,56'],[100000000000,'R$ 1.000.000.000,00']]) {
    assert.equal(formatCents(cents), expected);
    assert.equal(parseMoney(expected, true), cents);
  }
  assert.equal(formatDigits('R$ 001.234,56'), 'R$ 1.234,56');
});

test('recusa valores inválidos, negativos e acima do limite', () => {
  for (const input of ['', '-1,00', '1,0', '1.00', '1.23,45', 'R$ 1.000.000.000,01']) assert.ok(Number.isNaN(parseMoney(input, true)), input);
  assert.ok(Number.isNaN(parseMoney('R$ 0,00')));
  assert.equal(parseMoney('R$ 0,00', true), 0);
});
