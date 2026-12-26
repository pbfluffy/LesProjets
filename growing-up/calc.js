// Pure salary maths and spreadsheet-paste parsing. No DOM, no Firebase: tested by growing-up/test/ (npm test).
//
// What the owner types per year: position, company, base (per month), incentive (per month), bonus (in months of
// base), and optionally that year's exchange rate. Everything else in the table is worked out here:
//   Monthly  = base + incentive
//   A.Salary = Monthly x 12
//   A.In     = A.Salary + bonus months x base
//   Wage/H   = base / working hours per month (from Settings)
//   B.Growth % and Growth % = change of base / A.In against the previous year that has a figure
//   Age      = year - birth year
// Bonuses are stored one by one, usually two a year (H1, H2), and shown in the year's row:
//   Ratio    = bonus / B.Salary (so: how many months of salary)
//   Bonus H1 / Bonus H2 = the amounts paid in months 1-6 / 7-12
// A year with bonuses there gets Bonus(M) = the sum of their ratios; the typed Bonus(M) is only used without them.

/** "฿45,000.50" -> 45000.5. Blank or not a number -> null (never 0: a blank year must not count as zero pay). */
export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v ?? '').replace(/[,\s฿$%]/g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s);
}

/**
 * years = { "2020": {position, company, base, incentive, bonusMonths, rate, note} } -> rows, oldest first.
 * A year that only has bonuses gets a row too, so they can't disappear from the page.
 * fx = how much of the home currency one US dollar was: the year's own rate, else the general one.
 */
export function compute(years, { birthYear = null, rate = null, bonuses = null, hours = null } = {}) {
  const fromBonuses = bonusMonthsByYear(bonuses);
  const halves = {};
  for (const b of computeBonuses(bonuses)) {
    const h = (halves[b.year] ||= { h1: null, h2: null }), k = monthOf(b.half) <= 6 ? 'h1' : 'h2';
    if (b.bonus !== null) h[k] = (h[k] ?? 0) + b.bonus;
  }
  let lastBase = null, lastIn = null;
  return [...new Set([...Object.keys(years || {}), ...Object.keys(halves)])].map(Number).filter(Number.isInteger).sort((a, b) => a - b).map((year) => {
    const r = years?.[year] || {};
    const base = num(r.base), incentive = num(r.incentive), bonusMonths = fromBonuses[year] ?? num(r.bonusMonths);
    const monthly = base === null ? null : base + (incentive ?? 0);
    const aSalary = monthly === null ? null : monthly * 12;
    const aIn = aSalary === null ? null : aSalary + (bonusMonths ?? 0) * base;
    const growth = (now, before) => (now === null || !before ? null : (now / before - 1) * 100);
    const row = {
      year, position: r.position || '', company: r.company || '', note: r.note || '',
      base, incentive, bonusMonths, monthly, aSalary, aIn, fx: num(r.rate) || num(rate) || null,
      wage: base === null || !num(hours) ? null : base / num(hours),
      h1: halves[year]?.h1 ?? null, h2: halves[year]?.h2 ?? null,
      baseGrowth: growth(base, lastBase), growth: growth(aIn, lastIn),
      age: birthYear ? year - birthYear : null,
    };
    if (base !== null) { lastBase = base; lastIn = aIn; }
    return row;
  });
}

// Order inside a year: H1 and H2 end in months 6 and 12, M2 is month 2. Anything else goes last.
const monthOf = (half) => { const m = /^([HMQ])(\d+)$/i.exec(half || ''); return m ? m[2] * { H: 6, M: 1, Q: 3 }[m[1].toUpperCase()] : 99; };

/** bonuses = { id: {year, half, salary, bonus, n} } -> rows, oldest first. The same half can appear twice. */
export function computeBonuses(bonuses, hours = null) {
  return Object.entries(bonuses || {}).map(([id, b]) => {
    const salary = num(b.salary), bonus = num(b.bonus), h = num(hours);
    return {
      id, year: Number(b.year), half: b.half || '', n: b.n || 0, salary, bonus,
      ratio: bonus === null || !salary ? null : bonus / salary,
      wage: salary === null || !h ? null : salary / h,
    };
  }).sort((a, b) => a.year - b.year || monthOf(a.half) - monthOf(b.half) || a.n - b.n);
}

