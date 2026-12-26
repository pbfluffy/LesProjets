import test from 'node:test';
import assert from 'node:assert/strict';
import { num, compute, averageGrowth, parseSheet } from '../calc.js';

test('num: formatted, blank and junk', () => {
  assert.equal(num('฿45,000.50'), 45000.5);
  assert.equal(num('0'), 0);
  for (const v of ['', null, undefined, 'n/a', '-', NaN]) assert.equal(num(v), null);
});

test('compute: every calculated column', () => {
  const [a, b] = compute({ 2021: { base: 1100, incentive: 0, bonusMonths: 0 }, 2020: { base: 1000, incentive: 200, bonusMonths: 2, rate: 40 } }, { birthYear: 1990, rate: 30 });
  assert.equal(a.year, 2020);
  assert.deepEqual([a.monthly, a.aSalary, a.aIn, a.usd, a.age, a.baseGrowth, a.growth], [1200, 14400, 16400, 410, 30, null, null]);
  assert.ok(Math.abs(b.baseGrowth - 10) < 1e-9);
  assert.ok(Math.abs(b.growth - (13200 / 16400 - 1) * 100) < 1e-9);
  assert.equal(b.usd, 440);
});

test('compute: a blank year stays blank and growth skips it', () => {
  const rows = compute({ 2019: { base: 100 }, 2020: { position: 'Break' }, 2021: { base: 150 } });
  assert.equal(rows[1].aIn, null);
  assert.equal(rows[1].growth, null);
  assert.equal(rows[1].usd, null);
  assert.equal(rows[2].baseGrowth, 50);
});

test('averageGrowth is compound over calendar years', () => {
  assert.ok(Math.abs(averageGrowth(compute({ 2020: { base: 100 }, 2022: { base: 121 } })) - 10) < 1e-9);
  assert.equal(averageGrowth(compute({ 2020: { base: 100 } })), null);
});

const HEAD = 'Year\tPosition\tBase\tUSD/Year\tIncentive\tB.Growth %\tMonthly\tBonus(M)\tA.Salary\tA.In\tGrowth %\tAge\tCompany\t';
test('parseSheet: with the sheet\'s header, blank years skipped', () => {
  const p = parseSheet(`${HEAD}\r\n2020\tDev\t10,000\t\t2,000\t\t12,000\t1\t144,000\t154,000\t\t30\tAcme\t"Moved\nteam"\r\n2021\t\t\t\t\t\t\t\t\t\t\t\t\t\r\n`);
  assert.deepEqual(Object.keys(p.years), ['2020']);
  assert.deepEqual([p.years[2020].base, p.years[2020].incentive, p.years[2020].bonusMonths, p.years[2020].company, p.years[2020].note], [10000, 2000, 1, 'Acme', 'Moved\nteam']);
  assert.equal(p.birthYear, 1990);
  assert.deepEqual(p.differs, []);
});

test('parseSheet: no header uses the sheet order, and a different formula is reported', () => {
  const p = parseSheet('2020\tDev\t10000\t\t2000\t\t12000\t1\t144000\t999999\t\t30\tAcme\t');
  assert.equal(p.years[2020].company, 'Acme');
  assert.deepEqual(p.differs, [{ name: 'A.In', years: [2020], theirs: 999999, ours: 154000 }]);
});

test('parseSheet: rows without the Year column are refused', () => {
  assert.ok(parseSheet('Dev\t10000').error);
  assert.ok(parseSheet('').error);
});
