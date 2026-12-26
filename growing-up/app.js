// Growing up: a private, sign-in-only version of the owner's spreadsheet. One row per year.
// Data: Firestore userGrowingUp/{uid} = { years: { "2020": {...typed fields} }, bonuses: { id: {...} },
// birthYear, currency, rate, hours, links: { company: LinkedIn address },
// deductions: { social, fund, insurance, family, other }, updatedAt }.
// Only the signed-in person can read their doc: the rule excludes admins too. No figure is kept in localStorage, so
// signing out on a shared computer leaves none behind; only the "hide amounts" choice is, because it's per device.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js';
import { getFirestore, doc, onSnapshot, setDoc, updateDoc, deleteField, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js';
import { num, compute, computeBonuses, bonusMonthsByYear, convert, averageGrowth, parseSheet, linkedIn, thaiTax } from './calc.js?v=dev';

const fb = initializeApp({
  apiKey: 'AIzaSyCDciJLEz3jOkMSVMOUjEN6_jPkSdKpU_c',
  authDomain: 'auth.pumbafluffycorgi.com',
  projectId: 'pumgoda',
  storageBucket: 'pumgoda.firebasestorage.app',
  messagingSenderId: '675478948836',
  appId: '1:675478948836:web:3ad94d736b6a677d8495f1',
});
const auth = getAuth(fb), db = getFirestore(fb);
const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (n === null ? '–' : Math.round(n).toLocaleString('en-US'));
const pct = (n) => (n === null ? '–' : (n > 0 ? '+' : '') + n.toFixed(1) + '%');
const dec = (n) => (n === null ? '–' : n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
const HIDE = 'growingup_hide';
let hidden = false;
try { hidden = localStorage.getItem(HIDE) === '1'; } catch { /* storage blocked: amounts show */ }
// Every amount on the page goes through these two, so none is missed when they're hidden.
const mask = (fmt) => (n) => (hidden && n !== null ? '••••••' : fmt(n));
const amount = mask(money), wage = mask(dec);
const thisYear = () => new Date().getFullYear();
// Green = the current year, yellow = still ahead.
const tint = (year) => (year === thisYear() ? 'now' : year > thisYear() ? 'future' : '');

let ref = null, unsub = null, data = {}, editing = null, editingBonus = null, parsed = null;
let sort = { key: 'year', dir: 1 };
let openCards = new Set([new Date().getFullYear()]);
// Amounts are typed and stored in the home currency; the switch only changes what the table shows.
let view = 'home', live = null; // view = 'home', 'USD' or 'CAD'
const currency = () => data.currency || 'THB';
const shownIn = () => (view === 'home' || view === currency() ? currency() : view);
// Today's price of one unit of a currency, in the home currency. `live` holds units per US dollar.
const liveRate = (code) => (live?.[code] && live[currency()] ? live[currency()] / live[code] : null);
const rowsNow = () => {
  const rows = compute(data.years, { ...data, rate: num(data.rate) || liveRate('USD') });
  // Typed rates are for the US dollar only, so other currencies use today's rate for every year.
  return shownIn() === currency() ? rows : shownIn() === 'USD' ? convert(rows) : convert(rows, liveRate(shownIn()));
};
// Same free daily rates as Stock Ranges and Bill Splitter. The request never includes an amount.
async function loadRate() {
  if (live) return;
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    live = (await res.json()).rates || null;
  } catch (e) { console.warn('Exchange rate failed:', e); }
  const to = shownIn();
  if (to !== currency() && !liveRate(to) && !(to === 'USD' && data.rate)) msg(`Couldn't get today's ${to} rate.${to === 'USD' ? ' Enter one in Settings.' : ' Try again later.'}`, true);
  render();
}

// key, title, kind (t = text, m = money, w = hourly pay, p = percent, d = up to 2 decimals, n = plain number)
const COLS = [
  ['year', 'Year', 'n'], ['position', 'Position', 't'], ['base', 'Base', 'm'], ['wage', 'Wage/H', 'w'], ['incentive', 'Incentive', 'm'],
  ['baseGrowth', 'B.Growth %', 'p'], ['monthly', 'Monthly', 'm'], ['h1', 'Bonus H1', 'm'], ['h2', 'Bonus H2', 'm'], ['bonusMonths', 'Bonus(M)', 'd'], ['aSalary', 'A.Salary', 'm'],
  ['aIn', 'A.In', 'm'], ['growth', 'Growth %', 'p'], ['age', 'Age', 'n'], ['company', 'Company', 't'], ['note', 'Note', 't'],
];

/** Company name, as a link once its LinkedIn page is in Settings. Checked again here, so only a LinkedIn address becomes a link. */
const linkOf = (name) => (Object.hasOwn(data.links || {}, name) ? linkedIn(data.links[name]) : null);
function company(name) {
  const url = linkOf(name);
  return url ? `<a class="li" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="Open ${esc(name)} on LinkedIn">${esc(name)}</a>` : esc(name);
}

// "Hide details" leaves these out of the table and the cards. Every figure is still worked out from them.
const DETAILS = ['wage', 'incentive', 'h1', 'h2', 'bonusMonths'], LESS = 'growingup_less';
let less = false, taxOn = null;
const OWN = ['social', 'fund', 'insurance', 'family', 'other']; // the deductions typed in the tax window
try { less = localStorage.getItem(LESS) === '1'; } catch { /* storage blocked: all columns show */ }
const cols = () => (less ? COLS.filter(([k]) => !DETAILS.includes(k)) : COLS);

const updown = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : '');
function cell(r, [k, , kind]) {
  const v = r[k];
  if (k === 'year') return `<th scope="row"><button type="button" aria-label="Edit ${v}">${v}</button></th>`;
  if (k === 'company' && linkOf(v)) return `<td class="t">${company(v)}</td>`;
  if (kind === 't') return `<td class="t" title="${esc(v)}">${esc(v)}</td>`;
  if (kind === 'p') return `<td class="${updown(v)}">${pct(v)}</td>`;
  return `<td>${kind === 'm' ? amount(v) : kind === 'w' ? wage(v) : kind === 'd' ? dec(v) : v ?? '–'}</td>`;
}