/** { 2020: 3.5 }: months of bonus per year. Years without a worked-out ratio are left out. */
export function bonusMonthsByYear(bonuses) {
  const out = {};
  for (const b of computeBonuses(bonuses)) if (b.ratio !== null) out[b.year] = (out[b.year] || 0) + b.ratio;
  return out;
}

const MONEY = ['base', 'incentive', 'monthly', 'aSalary', 'aIn', 'wage', 'h1', 'h2'];
/**
 * The same rows in another currency: divided by `fx` (home currency per unit) for every year, or by each row's own
 * US dollar rate when fx is left out. Growth is left alone: it shows pay rises, not exchange rate moves.
 */
export function convert(rows, fx) {
  return rows.map((r) => ({ ...r, ...Object.fromEntries(MONEY.map((k) => [k, r[k] === null || !(fx === undefined ? r.fx : fx) ? null : r[k] / (fx === undefined ? r.fx : fx)])) }));
}

/** Average yearly growth between the first and last year with income (compound), or null. */
export function averageGrowth(rows) {
  const paid = rows.filter((r) => r.aIn > 0);
  if (paid.length < 2) return null;
  const a = paid[0], b = paid[paid.length - 1];
  return ((b.aIn / a.aIn) ** (1 / (b.year - a.year)) - 1) * 100;
}

/** Tab-separated text as Excel copies it: a cell holding a tab, quote or line break is wrapped in quotes. */
function cells(text) {
  const out = [[]];
  let cur = '', quoted = false;
  const s = String(text).replace(/\r\n?/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"' && cur === '') quoted = true;
    else if (ch === '\t') { out[out.length - 1].push(cur.trim()); cur = ''; }
    else if (ch === '\n') { out[out.length - 1].push(cur.trim()); cur = ''; out.push([]); }
    else cur += ch;
  }
  out[out.length - 1].push(cur.trim());
  return out;
}

// The owner's sheet, left to right. Used as is when the header row wasn't copied.
const ORDER = ['year', 'position', 'base', 'usd', 'incentive', 'baseGrowth', 'monthly', 'bonusMonths', 'aSalary', 'aIn', 'growth', 'age', 'company', 'note'];
const HEADERS = {
  year: 'year', position: 'position', base: 'base', usdyear: 'usd', incentive: 'incentive', bgrowth: 'baseGrowth', basegrowth: 'baseGrowth',
  monthly: 'monthly', bonusm: 'bonusMonths', bonus: 'bonusMonths', asalary: 'aSalary', averagesalary: 'aSalary', ain: 'aIn', averagein: 'aIn', growth: 'growth',
  age: 'age', company: 'company', note: 'note', notes: 'note',
};
const BONUS_ORDER = ['year', 'half', 'salary', 'bonus', 'ratio', 'wage'];
const BONUS_HEADERS = { year: 'year', half: 'half', bsalary: 'salary', basesalary: 'salary', salary: 'salary', bonus: 'bonus', ratio: 'ratio', wageh: 'wage' };
const isYear = (s) => /^(19|20)\d\d$/.test(s || '');

/** The half-year bonus table, or null when the pasted table isn't that one. */
function parseBonuses(table, hours) {
  const headAt = table.findIndex((r) => r.some((c) => /^year$/i.test(c)) && r.some((c) => /^half$/i.test(c)));
  if (headAt < 0 && !table.some((r) => isYear(r[0]) && /^[HMQ]\d+$/i.test(r[1] || ''))) return null;
  const cols = headAt < 0 ? BONUS_ORDER : table[headAt].map((h) => BONUS_HEADERS[h.toLowerCase().replace(/[^a-z]/g, '')] || null);
  const bonuses = [], sheet = [];
  for (const line of table.slice(headAt + 1)) {
    const r = {};
    cols.forEach((k, i) => { if (k) r[k] = line[i] || ''; });
    const salary = num(r.salary), bonus = num(r.bonus);
    if (!isYear(r.year) || (salary === null && bonus === null)) continue;
    bonuses.push({ year: Number(r.year), half: (r.half || '').toUpperCase().slice(0, 10), salary, bonus, n: bonuses.length });
    sheet.push({ ratio: num(r.ratio) === null ? null : num(r.ratio) / (r.ratio.includes('%') ? 100 : 1), wage: num(r.wage) });
  }
  if (!bonuses.length) return { error: 'No filled-in bonuses found. Copy the rows with their B.Salary and Bonus figures.' };
  // The sheet doesn't say how many hours its Wage/H uses, but salary / wage gives it.
  const found = bonuses.map((b, i) => b.salary / sheet[i].wage).filter((h) => h > 0 && Number.isFinite(h)).sort((a, b) => a - b);
  const foundHours = found.length ? Math.round(found[Math.floor(found.length / 2)] * 10) / 10 : null;
  const useHours = num(hours) || foundHours;
  const ours = bonuses.map((b) => computeBonuses({ x: b }, useHours)[0]);
  const differs = [];
  // Sheets often show these rounded, so allow for one hidden decimal (ratio) or a whole unit (wage).
  for (const [k, name, slack] of [['ratio', 'Ratio', 0.051], ['wage', 'Wage/H', 1]]) {
    const bad = bonuses.map((_, i) => i).filter((i) => sheet[i][k] !== null && ours[i][k] !== null && Math.abs(sheet[i][k] - ours[i][k]) > Math.max(slack, Math.abs(sheet[i][k]) * 0.01));
    if (bad.length) differs.push({ name, years: bad.map((i) => bonuses[i].year), theirs: sheet[bad[0]][k], ours: ours[bad[0]][k] });
  }
  return { bonuses, hours: foundHours, differs };
}

