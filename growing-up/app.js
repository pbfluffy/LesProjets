// Growing up: a private, sign-in-only version of the owner's spreadsheet. One row per year.
// Data: Firestore userGrowingUp/{uid} = { years: { "2020": {...typed fields} }, bonuses: { id: {...} },
// birthYear, currency, rate, hours, links: { company: LinkedIn address },
// deductions: { the names in GROUPS below }, updatedAt }.
// Only the signed-in person can read their doc: the rule excludes admins too. No figure is kept in localStorage, so
// signing out on a shared computer leaves none behind; only the "hide amounts" choice is, because it's per device.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js';
import { getFirestore, doc, onSnapshot, setDoc, updateDoc, deleteField, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js';
import { num, compute, computeBonuses, bonusMonthsByYear, convert, averageGrowth, parseSheet, linkedIn, thaiTax, savedDeductions, ownDeductions } from './calc.js?v=dev';
import { tx, language, setLanguage } from './lang.js?v=dev';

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
// Texts that stay on screen: remembered, so they change with the language too.
const said = new Map();
const say = (el, text, ...args) => { said.set(el, [text, ...args]); el.textContent = text && tx(text, ...args); };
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
  if (to !== currency() && !liveRate(to) && !(to === 'USD' && data.rate)) {
    if (to === 'USD') msg("Couldn't get today's {0} rate. Enter one in Settings.", true, to); else msg("Couldn't get today's {0} rate. Try again later.", true, to);
  }
  render();
}

// key, title, kind (t = text, m = money, w = hourly pay, p = percent, d = up to 2 decimals, n = plain number)
const COLS = [
  ['year', 'Year', 'n'], ['position', 'Position', 't'], ['base', 'Base', 'm'], ['wage', 'Wage/H', 'w'], ['incentive', 'Incentive', 'm'],
  ['baseGrowth', 'Base Growth %', 'p'], ['monthly', 'Monthly', 'm'], ['h1', 'Bonus H1', 'm'], ['h2', 'Bonus H2', 'm'], ['bonusMonths', 'Bonus(M)', 'd'], ['aSalary', 'Average Salary', 'm'],
  ['aIn', 'Average In', 'm'], ['growth', 'Growth %', 'p'], ['age', 'Age', 'n'], ['company', 'Company', 't'], ['note', 'Note', 't'],
];

/** Company name, as a link once its LinkedIn page is in Settings. Checked again here, so only a LinkedIn address becomes a link. */
const linkOf = (name) => (Object.hasOwn(data.links || {}, name) ? linkedIn(data.links[name]) : null);
function company(name) {
  const url = linkOf(name);
  return url ? `<a class="li" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(tx('Open {0} on LinkedIn', name))}">${esc(name)}</a>` : esc(name);
}

// "Hide details" leaves these out of the table and the cards. Every figure is still worked out from them.
const DETAILS = ['wage', 'incentive', 'h1', 'h2', 'bonusMonths'], LESS = 'growingup_less';
let less = false, taxOn = null;
// The deductions typed in the tax window, by the group they're shown in.
const GROUPS = { family: ['spouse', 'kids', 'kids2', 'parents'], insurance: ['social', 'life', 'health', 'parentHealth'], funds: ['fund', 'pension', 'rmf', 'esg'], more: ['home', 'give', 'give2', 'other'] };
const OWN = Object.values(GROUPS).flat();
try { less = localStorage.getItem(LESS) === '1'; } catch { /* storage blocked: all columns show */ }
const cols = () => (less ? COLS.filter(([k]) => !DETAILS.includes(k)) : COLS);

const updown = (v) => (v > 0 ? 'up' : v < 0 ? 'down' : '');
function cell(r, [k, , kind]) {
  const v = r[k];
  if (k === 'year') return `<th scope="row"><button type="button" aria-label="${tx('Edit {0}', v)}">${v}</button></th>`;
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
  $('fxNote').textContent = to === currency() || !general ? '' : `1 ${to} = ${dec(general)} ${currency()} (${typed ? tx('from Settings') : tx("today's rate")}${usd ? '' : tx(', used for every year')})${own ? tx(', except years with their own rate') : ''}. ${tx('Growth stays based on {0}.', currency())}`;
}