function renderSwitch() {
  const codes = [currency(), ...['USD', 'CAD'].filter((c) => c !== currency())];
  // Rebuilt only when the home currency changes, so a clicked button keeps its focus.
  if ($('switch').textContent !== codes.join('')) $('switch').innerHTML = codes.map((c, i) => `<button type="button" data-view="${i ? c : 'home'}">${esc(c)}</button>`).join('');
  for (const b of $('switch').children) b.setAttribute('aria-pressed', String(b.textContent === shownIn()));
  document.querySelectorAll('.cur').forEach((s) => { s.textContent = currency(); });
  const to = shownIn(), usd = to === 'USD', typed = usd && num(data.rate);
  const general = typed || liveRate(to), own = usd && Object.values(data.years || {}).some((r) => num(r.rate));
  $('fxNote').textContent = to === currency() || !general ? '' : `1 ${to} = ${dec(general)} ${currency()} (${typed ? 'from Settings' : "today's rate"}${usd ? '' : ', used for every year'})${own ? ', except years with their own rate' : ''}. Growth stays based on ${currency()}.`;
}

function render() {
  document.documentElement.classList.toggle('hide', hidden);
  renderSwitch();
  if (editing) renderRowBonuses();
  const all = rowsNow(), now = thisYear();
  const companies = [...new Set(all.map((r) => r.company).filter(Boolean))];
  const picked = companies.includes($('company').value) ? $('company').value : '';
  $('company').innerHTML = '<option value="">All companies</option>' + companies.map((c) => `<option>${esc(c)}</option>`).join('');
  $('company').value = picked;
  $('company').classList.toggle('hidden', companies.length < 2);
  $('companies').innerHTML = companies.map((c) => `<option value="${esc(c)}">`).join('');

  // Years ahead are plans: they stay out of the "latest", average and total figures.
  const earned = (r) => r.year <= now && r.aIn !== null;
  const past = all.filter(earned), last = past[past.length - 1], home = compute(data.years, data).filter(earned);
  $('sIn').textContent = last ? amount(last.aIn) : '–';
  const shown = shownIn();
  $('sInLabel').textContent = last ? `Income in ${last.year}, ${shown}` : 'Latest yearly income';
  // Thai tax only fits amounts kept in baht. It is worked out in baht whichever currency is shown.
  const paid = currency() === 'THB' ? home[home.length - 1] : null;
  taxOn = paid ? { year: paid.year, ...thaiTax(paid.aIn, OWN.reduce((s, k) => s + (num(data.deductions?.[k]) || 0), 0)) } : null;
  $('tax').classList.toggle('hidden', !taxOn);
  // The percentage gives the income away, so it hides with the amounts.
  $('tax').textContent = taxOn ? `Tax about ${hidden ? '••••' : taxOn.percent.toFixed(1) + '%'} ›` : '';
  $('sTotalLabel').textContent = `Total earned so far, ${shown}`;
  $('sAvg').textContent = pct(averageGrowth(home));
  $('sTotal').textContent = past.length ? amount(past.reduce((s, r) => s + r.aIn, 0)) : '–';

  if (!all.length) {
    $('cards').innerHTML = '';
    $('sheet').innerHTML = '<div class="empty"><p>No years yet. Paste your Excel sheet to bring them all in at once, or add them one by one.</p><div class="row"><button class="main" type="button" data-do="paste">Paste from Excel</button><button type="button" data-do="add">Add a year</button></div></div>';
    return;
  }
  // Growth is worked out on the full history first, so sorting or filtering never changes a figure.
  const rows = all.filter((r) => !picked || r.company === picked).sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    const gone = (v) => v === null || v === '';
    if (gone(x) || gone(y)) return gone(x) - gone(y) || a.year - b.year;
    return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.dir || a.year - b.year;
  });
  renderCards(rows);
  $('sheet').innerHTML = `<table><thead><tr>${cols().map(([k, name, kind]) => {
    const on = sort.key === k;
    return `<th scope="col" class="${kind === 't' ? 't' : ''}"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-sort="${k}">${name}${on ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  }).join('')}</tr></thead><tbody>${rows.map((r) => `<tr data-year="${r.year}" class="${tint(r.year)}">${cols().map((c) => cell(r, c)).join('')}</tr>`).join('')}</tbody></table>`;
}

/** Phone version of the table (CSS shows one or the other): newest year first, empty figures left out. */
function renderCards(rows) {
  const show = { m: amount, w: wage, d: dec, p: pct, n: String, t: esc };
  $('cards').innerHTML = [...rows].sort((a, b) => b.year - a.year).map((r) => {
    const more = cols().filter(([k]) => !['year', 'position', 'company', 'aIn', 'growth'].includes(k) && r[k] !== null && r[k] !== '')
      .map(([k, name, kind]) => `<div class="${kind === 't' ? 'wide' : ''}"><dt>${name}</dt><dd class="${kind === 'p' ? updown(r[k]) : ''}">${show[kind](r[k])}</dd></div>`).join('');
    return `<details class="card ${tint(r.year)}" data-year="${r.year}"${openCards.has(r.year) ? ' open' : ''}><summary><b>${r.year}</b><span class="sum">${amount(r.aIn)}</span>`
      + `<span class="job">${esc([r.position, r.company].filter(Boolean).join(' · '))}</span><span class="rise ${updown(r.growth)}">${r.growth === null ? '' : pct(r.growth)}</span></summary>`
      + `${more || linkOf(r.company) ? `<dl>${more}${linkOf(r.company) ? `<div class="wide"><dt>Company</dt><dd>${company(r.company)}</dd></div>` : ''}</dl>` : ''}<button type="button">Edit ${r.year}</button></details>`;
  }).join('');
}

// ---------- saving ----------
function msg(text, bad) { $('msg').textContent = text; $('msg').className = bad ? 'err' : ''; }
let saves = 0;
async function save(write) {
  const n = ++saves;
  msg('Saving…');
  try { await write(); if (n === saves) msg('Saved'); }
  catch (e) { console.warn('Save failed:', e); msg('Not saved: ' + (e.code || e.message), true); }
}

// ---------- one year ----------
const rowForm = $('rowForm').elements;
function openRow(year) {
  editing = year;
  const keys = Object.keys(data.years || {}).map(Number), latest = keys.length ? Math.max(...keys) : null;
  // A new year starts from the latest one: usually only the pay changes.
  const from = year ? data.years?.[year] || {} : latest ? { ...data.years[latest], bonusMonths: null, rate: null, note: '' } : {};
  for (const k of ['company', 'position', 'base', 'incentive', 'bonusMonths', 'rate', 'note']) rowForm[k].value = from[k] ?? '';
  if (year) renderRowBonuses(); else bonusField(null);
  $('rowBonuses').classList.toggle('hidden', !year);
  rowForm.year.value = year || (latest ? latest + 1 : thisYear());
  rowForm.year.readOnly = !!year;
  rowForm.rate.placeholder = data.rate ? `${data.rate} (from Settings)` : "Today's rate";
  $('rateLabel').textContent = `1 USD that year, in ${currency()}`;
  $('rowTitle').textContent = year ? `Edit ${year}` : 'Add a year';
  $('del').classList.toggle('hidden', !year);
  $('rowErr').textContent = '';
  $('rowDlg').showModal();
}
// A year with half-year bonuses takes its Bonus(M) from them, so there is nothing to type here.
function bonusField(year) {
  const auto = year ? bonusMonthsByYear(data.bonuses)[year] : undefined;
  // Bonuses can be added or deleted while this form is open: put the typed figure back when the last one goes.
  if (auto !== undefined) rowForm.bonusMonths.value = dec(auto);
  else if (rowForm.bonusMonths.disabled) rowForm.bonusMonths.value = data.years?.[year]?.bonusMonths ?? '';
  rowForm.bonusMonths.disabled = auto !== undefined;
  $('bonusHint').textContent = auto !== undefined ? 'Bonus months are added up from the bonuses below.' : '';
}
const bonusesOf = (year) => computeBonuses(data.bonuses).filter((b) => b.year === year);
function renderRowBonuses() {
  bonusField(editing);
  $('bonusList').innerHTML = bonusesOf(editing).map((b) =>
    `<li><button type="button" data-bonus="${esc(b.id)}"><b>${esc(b.half)}</b><span>${amount(b.bonus)}</span><span>${b.ratio === null ? '' : `${dec(b.ratio)} × `}B.Salary ${amount(b.salary)}</span></button></li>`).join('')
    || '<li class="note">None yet.</li>';
}
$('rowForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const year = rowForm.year.value.trim();
  const fail = (text, el) => { $('rowErr').textContent = text; el.focus(); };
  if (!/^(19|20)\d\d$/.test(year)) return fail('Enter a year such as 2020.', rowForm.year);
  if (!editing && data.years?.[year]) return fail(`${year} is already in the table. Click it there to edit it.`, rowForm.year);
  const row = { company: rowForm.company.value.trim(), position: rowForm.position.value.trim(), note: rowForm.note.value.trim() };
  for (const [k, name] of [['base', 'Base'], ['incentive', 'Incentive'], ['bonusMonths', 'Bonus'], ['rate', 'The exchange rate']]) {
    const text = rowForm[k].value.trim(), v = num(text);
    if (text && (v === null || v < 0)) return fail(`${name} must be a number.`, rowForm[k]);
    if (k === 'rate' && v === 0) return fail('The exchange rate must be above 0.', rowForm[k]);
    row[k] = v;
  }
  // Keep the typed figure underneath: it comes back if the year's bonuses are deleted.
  if (rowForm.bonusMonths.disabled) row.bonusMonths = data.years?.[editing]?.bonusMonths ?? null;
  if (row.base === null && (row.incentive || row.bonusMonths)) return fail('Enter the base too: income is worked out from it.', rowForm.base);
  $('rowDlg').close();
  // merge writes this year only, so another open device can't be overwritten with an old copy of the rest.
  save(() => setDoc(ref, { years: { [year]: row }, updatedAt: serverTimestamp() }, { merge: true }));
});
$('del').addEventListener('click', () => {
  const year = editing, gone = bonusesOf(year);
  if (!confirm(`Delete ${year}${gone.length ? ` and its ${gone.length === 1 ? 'bonus' : `${gone.length} bonuses`}` : ''}? This can't be undone.`)) return;
  $('rowDlg').close();
  save(() => updateDoc(ref, { [`years.${year}`]: deleteField(), ...Object.fromEntries(gone.map((b) => [`bonuses.${b.id}`, deleteField()])), updatedAt: serverTimestamp() }));
});