/**
 * Rows pasted from the sheet -> { years, birthYear, differs, error }.
 * Calculated columns are not imported; `differs` lists the ones where the sheet's own figure is more than 1% away
 * from ours, so a different formula in the sheet is shown instead of silently changing the numbers.
 * The half-year table is recognised by its Half column and comes back as { bonuses, hours, differs } instead.
 * saved = the stored doc: its bonuses and hours affect what the page will show.
 */
export function parseSheet(text, saved = {}) {
  const table = cells(text).filter((r) => r.some(Boolean));
  const half = parseBonuses(table, saved.hours);
  if (half) return half;
  let cols = ORDER;
  const headAt = table.findIndex((r) => r.some((c) => c.toLowerCase() === 'year'));
  if (headAt >= 0) {
    cols = table[headAt].map((h) => HEADERS[h.toLowerCase().replace(/[^a-z]/g, '')] || null);
    const co = cols.indexOf('company');
    // The sheet's last column has no title: keep it as the note.
    if (co >= 0 && !cols.includes('note')) cols[co + 1] = 'note';
  }
  const years = {}, sheet = {}, births = {};
  for (const line of table.slice(headAt + 1)) {
    const r = {};
    cols.forEach((k, i) => { if (k) r[k] = line[i] || ''; });
    if (!isYear(r.year)) continue;
    if (!Object.entries(r).some(([k, v]) => k !== 'year' && v)) continue;
    years[r.year] = {
      position: (r.position || '').slice(0, 120), company: (r.company || '').slice(0, 120), note: (r.note || '').slice(0, 500),
      base: num(r.base), incentive: num(r.incentive), bonusMonths: num(r.bonusMonths), rate: null,
    };
    sheet[r.year] = r;
    const age = num(r.age);
    if (age) births[r.year - Math.floor(age)] = (births[r.year - Math.floor(age)] || 0) + 1;
  }
  if (!Object.keys(years).length) return { error: 'No filled-in years found. Copy the rows with the Year column included.' };
  const birthYear = Number(Object.entries(births).sort((a, b) => b[1] - a[1])[0]?.[0]) || null;
  const differs = [];
  const rows = compute(years, { bonuses: saved.bonuses });
  for (const [k, name] of [['monthly', 'Monthly'], ['aSalary', 'Average Salary'], ['aIn', 'Average In']]) {
    const bad = rows.filter((r) => {
      const theirs = num(sheet[r.year]?.[k]);
      return theirs !== null && r[k] !== null && Math.abs(theirs - r[k]) > Math.max(1, Math.abs(theirs) * 0.01);
    });
    if (bad.length) differs.push({ name, years: bad.map((r) => r.year), theirs: num(sheet[bad[0].year][k]), ours: bad[0][k] });
  }
  return { years, birthYear, differs };
}

/** A pasted LinkedIn address -> a clean https link, or null if it isn't one. Drops the tracking part after "?". */
export function linkedIn(text) {
  const t = String(text ?? '').trim();
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t);
    const ours = u.hostname === 'linkedin.com' || u.hostname.endsWith('.linkedin.com');
    return ours && !u.username && !u.port && u.pathname.length > 1 && u.pathname.length <= 300 ? `https://${u.hostname}${u.pathname}` : null;
  } catch { return null; }
}