function render() {
  document.documentElement.classList.toggle('hide', hidden);
  renderSwitch();
  if (editing) renderRowBonuses();
  const all = rowsNow(), now = thisYear();
  const companies = [...new Set(all.map((r) => r.company).filter(Boolean))];
  const picked = companies.includes($('company').value) ? $('company').value : '';
  $('company').innerHTML = `<option value="">${tx('All companies')}</option>` + companies.map((c) => `<option>${esc(c)}</option>`).join('');
  $('company').value = picked;
  $('company').classList.toggle('hidden', companies.length < 2);
  $('companies').innerHTML = companies.map((c) => `<option value="${esc(c)}">`).join('');

  // Years ahead are plans: they stay out of the "latest", average and total figures.
  const earned = (r) => r.year <= now && r.aIn !== null;
  const past = all.filter(earned), last = past[past.length - 1], home = compute(data.years, data).filter(earned);
  $('sIn').textContent = last ? amount(last.aIn) : '–';
  const shown = shownIn();
  $('sInLabel').textContent = last ? tx('Income in {0}, {1}', last.year, shown) : tx('Latest yearly income');
  // Thai tax only fits amounts kept in baht. It is worked out in baht whichever currency is shown.
  const paid = currency() === 'THB' ? home[home.length - 1] : null;
  taxOn = paid ? { year: paid.year, ...thaiTax(paid.aIn, ownDeductions(paid.aIn, data.deductions).total) } : null;
  $('tax').classList.toggle('hidden', !taxOn);
  // The percentage gives the income away, so it hides with the amounts.
  $('tax').textContent = taxOn ? tx('Tax about {0} ›', hidden ? '••••' : taxOn.percent.toFixed(1) + '%') : '';
  $('sTotalLabel').textContent = tx('Total earned so far, {0}', shown);
  $('sAvg').textContent = pct(averageGrowth(home));
  $('sTotal').textContent = past.length ? amount(past.reduce((s, r) => s + r.aIn, 0)) : '–';

  if (!all.length) {
    $('cards').innerHTML = '';
    $('sheet').innerHTML = `<div class="empty"><p>${tx('No years yet. Paste your Excel sheet to bring them all in at once, or add them one by one.')}</p><div class="row"><button class="main" type="button" data-do="paste">${tx('Paste from Excel')}</button><button type="button" data-do="add">${tx('Add a year')}</button></div></div>`;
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
    return `<th scope="col" class="${kind === 't' ? 't' : ''}"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-sort="${k}">${tx(name)}${on ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  }).join('')}</tr></thead><tbody>${rows.map((r) => `<tr data-year="${r.year}" class="${tint(r.year)}">${cols().map((c) => cell(r, c)).join('')}</tr>`).join('')}</tbody></table>`;
}

/** Phone version of the table (CSS shows one or the other): newest year first, empty figures left out. */
function renderCards(rows) {
  const show = { m: amount, w: wage, d: dec, p: pct, n: String, t: esc };
  $('cards').innerHTML = [...rows].sort((a, b) => b.year - a.year).map((r) => {
    const more = cols().filter(([k]) => !['year', 'position', 'company', 'aIn', 'growth'].includes(k) && r[k] !== null && r[k] !== '')
      .map(([k, name, kind]) => `<div class="${kind === 't' ? 'wide' : ''}"><dt>${tx(name)}</dt><dd class="${kind === 'p' ? updown(r[k]) : ''}">${show[kind](r[k])}</dd></div>`).join('');
    return `<details class="card ${tint(r.year)}" data-year="${r.year}"${openCards.has(r.year) ? ' open' : ''}><summary><b>${r.year}</b><span class="sum" data-label="${tx('Average In')}">${amount(r.aIn)}</span>`
      + `<span class="job">${esc([r.position, r.company].filter(Boolean).join(' · '))}</span><span class="rise ${updown(r.growth)}">${r.growth === null ? '' : pct(r.growth)}</span></summary>`
      + `${more || linkOf(r.company) ? `<dl>${more}${linkOf(r.company) ? `<div class="wide"><dt>${tx('Company')}</dt><dd>${company(r.company)}</dd></div>` : ''}</dl>` : ''}<button type="button">${tx('Edit {0}', r.year)}</button></details>`;
  }).join('');
}

// ---------- saving ----------
function msg(text, bad, ...args) {
  say($('msg'), text, ...args); $('msg').className = bad ? 'err' : '';
  $('msg').dataset.busy = text === 'Saving…' ? '1' : ''; // update.js waits for this before it reloads
}
let saves = 0;
async function save(write) {
  const n = ++saves;
  msg('Saving…');
  try { await write(); if (n === saves) msg('Saved'); }
  catch (e) { console.warn('Save failed:', e); msg('Not saved: {0}', true, e.code || e.message); }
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
  rowForm.rate.placeholder = data.rate ? tx('{0} (from Settings)', data.rate) : tx("Today's rate");
  $('rateLabel').textContent = tx('1 USD that year, in {0}', currency());
  $('rowTitle').textContent = year ? tx('Edit {0}', year) : tx('Add a year');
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
  $('bonusHint').textContent = auto !== undefined ? tx('Bonus months are added up from the bonuses below.') : '';
}
const bonusesOf = (year) => computeBonuses(data.bonuses).filter((b) => b.year === year);
function renderRowBonuses() {
  bonusField(editing);
  $('bonusList').innerHTML = bonusesOf(editing).map((b) =>
    `<li><button type="button" data-bonus="${esc(b.id)}"><b>${esc(b.half)}</b><span>${amount(b.bonus)}</span><span>${b.ratio === null ? '' : `${dec(b.ratio)} × `}${tx('Base Salary')} ${amount(b.salary)}</span></button></li>`).join('')
    || `<li class="note">${tx('None yet.')}</li>`;
}
$('rowForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const year = rowForm.year.value.trim();
  const fail = (text, el) => { $('rowErr').textContent = text; el.focus(); };
  if (!/^(19|20)\d\d$/.test(year)) return fail(tx('Enter a year such as 2020.'), rowForm.year);
  if (!editing && data.years?.[year]) return fail(tx('{0} is already in the table. Click it there to edit it.', year), rowForm.year);
  const row = { company: rowForm.company.value.trim(), position: rowForm.position.value.trim(), note: rowForm.note.value.trim() };
  for (const [k, name] of [['base', tx('Base')], ['incentive', tx('Incentive')], ['bonusMonths', tx('Bonus')], ['rate', tx('The exchange rate')]]) {
    const text = rowForm[k].value.trim(), v = num(text);
    if (text && (v === null || v < 0)) return fail(tx('{0} must be a number.', name), rowForm[k]);
    if (k === 'rate' && v === 0) return fail(tx('The exchange rate must be above 0.'), rowForm[k]);
    row[k] = v;
  }
  // Keep the typed figure underneath: it comes back if the year's bonuses are deleted.
  if (rowForm.bonusMonths.disabled) row.bonusMonths = data.years?.[editing]?.bonusMonths ?? null;
  if (row.base === null && (row.incentive || row.bonusMonths)) return fail(tx('Enter the base too: income is worked out from it.'), rowForm.base);
  $('rowDlg').close();
  // merge writes this year only, so another open device can't be overwritten with an old copy of the rest.
  save(() => setDoc(ref, { years: { [year]: row }, updatedAt: serverTimestamp() }, { merge: true }));
});
$('del').addEventListener('click', () => {
  const year = editing, gone = bonusesOf(year);
  const ask = gone.length > 1 ? tx("Delete {0} and its {1} bonuses? This can't be undone.", year, gone.length)
    : gone.length ? tx("Delete {0} and its bonus? This can't be undone.", year) : tx("Delete {0}? This can't be undone.", year);
  if (!confirm(ask)) return;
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
  $('bonusTitle').textContent = id ? tx('Edit {0} {1} bonus', b.year, b.half) : tx('Add a bonus');
  $('delBonus').classList.toggle('hidden', !id);
  $('bonusErr').textContent = '';
  $('bonusDlg').showModal();
}
const newId = () => 'b' + crypto.randomUUID().slice(0, 12);
$('bonusForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const fail = (text, el) => { $('bonusErr').textContent = text; el.focus(); };
  const year = bonusForm.year.value.trim(), half = bonusForm.half.value.trim().toUpperCase();
  if (!/^(19|20)\d\d$/.test(year)) return fail(tx('Enter a year such as 2020.'), bonusForm.year);
  if (!half) return fail(tx('Enter the half, such as H1.'), bonusForm.half);
  const salary = num(bonusForm.salary.value), bonus = num(bonusForm.bonus.value);
  if (!(salary > 0)) return fail(tx('Base Salary must be a number above 0.'), bonusForm.salary);
  if (bonusForm.bonus.value.trim() && !(bonus >= 0 && bonus !== null)) return fail(tx('{0} must be a number.', tx('Bonus')), bonusForm.bonus);
  const id = editingBonus || newId(), n = data.bonuses?.[id]?.n ?? Date.now();
  $('bonusDlg').close();
  save(() => setDoc(ref, { bonuses: { [id]: { year: Number(year), half, salary, bonus, n } }, updatedAt: serverTimestamp() }, { merge: true }));
});
$('delBonus').addEventListener('click', () => {
  const id = editingBonus, b = data.bonuses[id];
  if (!confirm(tx("Delete the {0} {1} bonus? This can't be undone.", b.year, b.half))) return;
  $('bonusDlg').close();
  save(() => updateDoc(ref, { [`bonuses.${id}`]: deleteField(), updatedAt: serverTimestamp() }));
});