// ---------- one bonus ----------
const bonusForm = $('bonusForm').elements;
function openBonus(id, year) {
  editingBonus = id;
  const rows = computeBonuses(data.bonuses), last = rows[rows.length - 1];
  let b = id ? data.bonuses[id] : { year: year || thisYear(), half: 'H1' };
  if (!id && year) {
    if (bonusesOf(year).some((x) => x.half === 'H1')) b.half = 'H2';
    b.salary = data.years?.[year]?.base;
  } else if (!id && last) {
    b = last.half === 'H1' ? { year: last.year, half: 'H2' } : { year: last.year + 1, half: 'H1' };
    b.salary = data.years?.[b.year]?.base ?? last.salary;
  } else if (!id) b.salary = data.years?.[b.year]?.base;
  for (const k of ['year', 'half', 'salary', 'bonus']) bonusForm[k].value = b[k] ?? '';
  $('bonusTitle').textContent = id ? `Edit ${b.year} ${b.half} bonus` : 'Add a bonus';
  $('delBonus').classList.toggle('hidden', !id);
  $('bonusErr').textContent = '';
  $('bonusDlg').showModal();
}
const newId = () => 'b' + crypto.randomUUID().slice(0, 12);
$('bonusForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const fail = (text, el) => { $('bonusErr').textContent = text; el.focus(); };
  const year = bonusForm.year.value.trim(), half = bonusForm.half.value.trim().toUpperCase();
  if (!/^(19|20)\d\d$/.test(year)) return fail('Enter a year such as 2020.', bonusForm.year);
  if (!half) return fail('Enter the half, such as H1.', bonusForm.half);
  const salary = num(bonusForm.salary.value), bonus = num(bonusForm.bonus.value);
  if (!(salary > 0)) return fail('B.Salary must be a number above 0.', bonusForm.salary);
  if (bonusForm.bonus.value.trim() && !(bonus >= 0 && bonus !== null)) return fail('Bonus must be a number.', bonusForm.bonus);
  const id = editingBonus || newId(), n = data.bonuses?.[id]?.n ?? Date.now();
  $('bonusDlg').close();
  save(() => setDoc(ref, { bonuses: { [id]: { year: Number(year), half, salary, bonus, n } }, updatedAt: serverTimestamp() }, { merge: true }));
});
$('delBonus').addEventListener('click', () => {
  const id = editingBonus, b = data.bonuses[id];
  if (!confirm(`Delete the ${b.year} ${b.half} bonus? This can't be undone.`)) return;
  $('bonusDlg').close();
  save(() => updateDoc(ref, { [`bonuses.${id}`]: deleteField(), updatedAt: serverTimestamp() }));
});