// Thai personal income tax: [top of the band, rate %]. Unchanged since 2017; checked for 2026 against PwC (last reviewed
// 24 Aug 2026) and Forvis Mazars (Nov 2026). Check again each year: deduction changes were being discussed for 2027.
export const TAX_BANDS = [[150000, 0], [300000, 5], [500000, 10], [750000, 15], [1000000, 20], [2000000, 25], [5000000, 30], [Infinity, 35]];
/**
 * Estimated tax on a year's salary and bonus, in baht. Only what every employee gets is taken off: expenses (half the
 * income, at most 100,000) and the 60,000 personal allowance, plus `own`: the person's other deductions, from ownDeductions().
 */
export function thaiTax(income, own = 0) {
  const expenses = Math.min(income / 2, 100000), allowance = Math.min(60000, income - expenses);
  const other = Math.min(own, income - expenses - allowance), net = income - expenses - allowance - other;
  let from = 0;
  const bands = TAX_BANDS.map(([to, rate]) => {
    const part = Math.max(0, Math.min(net, to) - from), band = { from, to, rate, part, tax: part * rate / 100 };
    from = to;
    return band;
  });
  const tax = bands.reduce((s, b) => s + b.tax, 0);
  return { income, expenses, allowance, other, net, bands, tax, percent: income > 0 ? tax / income * 100 : 0 };
}

/** Deductions as saved. The first version had one amount for insurance and one for family: they become life insurance and "other". */
export function savedDeductions(d) {
  const { insurance, family, ...rest } = d || {};
  if (num(insurance) && num(rest.life) === null) rest.life = num(insurance);
  if (num(family)) rest.other = (num(rest.other) || 0) + num(family);
  return rest;
}
/**
 * What the law lets someone deduct in 2026 from what they typed -> { items: { key: { typed, counted, room } }, total }.
 * room = how much more can be typed there and still count, given the others; null when it isn't checked. spouse, kids, kids2 and
 * parents are counts, everything else is baht. Checked against PwC (Aug 2026), Forvis Mazars (Nov 2026) and Thairath Money (Nov 2026).
 * Simplified: percentages are of the whole year's income, and all donations share one 10 % limit.
 * Review every year: from 2027 the Thai ESG limit goes back to 100,000.
 */
export function ownDeductions(income, saved) {
  const d = savedDeductions(saved), typed = (k) => Math.max(0, num(d[k]) || 0), items = {};
  const put = (k, amount, limit) => {
    const counted = limit === null ? amount : Math.min(amount, Math.max(0, limit));
    items[k] = { typed: amount, counted, room: limit === null ? null : Math.max(0, limit - counted) };
    return counted;
  };
  const sharing = (keys, left) => { for (const k of keys) items[k].room = Math.max(0, Math.min(items[k].room, left)); };
  const people = (k) => Math.floor(typed(k)), kids = people('kids');
  let total = put('spouse', typed('spouse') ? 60000 : 0, 60000) + put('kids', kids * 30000, null)
    + put('kids2', people('kids2') * 30000, Math.max(0, kids - 1) * 30000) // 30,000 more for each child after the first born from 2018
    + put('parents', people('parents') * 30000, 120000); // your own and your spouse's
  total += put('social', typed('social'), 10500);
  const life = put('life', typed('life'), 100000);
  total += life + put('health', typed('health'), Math.min(25000, 100000 - life)) + put('parentHealth', typed('parentHealth'), 15000);
  sharing(['life', 'health'], 100000 - life - items.health.counted);
  // Provident fund, pension insurance and RMF share 500,000.
  let shared = 500000;
  for (const [k, part, most] of [['fund', 0.15, 500000], ['pension', 0.15, 200000], ['rmf', 0.3, 500000]]) {
    const counted = put(k, typed(k), Math.min(income * part, most, shared));
    shared -= counted; total += counted;
  }
  sharing(['fund', 'pension', 'rmf'], shared);
  total += put('esg', typed('esg'), Math.min(income * 0.3, 300000)) + put('home', typed('home'), 100000) + put('other', typed('other'), null);
  // Donations: 10 % of what is left after everything else. Education, sports and state hospitals count double, inside that limit.
  const most = thaiTax(income, total).net * 0.1, twice = put('give2', typed('give2') * 2, most);
  total += twice + put('give', typed('give'), most - twice);
  sharing(['give', 'give2'], most - twice - items.give.counted);
  items.give2.room /= 2; // typed once, counted twice
  return { items, total };
}
