import test from 'node:test';
import assert from 'node:assert/strict';
import { num, compute, computeBonuses, bonusMonthsByYear, convert, averageGrowth, parseSheet, linkedIn, thaiTax } from '../calc.js';

test('num: formatted, blank and junk', () => {
  assert.equal(num('฿45,000.50'), 45000.5);
  assert.equal(num('0'), 0);
  for (const v of ['', null, undefined, 'n/a', '-', NaN]) assert.equal(num(v), null);
});

test('compute: every calculated column', () => {
  const [a, b] = compute({ 2021: { base: 1100, incentive: 0, bonusMonths: 0 }, 2020: { base: 1000, incentive: 200, bonusMonths: 2, rate: 40 } }, { birthYear: 1990, rate: 30 });
  assert.equal(a.year, 2020);
  assert.deepEqual([a.monthly, a.aSalary, a.aIn, a.fx, a.age, a.baseGrowth, a.growth], [1200, 14400, 16400, 40, 30, null, null]);
  assert.ok(Math.abs(b.baseGrowth - 10) < 1e-9);
  assert.ok(Math.abs(b.growth - (13200 / 16400 - 1) * 100) < 1e-9);
  assert.equal(b.fx, 30);
  const [ua, ub] = convert([a, b]);
  assert.deepEqual([ua.aIn, ub.aIn, ub.growth], [410, 440, b.growth]);
  assert.deepEqual(convert([a, b], 20).map((r) => r.aIn), [820, 660]);
  assert.equal(convert([a], null)[0].aIn, null);
});

test('compute: a blank year stays blank and growth skips it', () => {
  const rows = compute({ 2019: { base: 100 }, 2020: { position: 'Break' }, 2021: { base: 150 } });
  assert.equal(rows[1].aIn, null);
  assert.equal(rows[1].growth, null);
  assert.equal(convert(rows)[0].aIn, null);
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

const B = { a: { year: 2022, half: 'H2', salary: 1000, bonus: 1500, n: 1 }, b: { year: 2022, half: 'H1', salary: 1000, bonus: 500, n: 2 }, c: { year: 2022, half: 'M2', salary: 1000, bonus: null, n: 3 }, d: { year: 2020, half: 'H2', salary: 800, bonus: 0, n: 4 } };
test('bonuses: order, ratio and hourly pay', () => {
  const rows = computeBonuses(B, 160);
  assert.deepEqual(rows.map((r) => r.year + r.half), ['2020H2', '2022M2', '2022H1', '2022H2']);
  assert.deepEqual(rows.map((r) => r.ratio), [0, null, 0.5, 1.5]);
  assert.equal(rows[0].wage, 5);
  assert.equal(computeBonuses(B)[0].wage, null);
});

test('bonuses feed Bonus(M); other years keep the typed figure', () => {
  assert.deepEqual(bonusMonthsByYear(B), { 2020: 0, 2022: 2 });
  const rows = compute({ 2021: { base: 100, bonusMonths: 3 }, 2022: { base: 100, bonusMonths: 9 } }, { bonuses: B });
  assert.deepEqual(rows.map((r) => [r.year, r.bonusMonths, r.h1, r.h2]), [[2020, 0, null, 0], [2021, 3, null, null], [2022, 2, 500, 1500]]);
  assert.deepEqual(rows.map((r) => r.aIn), [null, 1500, 1400]);
  assert.equal(compute({ 2021: { base: 160 } }, { hours: 160 })[0].wage, 1);
});

test('parseSheet: half-year table, repeated halves kept, hours found, blanks skipped', () => {
  const p = parseSheet('Year\tHalf\tB.Salary\tBonus\tRatio\tWage/H\n2020\tH1\t17,600\t26,400\t1.5\t100\n2020\tH2\t17,600\t17,600\t100%\t100\n2020\tH2\t17,600\t8,800\t0.5\t100\n2021\tH1\t\t\t\t');
  assert.equal(p.bonuses.length, 3);
  assert.equal(p.hours, 176);
  assert.deepEqual(p.differs, []);
});

test('parseSheet: half-year table without its header, different ratio reported', () => {
  const p = parseSheet('2022\tM2\t1000\t500\t2\t');
  assert.equal(p.bonuses[0].half, 'M2');
  assert.deepEqual(p.differs, [{ name: 'Ratio', years: [2022], theirs: 2, ours: 0.5 }]);
});

test('parseSheet: a yearly paste is fine when other years only have bonuses', () => {
  const p = parseSheet('2021\tDev\t100\t\t\t\t100\t1\t1200\t1300\t\t\t\t', { bonuses: B });
  assert.deepEqual(p.differs, []);
});

test('linkedIn: only real LinkedIn addresses become links', () => {
  assert.equal(linkedIn(' linkedin.com/company/acme '), 'https://linkedin.com/company/acme');
  assert.equal(linkedIn('http://th.linkedin.com/company/acme/?trk=abc#x'), 'https://th.linkedin.com/company/acme/');
  for (const bad of ['', null, 'acme', 'https://linkedin.com/', 'https://evil.com/linkedin.com', 'https://linkedin.com.evil.com/company/a', 'https://notlinkedin.com/company/a',
    'https://linkedin.com@evil.com/a', 'https://me:pw@linkedin.com/company/a', 'javascript:alert(1)', 'javascript://linkedin.com/%0aalert(1)']) assert.equal(linkedIn(bad), null, String(bad));
});

test('thaiTax: standard deductions, each band and the edges', () => {
  const t = thaiTax(1160000); // net 1,000,000: every band up to 20 % is full
  assert.deepEqual([t.expenses, t.allowance, t.net, t.tax], [100000, 60000, 1000000, 115000]);
  assert.deepEqual(t.bands.slice(0, 6).map((b) => b.tax), [0, 7500, 20000, 37500, 50000, 0]);
  assert.equal(thaiTax(2160000).tax, 365000);
  assert.equal(thaiTax(5160000).tax, 1265000);
  assert.equal(thaiTax(5260000).tax, 1300000);
  assert.equal(thaiTax(310000).tax, 0); // net exactly 150,000
  assert.deepEqual([thaiTax(80000).expenses, thaiTax(80000).net, thaiTax(80000).tax], [40000, 0, 0]);
  assert.equal(thaiTax(0).percent, 0);
  assert.deepEqual([thaiTax(1501100).tax, thaiTax(1501100, 100000).tax], [200275, 175275]); // 25 % of the 100,000 saved
  assert.deepEqual([thaiTax(200000, 999999).other, thaiTax(200000, 999999).net], [40000, 0]); // never below zero
  assert.equal(thaiTax(1160000).percent.toFixed(2), '9.91');
});