// ---------- tax ----------
const taxForm = $('taxForm').elements;
/** Drawn from what is typed in the window, so the result follows each change before it is saved. */
function drawTax() {
  const t = thaiTax(taxOn.income, OWN.reduce((s, k) => s + Math.max(0, num(taxForm[k].value) || 0), 0)), share = (n) => (hidden ? '••••' : n.toFixed(1) + '%');
  const line = (name, value, big) => `<dt${big ? ' class="big"' : ''}>${name}</dt><dd${big ? ' class="big"' : ''}>${value}</dd>`;
  $('taxTitle').textContent = `Income tax for ${taxOn.year}, THB`;
  // The band the last baht falls in. Under 1 baht is only rounding.
  const top = t.bands.findLast((b) => b.part >= 1);
  $('taxSum').innerHTML = `<dl>${line('Income', amount(t.income))}${line('Expenses', '−' + amount(t.expenses))}${line('Personal allowance', '−' + amount(t.allowance))}${t.other ? line('Your deductions', '−' + amount(t.other)) : ''}${line('Taxable income', amount(t.net))}`
    + `${line('Tax for the year', amount(t.tax), true)}${line('Share of your income', share(t.percent), true)}${line('Left after tax', amount(t.income - t.tax))}${line('Left per month, on average', amount((t.income - t.tax) / 12))}</dl>`;
  $('taxBands').innerHTML = '<table><thead><tr><th scope="col">Taxable income</th><th scope="col">Rate</th><th scope="col">Your tax</th></tr></thead><tbody>'
    // Highlighting it would show the income range, so not while amounts are hidden.
    + t.bands.map((b) => `<tr class="${!hidden && b === top ? 'now' : ''}"><td>${b.to === Infinity ? `Over ${money(b.from)}` : `${money(b.from ? b.from + 1 : 0)} – ${money(b.to)}`}</td><td>${b.rate}%</td><td>${amount(b.tax)}</td></tr>`).join('') + '</tbody></table>';
}
$('tax').addEventListener('click', () => {
  for (const k of OWN) taxForm[k].value = data.deductions?.[k] ?? '';
  $('taxErr').textContent = ''; drawTax(); $('taxDlg').showModal(); $('taxDlg').scrollTop = 0;
});
$('taxForm').addEventListener('input', drawTax);
$('taxForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const deductions = {};
  for (const k of OWN) {
    const typed = taxForm[k].value.trim(), n = num(typed);
    if (typed && (n === null || n < 0)) { $('taxErr').textContent = 'Deductions must be numbers, 0 or more.'; taxForm[k].focus(); return; }
    deductions[k] = typed ? n : null;
  }
  $('taxDlg').close();
  save(() => setDoc(ref, { deductions, updatedAt: serverTimestamp() }, { merge: true }));
});