// ---------- tax ----------
const taxForm = $('taxForm').elements;
let helpOn = null; // the line whose "?" explanation is open
const typedDeductions = () => Object.fromEntries(OWN.map((k) => [k, k === 'spouse' ? (taxForm.spouse.checked ? 1 : null) : num(taxForm[k].value)]));
/** Beside each deduction: how much counts and what room is left. The limits depend on the income, so they hide with the amounts. */
function drawOwn(own, t) {
  for (const [k, { typed, counted, room }] of Object.entries(own.items)) {
    const el = $('own').querySelector(`[data-room="${k}"]`);
    if (!el) continue;
    const over = typed > counted + 0.5, people = GROUPS.family.includes(k);
    el.classList.toggle('over', over);
    el.textContent = over ? tx('Only {0} counts: the limit is reached.', amount(counted))
      : people || room === null ? (typed ? tx('Counts {0}.', amount(counted)) : '')
        : !typed ? tx('Up to {0}.', amount(room)) : room < 1 ? tx('Counts {0}. Limit reached.', amount(counted)) : tx('Counts {0}. Room left: {1}.', amount(counted), amount(room));
  }
  for (const [g, keys] of Object.entries(GROUPS)) {
    const sum = keys.reduce((s, k) => s + own.items[k].counted, 0);
    $('own').querySelector(`[data-sum="${g}"]`).textContent = sum ? amount(sum) : '–';
  }
  const saved = thaiTax(t.income).tax - t.tax, next = t.tax - thaiTax(t.income, own.total + 10000).tax;
  $('ownSaved').textContent = [saved >= 1 ? tx('Your deductions save you {0} in tax.', amount(saved)) : '',
    t.tax < 1 ? tx('No tax to pay, so more deductions would change nothing.') : tx('Each further 10,000 deducted saves about {0}.', amount(next))].filter(Boolean).join(' ');
}
/** Drawn from what is typed in the window, so the result follows each change before it is saved. */
function drawTax() {
  const own = ownDeductions(taxOn.income, typedDeductions()), t = thaiTax(taxOn.income, own.total), share = (n) => (hidden ? '••••' : n.toFixed(1) + '%');
  const line = (name, value, big, help) => `<dt${big ? ' class="big"' : ''}>${name}${help ? `<button class="q" type="button" data-help="${help[0]}" aria-expanded="${helpOn === help[0]}" aria-label="${esc(tx('What does this mean? {0}', name))}">?</button>` : ''}</dt><dd${big ? ' class="big"' : ''}>${value}</dd>`
    + (help && helpOn === help[0] ? `<dd class="help">${help[1]}</dd>` : '');
  $('taxTitle').textContent = tx('Income tax for {0}, THB', taxOn.year);
  drawOwn(own, t);
  // The band the last baht falls in. Under 1 baht is only rounding.
  const top = t.bands.findLast((b) => b.part >= 1);
  $('taxSum').innerHTML = `<dl>${line(tx('Income'), amount(t.income))}${line(tx('Expenses'), '−' + amount(t.expenses), false, ['expenses', tx('Every employee can take off half their income, up to 100,000 THB, for expenses.')])}${line(tx('Personal allowance'), '−' + amount(t.allowance), false, ['allowance', tx('A fixed 60,000 THB that every taxpayer can take off.')])}${t.other ? line(tx('Your deductions'), '−' + amount(t.other)) : ''}${line(tx('Taxable income'), amount(t.net), false, ['net', tx('Your income minus expenses, the personal allowance and your own deductions. Only this part is taxed.')])}`
    + `${line(tx('Tax for the year'), amount(t.tax), true)}${line(tx('Share of your income'), share(t.percent), true, ['share', tx('How much of your whole income goes to tax: {0} ÷ {1} = {2}. It is lower than your top rate because each rate only applies to its own part of your income.', amount(t.tax), amount(t.income), share(t.percent))])}${line(tx('Left after tax'), amount(t.income - t.tax))}${line(tx('Left per month, on average'), amount((t.income - t.tax) / 12))}</dl>`;
  $('taxBands').innerHTML = `<table><thead><tr><th scope="col">${tx('Taxable income')}</th><th scope="col">${tx('Rate')}</th><th scope="col">${tx('Your tax')}</th></tr></thead><tbody>`
    // Highlighting it would show the income range, so not while amounts are hidden.
    + t.bands.map((b) => `<tr class="${!hidden && b === top ? 'now' : ''}"><td>${b.to === Infinity ? tx('Over {0}', money(b.from)) : `${money(b.from ? b.from + 1 : 0)} – ${money(b.to)}`}</td><td>${b.rate}%</td><td>${amount(b.tax)}</td></tr>`).join('') + '</tbody></table>';
}
$('tax').addEventListener('click', () => {
  const saved = savedDeductions(data.deductions);
  for (const k of OWN) if (k === 'spouse') taxForm.spouse.checked = !!saved.spouse; else taxForm[k].value = saved[k] ?? '';
  // Groups with something in them start open.
  document.querySelectorAll('#own .group').forEach((g, i) => { g.open = Object.values(GROUPS)[i].some((k) => saved[k]); });
  $('taxErr').textContent = ''; helpOn = null; drawTax(); $('taxDlg').showModal(); $('taxDlg').scrollTop = 0;
});
$('taxForm').addEventListener('input', drawTax);
$('taxSum').addEventListener('click', (e) => {
  const key = e.target.closest('[data-help]')?.dataset.help;
  if (!key) return;
  helpOn = helpOn === key ? null : key;
  drawTax(); $('taxSum').querySelector(`[data-help="${key}"]`).focus();
});
$('taxForm').addEventListener('submit', (e) => {
  e.preventDefault();
  // The first version's two fields are emptied: savedDeductions() has moved them.
  const deductions = { insurance: null, family: null, spouse: taxForm.spouse.checked ? 1 : null };
  for (const k of OWN) {
    if (k === 'spouse') continue;
    const typed = taxForm[k].value.trim(), n = num(typed);
    if (typed && (n === null || n < 0)) { $('taxErr').textContent = tx('Deductions must be numbers, 0 or more.'); taxForm[k].closest('details').open = true; taxForm[k].focus(); return; }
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
  $('links').innerHTML = `<legend>${tx('LinkedIn pages')}</legend><p class="note">${tx("Paste a company's LinkedIn address to turn its name into a link.")}</p>`
    + linkNames.map((c, i) => `<label>${esc(c)}<input name="link${i}" type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="linkedin.com/company/…" value="${esc(linkOf(c) || '')}"></label>`).join('');
  $('setErr').textContent = ''; $('setDlg').showModal();
});
$('setForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const by = setForm.birthYear.value.trim(), cur = setForm.currency.value.trim().toUpperCase(), rt = setForm.rate.value.trim(), hr = setForm.hours.value.trim();
  const fail = (text, el) => { $('setErr').textContent = text; el.focus(); };
  if (by && !(/^(19|20)\d\d$/.test(by) && Number(by) <= thisYear())) return fail(tx('Enter a birth year such as 1990.'), setForm.birthYear);
  if (!/^[A-Z]{3}$/.test(cur)) return fail(tx('Currency is three letters, such as THB.'), setForm.currency);
  if (rt && !(num(rt) > 0)) return fail(tx('The exchange rate must be a number above 0.'), setForm.rate);
  if (hr && !(num(hr) > 0)) return fail(tx('Working hours must be a number above 0.'), setForm.hours);
  const links = {};
  for (const [i, c] of linkNames.entries()) {
    const typed = setForm[`link${i}`].value.trim(), url = linkedIn(typed);
    if (typed && !url) return fail(tx("That isn't a LinkedIn address for {0}. It should look like linkedin.com/company/name.", c), setForm[`link${i}`]);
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
  if (!ok) { $('pasteInfo').innerHTML = parsed ? `<p class="err">${esc(tx(parsed.error))}</p>` : ''; return; }
  if (parsed.bonuses) {
    const old = oldBonuses(), ys = [...new Set(old.map((b) => b.year))].sort();
    $('pasteInfo').innerHTML = `<p><b>${parsed.bonuses.length === 1 ? tx('1 bonus found:') : tx('{0} bonuses found:', parsed.bonuses.length)}</b> ${parsed.bonuses.map((b) => esc(`${b.year} ${b.half}`)).join(', ')}</p>`
      + (ys.length ? `<p>${tx('Replaces all the bonuses you have for {0}.', ys.join(', '))}</p>` : '')
      + (parsed.hours && !data.hours ? `<p>${tx('Working hours per month: {0}, from the Wage/H column.', parsed.hours)}</p>` : '')
      + differLines(dec);
    return;
  }
  const ys = Object.keys(parsed.years), replaced = ys.filter((y) => data.years?.[y]);
  const lines = [`<p><b>${ys.length === 1 ? tx('1 year found:') : tx('{0} years found:', ys.length)}</b> ${ys.join(', ')}</p>`];
  if (replaced.length) lines.push(`<p>${tx('Replaces what you have for {0}.', replaced.join(', '))}</p>`);
  if (parsed.birthYear && !data.birthYear) lines.push(`<p>${tx('Birth year {0}, from the Age column.', parsed.birthYear)}</p>`);
  $('pasteInfo').innerHTML = lines.join('') + differLines(money);
}
const differLines = (fmt) => parsed.differs.map((d) => `<p class="err">${tx('{0} is calculated differently in your sheet. In {1} it says {2}; here it will be {3}.', tx(d.name), d.years[0], fmt(d.theirs), fmt(d.ours))}${d.years.length > 1 ? ' ' + tx('{0} rows differ.', d.years.length) : ''}</p>`).join('');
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
function gate(text, showIn, showOut, ...args) {
  $('profileMenu').hidePopover();
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  $('app').classList.add('hidden'); $('gate').classList.remove('hidden');
  say($('gateMsg'), text, ...args); $('signin').classList.toggle('hidden', !showIn); $('gateOut').classList.toggle('hidden', !showOut);
}
$('signin').addEventListener('click', async () => {
  try { await signInWithPopup(auth, provider); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      try { await signInWithRedirect(auth, provider); } catch (err) { gate('Sign-in failed: {0}', true, false, err.code || err.message); }
    } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') gate('Sign-in failed: {0}', true, false, e.code || e.message);
  }
});
for (const id of ['signout', 'gateOut']) $(id).addEventListener('click', () => signOut(auth));
getRedirectResult(auth).catch((e) => console.warn('Redirect sign-in error:', e));
let who = null;
function showWho(u) {
  who = u;
  const name = u.displayName || u.email || tx('Your account');
  $('who').textContent = $('meName').textContent = name;
  $('face').textContent = [...name][0].toUpperCase();
  // The sign-in is shared with the other apps here, and a LINE account has no email.
  $('meEmail').textContent = u.email || tx('No email on this account');
}

// ---------- language ----------
const langButtons = document.querySelectorAll('[data-lang]');
const markLang = () => langButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === language())));
markLang();
langButtons.forEach((b) => b.addEventListener('click', () => {
  setLanguage(b.dataset.lang); markLang();
  for (const [el, [text, ...args]] of said) el.textContent = text && tx(text, ...args);
  if (who) { showWho(who); render(); }
}));

