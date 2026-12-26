// Growing up: a private, sign-in-only version of the owner's spreadsheet. One row per year.
// Data: Firestore userGrowingUp/{uid} = { years: { "2020": {...typed fields} }, birthYear, currency, rate, updatedAt }.
// Only the signed-in person can read their doc: the rule excludes admins too. Nothing is kept in localStorage, so
// signing out on a shared computer leaves no salary figures behind.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js';
import { getFirestore, doc, onSnapshot, setDoc, updateDoc, deleteField, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js';
import { num, compute, averageGrowth, parseSheet } from './calc.js?v=dev';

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
const thisYear = () => new Date().getFullYear();

let ref = null, unsub = null, data = {}, editing = null, parsed = null;
let sort = { key: 'year', dir: 1 };
const currency = () => data.currency || 'THB';
const rowsNow = () => compute(data.years, data);

// key, title, kind (t = text, m = money, p = percent, n = plain number)
const COLS = [
  ['year', 'Year', 'n'], ['position', 'Position', 't'], ['base', 'Base', 'm'], ['usd', 'USD/Year', 'm'], ['incentive', 'Incentive', 'm'],
  ['baseGrowth', 'B.Growth %', 'p'], ['monthly', 'Monthly', 'm'], ['bonusMonths', 'Bonus(M)', 'n'], ['aSalary', 'A.Salary', 'm'],
  ['aIn', 'A.In', 'm'], ['growth', 'Growth %', 'p'], ['age', 'Age', 'n'], ['company', 'Company', 't'], ['note', 'Note', 't'],
];

function cell(r, [k, , kind]) {
  const v = r[k];
  if (k === 'year') return `<th scope="row"><button type="button" aria-label="Edit ${v}">${v}</button></th>`;
  if (kind === 't') return `<td class="t" title="${esc(v)}">${esc(v)}</td>`;
  if (kind === 'p') return `<td class="${v > 0 ? 'up' : v < 0 ? 'down' : ''}">${pct(v)}</td>`;
  return `<td>${kind === 'm' ? money(v) : v ?? '–'}</td>`;
}

function render() {
  const all = rowsNow(), now = thisYear();
  const companies = [...new Set(all.map((r) => r.company).filter(Boolean))];
  const picked = companies.includes($('company').value) ? $('company').value : '';
  $('company').innerHTML = '<option value="">All companies</option>' + companies.map((c) => `<option>${esc(c)}</option>`).join('');
  $('company').value = picked;
  $('company').classList.toggle('hidden', companies.length < 2);
  $('companies').innerHTML = companies.map((c) => `<option value="${esc(c)}">`).join('');

  // Years ahead are plans: they stay out of the "latest", average and total figures.
  const past = all.filter((r) => r.year <= now && r.aIn !== null), last = past[past.length - 1];
  $('sIn').textContent = last ? money(last.aIn) : '–';
  $('sInLabel').textContent = last ? `Income in ${last.year}, ${currency()}` : 'Latest yearly income';
  $('sUsd').textContent = last && last.usd !== null ? '$' + money(last.usd) : '–';
  $('sAvg').textContent = pct(averageGrowth(past));
  $('sTotal').textContent = past.length ? money(past.reduce((s, r) => s + r.aIn, 0)) : '–';

  if (!all.length) {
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
  $('sheet').innerHTML = `<table><thead><tr>${COLS.map(([k, name, kind]) => {
    const on = sort.key === k;
    return `<th scope="col" class="${kind === 't' ? 't' : ''}"${on ? ` aria-sort="${sort.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" data-sort="${k}">${name}${on ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  }).join('')}</tr></thead><tbody>${rows.map((r) => `<tr data-year="${r.year}" class="${r.mark ? 'mark' : r.year > now ? 'future' : ''}">${COLS.map((c) => cell(r, c)).join('')}</tr>`).join('')}</tbody></table>`;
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
  const from = year ? data.years[year] : latest ? { ...data.years[latest], bonusMonths: null, rate: null, note: '', mark: false } : {};
  for (const k of ['company', 'position', 'base', 'incentive', 'bonusMonths', 'rate', 'note']) rowForm[k].value = from[k] ?? '';
  rowForm.mark.checked = !!from.mark;
  rowForm.year.value = year || (latest ? latest + 1 : thisYear());
  rowForm.year.readOnly = !!year;
  rowForm.rate.placeholder = data.rate ? `${data.rate} (from Settings)` : '';
  $('rateLabel').textContent = `1 USD that year, in ${currency()}`;
  $('rowTitle').textContent = year ? `Edit ${year}` : 'Add a year';
  $('del').classList.toggle('hidden', !year);
  $('rowErr').textContent = '';
  $('rowDlg').showModal();
}
$('rowForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const year = rowForm.year.value.trim();
  const fail = (text, el) => { $('rowErr').textContent = text; el.focus(); };
  if (!/^(19|20)\d\d$/.test(year)) return fail('Enter a year such as 2020.', rowForm.year);
  if (!editing && data.years?.[year]) return fail(`${year} is already in the table. Click it there to edit it.`, rowForm.year);
  const row = { company: rowForm.company.value.trim(), position: rowForm.position.value.trim(), note: rowForm.note.value.trim(), mark: rowForm.mark.checked };
  for (const [k, name] of [['base', 'Base'], ['incentive', 'Incentive'], ['bonusMonths', 'Bonus'], ['rate', 'The exchange rate']]) {
    const text = rowForm[k].value.trim(), v = num(text);
    if (text && (v === null || v < 0)) return fail(`${name} must be a number.`, rowForm[k]);
    if (k === 'rate' && v === 0) return fail('The exchange rate must be above 0.', rowForm[k]);
    row[k] = v;
  }
  if (row.base === null && (row.incentive || row.bonusMonths)) return fail('Enter the base too: income is worked out from it.', rowForm.base);
  $('rowDlg').close();
  // merge writes this year only, so another open device can't be overwritten with an old copy of the rest.
  save(() => setDoc(ref, { years: { [year]: row }, updatedAt: serverTimestamp() }, { merge: true }));
});
$('del').addEventListener('click', () => {
  const year = editing;
  if (!confirm(`Delete ${year}? This can't be undone.`)) return;
  $('rowDlg').close();
  save(() => updateDoc(ref, { [`years.${year}`]: deleteField(), updatedAt: serverTimestamp() }));
});

// ---------- settings ----------
const setForm = $('setForm').elements;
$('settings').addEventListener('click', () => {
  setForm.birthYear.value = data.birthYear ?? ''; setForm.currency.value = currency(); setForm.rate.value = data.rate ?? '';
  $('setErr').textContent = ''; $('setDlg').showModal();
});
$('setForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const by = setForm.birthYear.value.trim(), cur = setForm.currency.value.trim().toUpperCase(), rt = setForm.rate.value.trim();
  const fail = (text, el) => { $('setErr').textContent = text; el.focus(); };
  if (by && !(/^(19|20)\d\d$/.test(by) && Number(by) <= thisYear())) return fail('Enter a birth year such as 1990.', setForm.birthYear);
  if (!/^[A-Z]{3}$/.test(cur)) return fail('Currency is three letters, such as THB.', setForm.currency);
  if (rt && !(num(rt) > 0)) return fail('The exchange rate must be a number above 0.', setForm.rate);
  $('setDlg').close();
  save(() => setDoc(ref, { birthYear: by ? Number(by) : null, currency: cur, rate: rt ? num(rt) : null, updatedAt: serverTimestamp() }, { merge: true }));
});

// ---------- paste from Excel ----------
function openPaste() { $('pasteText').value = ''; readPaste(); $('pasteDlg').showModal(); }
function readPaste() {
  const text = $('pasteText').value;
  parsed = text.trim() ? parseSheet(text) : null;
  const ok = parsed && !parsed.error;
  $('pasteGo').disabled = !ok;
  if (!ok) { $('pasteInfo').innerHTML = parsed ? `<p class="err">${esc(parsed.error)}</p>` : ''; return; }
  const ys = Object.keys(parsed.years), replaced = ys.filter((y) => data.years?.[y]);
  const lines = [`<p><b>${ys.length} ${ys.length === 1 ? 'year' : 'years'} found:</b> ${ys.join(', ')}</p>`];
  if (replaced.length) lines.push(`<p>Replaces what you have for ${replaced.join(', ')}.</p>`);
  if (parsed.birthYear && !data.birthYear) lines.push(`<p>Birth year ${parsed.birthYear}, from the Age column.</p>`);
  for (const d of parsed.differs) lines.push(`<p class="err">${d.name} is calculated differently in your sheet. In ${d.years[0]} it says ${money(d.theirs)}; here it will be ${money(d.ours)}.${d.years.length > 1 ? ` ${d.years.length} years differ.` : ''}</p>`);
  $('pasteInfo').innerHTML = lines.join('');
}
$('pasteText').addEventListener('input', readPaste);
$('pasteForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!parsed || parsed.error) return;
  // The sheet has no rate or green mark to copy: keep the ones already set here.
  const years = Object.fromEntries(Object.entries(parsed.years).map(([y, r]) => [y, { ...r, rate: data.years?.[y]?.rate ?? null, mark: !!data.years?.[y]?.mark }]));
  const patch = { years, updatedAt: serverTimestamp() };
  if (parsed.birthYear && !data.birthYear) patch.birthYear = parsed.birthYear;
  $('pasteDlg').close();
  save(() => setDoc(ref, patch, { merge: true }));
});

// ---------- page ----------
$('add').addEventListener('click', () => openRow(null));
$('paste').addEventListener('click', openPaste);
$('company').addEventListener('change', render);
$('sheet').addEventListener('click', (e) => {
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
function gate(text, showIn, showOut) {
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
  $('sheet').innerHTML = ''; $('company').innerHTML = ''; $('companies').innerHTML = ''; $('who').textContent = ''; $('pasteText').value = ''; $('pasteInfo').innerHTML = '';
  $('rowForm').reset(); $('setForm').reset();
  for (const id of ['sIn', 'sUsd', 'sAvg', 'sTotal']) $(id).textContent = '–';
  if (!u) { gate('Sign in to open your page. Each account only sees its own figures.', true, false); return; }
  gate('Loading…', false, false);
  ref = doc(db, 'userGrowingUp', u.uid);
  unsub = onSnapshot(ref, (snap) => {
    data = snap.exists() ? snap.data() : {};
    $('who').textContent = u.displayName || u.email || '';
    $('gate').classList.add('hidden'); $('app').classList.remove('hidden');
    render();
  }, (err) => gate('Could not load your data: ' + (err.code || err.message), false, true));
});