// ---------- hide amounts ----------
$('hide').checked = hidden;
$('hide').addEventListener('change', () => {
  hidden = $('hide').checked;
  try { localStorage.setItem(HIDE, hidden ? '1' : '0'); } catch { /* applies until the page is reloaded */ }
  render();
});

$('less').checked = less;
$('less').addEventListener('change', () => {
  less = $('less').checked;
  try { localStorage.setItem(LESS, less ? '1' : '0'); } catch { /* applies until the page is reloaded */ }
  if (less && DETAILS.includes(sort.key)) sort = { key: 'year', dir: 1 }; // don't stay sorted by a column nobody can see
  render();
});

// ---------- settings ----------
const setForm = $('setForm').elements;
let linkNames = [];
$('settings').addEventListener('click', () => {
  setForm.birthYear.value = data.birthYear ?? ''; setForm.currency.value = currency(); setForm.rate.value = data.rate ?? ''; setForm.hours.value = data.hours ?? '';
  linkNames = [...new Set(Object.values(data.years || {}).map((r) => r.company).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  $('links').classList.toggle('hidden', !linkNames.length);
  $('links').innerHTML = '<legend>LinkedIn pages</legend><p class="note">Paste a company\'s LinkedIn address to turn its name into a link.</p>'
    + linkNames.map((c, i) => `<label>${esc(c)}<input name="link${i}" type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="linkedin.com/company/…" value="${esc(linkOf(c) || '')}"></label>`).join('');
  $('setErr').textContent = ''; $('setDlg').showModal();
});
$('setForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const by = setForm.birthYear.value.trim(), cur = setForm.currency.value.trim().toUpperCase(), rt = setForm.rate.value.trim(), hr = setForm.hours.value.trim();
  const fail = (text, el) => { $('setErr').textContent = text; el.focus(); };
  if (by && !(/^(19|20)\d\d$/.test(by) && Number(by) <= thisYear())) return fail('Enter a birth year such as 1990.', setForm.birthYear);
  if (!/^[A-Z]{3}$/.test(cur)) return fail('Currency is three letters, such as THB.', setForm.currency);
  if (rt && !(num(rt) > 0)) return fail('The exchange rate must be a number above 0.', setForm.rate);
  if (hr && !(num(hr) > 0)) return fail('Working hours must be a number above 0.', setForm.hours);
  const links = {};
  for (const [i, c] of linkNames.entries()) {
    const typed = setForm[`link${i}`].value.trim(), url = linkedIn(typed);
    if (typed && !url) return fail(`That isn't a LinkedIn address for ${c}. It should look like linkedin.com/company/name.`, setForm[`link${i}`]);
    if (url !== linkOf(c)) links[c] = url || deleteField();
  }
  $('setDlg').close();
  // An empty map in a merge would wipe every saved link, so `links` is only sent when one changed.
  save(() => setDoc(ref, { ...(Object.keys(links).length ? { links } : {}), birthYear: by ? Number(by) : null, currency: cur, rate: rt ? num(rt) : null, hours: hr ? num(hr) : null, updatedAt: serverTimestamp() }, { merge: true }));
});

// ---------- paste from Excel ----------
function openPaste() { $('pasteText').value = ''; readPaste(); $('pasteDlg').showModal(); }
function readPaste() {
  const text = $('pasteText').value;
  parsed = text.trim() ? parseSheet(text, data) : null;
  const ok = parsed && !parsed.error;
  $('pasteGo').disabled = !ok;
  if (!ok) { $('pasteInfo').innerHTML = parsed ? `<p class="err">${esc(parsed.error)}</p>` : ''; return; }
  if (parsed.bonuses) {
    const old = oldBonuses(), ys = [...new Set(old.map((b) => b.year))].sort();
    $('pasteInfo').innerHTML = `<p><b>${parsed.bonuses.length} ${parsed.bonuses.length === 1 ? 'bonus' : 'bonuses'} found:</b> ${parsed.bonuses.map((b) => esc(`${b.year} ${b.half}`)).join(', ')}</p>`
      + (ys.length ? `<p>Replaces all the bonuses you have for ${ys.join(', ')}.</p>` : '')
      + (parsed.hours && !data.hours ? `<p>Working hours per month: ${parsed.hours}, from the Wage/H column.</p>` : '')
      + differLines(dec);
    return;
  }
  const ys = Object.keys(parsed.years), replaced = ys.filter((y) => data.years?.[y]);
  const lines = [`<p><b>${ys.length} ${ys.length === 1 ? 'year' : 'years'} found:</b> ${ys.join(', ')}</p>`];
  if (replaced.length) lines.push(`<p>Replaces what you have for ${replaced.join(', ')}.</p>`);
  if (parsed.birthYear && !data.birthYear) lines.push(`<p>Birth year ${parsed.birthYear}, from the Age column.</p>`);
  $('pasteInfo').innerHTML = lines.join('') + differLines(money);
}
const differLines = (fmt) => parsed.differs.map((d) => `<p class="err">${d.name} is calculated differently in your sheet. In ${d.years[0]} it says ${fmt(d.theirs)}; here it will be ${fmt(d.ours)}.${d.years.length > 1 ? ` ${d.years.length} rows differ.` : ''}</p>`).join('');
/** Saved bonuses in the years being pasted: a half can appear twice, so a year is replaced as a whole. */
const oldBonuses = () => computeBonuses(data.bonuses).filter((b) => parsed.bonuses.some((p) => p.year === b.year));
$('pasteText').addEventListener('input', readPaste);
$('pasteForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!parsed || parsed.error) return;
  if (parsed.bonuses) {
    const bonuses = {};
    for (const b of oldBonuses()) bonuses[b.id] = deleteField();
    for (const b of parsed.bonuses) bonuses[newId()] = b;
    const patch = { bonuses, updatedAt: serverTimestamp() };
    if (parsed.hours && !data.hours) patch.hours = parsed.hours;
    $('pasteDlg').close();
    save(() => setDoc(ref, patch, { merge: true }));
    return;
  }
  // The sheet has no rate to copy: keep the one already set here.
  const years = Object.fromEntries(Object.entries(parsed.years).map(([y, r]) => [y, { ...r, rate: data.years?.[y]?.rate ?? null }]));
  const patch = { years, updatedAt: serverTimestamp() };
  if (parsed.birthYear && !data.birthYear) patch.birthYear = parsed.birthYear;
  $('pasteDlg').close();
  save(() => setDoc(ref, patch, { merge: true }));
});