onAuthStateChanged(auth, (u) => {
  who = null;
  unsub?.(); unsub = null; ref = null; data = {}; parsed = null; sort = { key: 'year', dir: 1 }; saves++; msg('');
  // Clear the page as well as hiding it, so no figures stay in it after signing out.
  $('sheet').innerHTML = ''; $('cards').innerHTML = ''; openCards = new Set([thisYear()]); $('bonusList').innerHTML = ''; $('fxNote').textContent = ''; view = 'home'; editing = null; $('company').innerHTML = ''; $('companies').innerHTML = ''; $('links').innerHTML = ''; $('taxSum').innerHTML = ''; $('taxBands').innerHTML = ''; $('taxForm').reset(); $('ownSaved').textContent = ''; document.querySelectorAll('[data-room], [data-sum]').forEach((el) => { el.textContent = ''; }); $('tax').textContent = ''; taxOn = null; for (const id of ['who', 'face', 'meName', 'meEmail']) $(id).textContent = '';
  $('pasteText').value = ''; $('pasteInfo').innerHTML = '';
  $('rowForm').reset(); $('setForm').reset(); $('bonusForm').reset();
  for (const id of ['sIn', 'sAvg', 'sTotal']) $(id).textContent = '–';
  if (!u) { gate('Sign in to open your page. Each account only sees its own figures.', true, false); return; }
  gate('Loading…', false, false);
  ref = doc(db, 'userGrowingUp', u.uid);
  // Offline, Firestore answers "no such document" from its empty memory. Showing that would look like every year was lost,
  // so wait for the server. includeMetadataChanges: without it, a new account's real "nothing yet" answer never arrives.
  unsub = onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
    if (!snap.exists() && snap.metadata.fromCache) { gate("You're offline. Your figures are safe in your account and will show once you're connected.", false, false); return; }
    data = snap.exists() ? snap.data() : {};
    showWho(u);
    $('gate').classList.add('hidden'); $('app').classList.remove('hidden');
    render();
  }, (err) => gate('Could not load your data: {0}', false, true, err.code || err.message));
});
