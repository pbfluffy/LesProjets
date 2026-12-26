// Pure salary maths and spreadsheet-paste parsing. No DOM, no Firebase: tested by growing-up/test/ (npm test).
//
// What the owner types per year: position, company, base (per month), incentive (per month), bonus (in months of
// base), and optionally that year's exchange rate. Everything else in the table is worked out here:
//   Monthly  = base + incentive
//   A.Salary = Monthly x 12
//   A.In     = A.Salary + bonus months x base
//   USD/Year = A.In / rate
//   B.Growth % and Growth % = change of base / A.In against the previous year that has a figure
//   Age      = year - birth year

/** "฿45,000.50" -> 45000.5. Blank or not a number -> null (never 0: a blank year must not count as zero pay). */
export function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v ?? '').replace(/[,\s฿$%]/g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s);
}

/** years = { "2020": {position, company, base, incentive, bonusMonths, rate, note, mark} } -> rows, oldest first. */
export function compute(years, { birthYear = null, rate = null } = {}) {
  let lastBase = null, lastIn = null;
  return Object.keys(years || {}).map(Number).filter(Number.isInteger).sort((a, b) => a - b).map((year) => {
    const r = years[year] || {};
    const base = num(r.base), incentive = num(r.incentive), bonusMonths = num(r.bonusMonths);
    const monthly = base === null ? null : base + (incentive ?? 0);
    const aSalary = monthly === null ? null : monthly * 12;
    const aIn = aSalary === null ? null : aSalary + (bonusMonths ?? 0) * base;
    const fx = num(r.rate) || num(rate);
    const growth = (now, before) => (now === null || !before ? null : (now / before - 1) * 100);
    const row = {
      year, position: r.position || '', company: r.company || '', note: r.note || '', mark: !!r.mark,
      base, incentive, bonusMonths, rate: num(r.rate), monthly, aSalary, aIn,
      usd: aIn === null || !fx ? null : aIn / fx,
      baseGrowth: growth(base, lastBase), growth: growth(aIn, lastIn),
      age: birthYear ? year - birthYear : null,
    };
    if (base !== null) { lastBase = base; lastIn = aIn; }
    return row;
  });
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
  year: 'year', position: 'position', base: 'base', usdyear: 'usd', incentive: 'incentive', bgrowth: 'baseGrowth',
  monthly: 'monthly', bonusm: 'bonusMonths', bonus: 'bonusMonths', asalary: 'aSalary', ain: 'aIn', growth: 'growth',
  age: 'age', company: 'company', note: 'note', notes: 'note',
};

/**
 * Rows pasted from the sheet -> { years, birthYear, differs, error }.
 * Calculated columns are not imported; `differs` lists the ones where the sheet's own figure is more than 1% away
 * from ours, so a different formula in the sheet is shown instead of silently changing the numbers.
 */
export function parseSheet(text) {
  const table = cells(text).filter((r) => r.some(Boolean));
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
    if (!/^(19|20)\d\d$/.test(r.year || '')) continue;
    if (!Object.entries(r).some(([k, v]) => k !== 'year' && v)) continue;
    years[r.year] = {
      position: (r.position || '').slice(0, 120), company: (r.company || '').slice(0, 120), note: (r.note || '').slice(0, 500),
      base: num(r.base), incentive: num(r.incentive), bonusMonths: num(r.bonusMonths), rate: null, mark: false,
    };
    sheet[r.year] = r;
    const age = num(r.age);
    if (age) births[r.year - Math.floor(age)] = (births[r.year - Math.floor(age)] || 0) + 1;
  }
  if (!Object.keys(years).length) return { error: 'No filled-in years found. Copy the rows with the Year column included.' };
  const birthYear = Number(Object.entries(births).sort((a, b) => b[1] - a[1])[0]?.[0]) || null;
  const differs = [];
  const rows = compute(years);
  for (const [k, name] of [['monthly', 'Monthly'], ['aSalary', 'A.Salary'], ['aIn', 'A.In']]) {
    const bad = rows.filter((r) => {
      const theirs = num(sheet[r.year][k]);
      return theirs !== null && r[k] !== null && Math.abs(theirs - r[k]) > Math.max(1, Math.abs(theirs) * 0.01);
    });
    if (bad.length) differs.push({ name, years: bad.map((r) => r.year), theirs: num(sheet[bad[0].year][k]), ours: bad[0][k] });
  }
  return { years, birthYear, differs };
}