// ---------- page ----------
$('add').addEventListener('click', () => openRow(null));
$('paste').addEventListener('click', openPaste);
$('addBonus').addEventListener('click', () => openBonus(null));
$('rowAddBonus').addEventListener('click', () => openBonus(null, editing));
$('bonusList').addEventListener('click', (e) => { const b = e.target.closest('[data-bonus]'); if (b) openBonus(b.dataset.bonus); });
$('rowDlg').addEventListener('close', () => { editing = null; });
$('switch').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (!b) return;
  view = b.dataset.view; render();
  if (view !== 'home') loadRate();
});
$('company').addEventListener('change', render);
$('cards').addEventListener('click', (e) => { if (e.target.matches('button')) openRow(Number(e.target.closest('.card').dataset.year)); });
// Remember which cards are open: saving or switching currency redraws them. "toggle" doesn't bubble, hence capture.
$('cards').addEventListener('toggle', (e) => { openCards[e.target.open ? 'add' : 'delete'](Number(e.target.dataset.year)); }, true);
$('sheet').addEventListener('click', (e) => {
  if (e.target.closest('a')) return; // a company link, not a click on the row
  const go = e.target.closest('[data-do]'), head = e.target.closest('[data-sort]'), tr = e.target.closest('tr[data-year]');
  if (go) return go.dataset.do === 'add' ? openRow(null) : openPaste();
  if (head) {
    const k = head.dataset.sort;
    sort = { key: k, dir: sort.key === k ? -sort.dir : 1 };
    render(); $('sheet').querySelector(`[data-sort="${k}"]`).focus();
  } else if (tr) openRow(Number(tr.dataset.year));
});
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

// ---------- sign-in ----------
$('profileMenu').addEventListener('beforetoggle', (e) => {
  if (e.newState !== 'open') return;
  const r = $('profile').getBoundingClientRect();
  $('profileMenu').style.top = `${r.bottom + 6}px`;
  $('profileMenu').style.right = `${document.documentElement.clientWidth - r.right}px`;
});
// The panel stays put on the screen, so close it once the page moves under it.
for (const ev of ['scroll', 'resize']) addEventListener(ev, () => $('profileMenu').hidePopover());
function gate(text, showIn, showOut) {
  $('profileMenu').hidePopover();
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('app').classList.add('hidden'); $('gate').classList.remove('hidden');
  $('gateMsg').textContent = text; $('signin').classList.toggle('hidden', !showIn); $('gateOut').classList.toggle('hidden', !showOut);
}
$('signin').addEventListener('click', async () => {
  try { await signInWithPopup(auth, provider); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      try { await signInWithRedirect(auth, provider); } catch (err) { gate('Sign-in failed: ' + (err.code || err.message), true, false); }
    } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') gate('Sign-in failed: ' + (e.code || e.message), true, false);
  }
});
for (const id of ['signout', 'gateOut']) $(id).addEventListener('click', () => signOut(auth));
getRedirectResult(auth).catch((e) => console.warn('Redirect sign-in error:', e));
onAuthStateChanged(auth, (u) => {
  unsub?.(); unsub = null; ref = null; data = {}; parsed = null; sort = { key: 'year', dir: 1 }; saves++; msg('');
  // Clear the page as well as hiding it, so no figures stay in it after signing out.
  $('sheet').innerHTML = ''; $('cards').innerHTML = ''; openCards = new Set([thisYear()]); $('bonusList').innerHTML = ''; $('fxNote').textContent = ''; view = 'home'; editing = null; $('company').innerHTML = ''; $('companies').innerHTML = ''; $('links').innerHTML = ''; $('taxSum').innerHTML = ''; $('taxBands').innerHTML = ''; $('taxForm').reset(); $('tax').textContent = ''; taxOn = null; for (const id of ['who', 'face', 'meName', 'meEmail']) $(id).textContent = '';
  $('pasteText').value = ''; $('pasteInfo').innerHTML = '';
  $('rowForm').reset(); $('setForm').reset(); $('bonusForm').reset();
  for (const id of ['sIn', 'sAvg', 'sTotal']) $(id).textContent = '–';
  if (!u) { gate('Sign in to open your page. Each account only sees its own figures.', true, false); return; }
  gate('Loading…', false, false);
  ref = doc(db, 'userGrowingUp', u.uid);
  // Offline, Firestore answers "no such document" from its empty memory. Showing that would look like every year was lost,
  // so wait for the server. includeMetadataChanges: without it, a new account's real "nothing yet" answer never arrives.
  unsub = onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
    if (!snap.exists() && snap.metadata.fromCache) { gate('You\'re offline. Your figures are safe in your account and will show once you\'re connected.', false, false); return; }
    data = snap.exists() ? snap.data() : {};
    const name = u.displayName || u.email || 'Your account';
    $('who').textContent = $('meName').textContent = name;
    $('face').textContent = [...name][0].toUpperCase();
    // The sign-in is shared with the other apps here, and a LINE account has no email.
    $('meEmail').textContent = u.email || 'No email on this account';
    $('gate').classList.add('hidden'); $('app').classList.remove('hidden');
    render();
  }, (err) => gate('Could not load your data: ' + (err.code || err.message), false, true));
});
