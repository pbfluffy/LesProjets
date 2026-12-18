// Job search: private, owner-only. Started for Canada; any country works, and COUNTRIES below holds the
// per-country checklist, links and scam warnings (Canada and Singapore today; others fall back to OTHER).
// Data lives in Firestore under userJobSearch/{uid}:
//   the doc itself  = { profile, done, cv: { text, from, day }, search: { country, role, where, at, results }, updatedAt }
//   jobs/{jobId}    = one tracked application (title, company, country, stage, match, ...)
// The rule in firestore.rules lets only the site owner read or write it (the CV text is personal data).
// Search and scoring go through the Worker job-search-ai (workers/job-search-ai), which holds the Claude API key
// and also accepts only the owner's Firebase ID token.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js';
import { getFirestore, doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js';

const fb = initializeApp({
  apiKey: 'AIzaSyCDciJLEz3jOkMSVMOUjEN6_jPkSdKpU_c',
  authDomain: 'auth.pumbafluffycorgi.com',
  projectId: 'pumgoda',
  storageBucket: 'pumgoda.firebasestorage.app',
  messagingSenderId: '675478948836',
  appId: '1:675478948836:web:3ad94d736b6a677d8495f1',
});
const auth = getAuth(fb), fs = getFirestore(fb);
const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
const AI = 'https://job-search-ai.pbfluffygaming.workers.dev';

const $ = (i) => document.getElementById(i);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
const STAGES = [['saved', 'Saved'], ['applied', 'Applied'], ['interview', 'Interview'], ['offer', 'Offer'], ['closed', 'Closed']];
// Weights of the match score. The Worker asks Claude for the five parts; the total is computed here so it always
// follows these weights.
const PARTS = [['skills', 'Skills', 40], ['experience', 'Experience', 25], ['role', 'Role & level', 15], ['language', 'Language', 10], ['location', 'Location & permit', 10]];

// ---------- countries ----------
// To add a country: copy an entry, keep the shared items (CV, cover letter, LinkedIn, references, documents) and
// write its own work-permit steps, job sites and official links. `sources` is the hint given to the web search.
// The key doubles as the ISO 3166 code the search uses to localise results. Check every official fact on the
// government site before adding it.
const COMMON_SCAMS = [
  ['You\'re asked to pay', 'for a job offer, a work permit or a "guaranteed" visa. Real employers don\'t charge you for these.'],
  ['The interview is only by chat', '(WhatsApp, Telegram) and the offer comes in days.'],
  ['They ask early for your passport or bank details,', 'before a signed offer from a company you\'ve verified.'],
  ['The recruiter\'s email is a free address', '(Gmail, Outlook) for a large company, or the company has no real website.'],
  ['Someone promises a visa or residence.', 'Only the country\'s immigration authority decides that.'],
];
const c = (k, n, d) => [k, n, d];
const CV = (d) => c('cvfmt', 'Local-format CV', d);
const COVER = c('cover', 'Cover letter template', 'A short base letter you adapt for each job.');
const LINKEDIN = c('linkedin', 'LinkedIn profile updated', 'Headline with your target role, location set to your target city, "Open to work" turned on.');
const REFS = c('refs', '2–3 references ready', 'People who agreed to be contacted, with current email and phone.');
const DOCS = c('docs', 'Documents scanned', 'Passport, diplomas, transcripts and work letters as PDFs, ready to send.');
const COUNTRIES = {
  CA: {
    name: 'Canada',
    sources: 'the employer\'s own careers page, Job Bank (jobbank.gc.ca), Indeed or LinkedIn',
    permit: 'Prefer employers who can support a work permit (LMIA)',
    checks: [
      CV('One or two pages, no photo, age or marital status. Results with numbers, not duties.'),
      c('cover', 'Cover letter template', 'A short base letter you adapt for each job. A French version if you target Québec.'),
      LINKEDIN,
      c('noc', 'Know your NOC code', 'The National Occupational Classification code for your job. Immigration programs and Job Bank use it.'),
      c('lang', 'Language test booked or done', 'IELTS General or CELPIP for English, TEF Canada or TCF Canada for French. Results are valid for 2 years.'),
      c('eca', 'Credential assessment (ECA)', 'Needed for Express Entry if your degree is from outside Canada. Takes several weeks.'),
      c('path', 'Immigration route chosen', 'Express Entry, a provincial program, Québec programs or an employer-supported work permit. Check on canada.ca.'),
      c('jobbank', 'Job Bank account', 'The government job site. You can filter for employers who can hire people from outside Canada.'),
      REFS, DOCS,
    ],
    links: [
      ['https://www.jobbank.gc.ca', 'Job Bank', 'Government of Canada job site'],
      ['https://ca.indeed.com', 'Indeed Canada', 'Large general job board'],
      ['https://www.linkedin.com/jobs', 'LinkedIn Jobs', 'Jobs and recruiters'],
      ['https://www.quebec.ca/en/employment', 'Québec employment', 'Jobs and programs in Québec'],
      ['https://www.canada.ca/en/services/immigration-citizenship.html', 'Immigration (IRCC)', 'Official work permits and immigration'],
      ['https://noc.esdc.gc.ca', 'NOC search', 'Find your occupation code'],
      ['https://antifraudcentre-centreantifraude.ca', 'Canadian Anti-Fraud Centre', 'Check or report a suspected scam'],
    ],
    scams: [['Someone sells you an LMIA.', 'The LMIA is the employer\'s permit to hire you; buying one is illegal.']],
  },
  SG: {
    name: 'Singapore',
    sources: 'the employer\'s own careers page, MyCareersFuture (mycareersfuture.gov.sg), JobStreet or LinkedIn',
    permit: 'Prefer employers who can sponsor an Employment Pass or S Pass',
    checks: [
      CV('One or two pages with results in numbers. Recruiters often ask for nationality, notice period and expected salary: have them ready.'),
      COVER, LINKEDIN,
      c('pass', 'Know which pass fits', 'Employment Pass (EP) for professionals and managers, S Pass for mid-skilled staff. The employer applies, not you. Check on mom.gov.sg.'),
      c('compass', 'Check the EP points (COMPASS)', 'EP applications are scored under COMPASS. MOM has a self-assessment tool to see where you stand.'),
      c('salary', 'Know the qualifying salary', 'EP and S Pass have minimum salaries that depend on age and sector and change over time. Check the current figures on mom.gov.sg.'),
      c('mcf', 'MyCareersFuture account', 'The government job portal, where many employers advertise roles before hiring someone on an EP.'),
      c('quals', 'Degree certificates ready', 'MOM can check qualifications: have certificates and transcripts scanned.'),
      REFS, DOCS,
    ],
    links: [
      ['https://www.mycareersfuture.gov.sg', 'MyCareersFuture', 'Government of Singapore job portal'],
      ['https://www.jobstreet.com.sg', 'JobStreet', 'Large general job board'],
      ['https://www.linkedin.com/jobs', 'LinkedIn Jobs', 'Jobs and recruiters'],
      ['https://www.mom.gov.sg/passes-and-permits', 'Ministry of Manpower', 'Official work passes'],
      ['https://www.scamalert.sg', 'ScamAlert', 'Check or report a suspected scam'],
    ],
    scams: [['Someone offers to "buy" you a work pass.', 'Only the employer applies to MOM; nobody can sell one.']],
  },
  OTHER: {
    name: '',
    sources: 'the employer\'s own careers page, the country\'s government job portal, Indeed or LinkedIn',
    permit: 'Prefer employers who can sponsor a work permit or visa',
    checks: [
      CV('Check the local CV conventions: length, photo or not, which personal details to leave out.'),
      COVER, LINKEDIN,
      c('permit', 'Know the work visa route', 'Who applies (you or the employer), minimum salary, and how long it takes. Check the government immigration site.'),
      c('lang', 'Language proof ready', 'A recent language test result if jobs or the visa ask for one.'),
      REFS, DOCS,
    ],
    links: [
      ['https://www.linkedin.com/jobs', 'LinkedIn Jobs', 'Jobs and recruiters'],
      ['https://www.indeed.com/worldwide', 'Indeed worldwide', 'Pick the country\'s Indeed site'],
    ],
    scams: [],
  },
};
const KNOWN = ['CA', 'SG'];
const countryOf = (code, other) => {
  if (!COUNTRIES[code]) code = 'CA';
  return { code, ...COUNTRIES[code], name: code === 'OTHER' ? String(other || '').trim() : COUNTRIES[code].name };
};
const options = KNOWN.map((k) => `<option value="${k}">${COUNTRIES[k].name}</option>`).join('') + '<option value="OTHER">Another country…</option>';
$('fCountry').innerHTML = options; $('pCountry').innerHTML = options;
$('countryList').innerHTML = KNOWN.map((k) => `<option value="${COUNTRIES[k].name}">`).join('');
$('jStage').innerHTML = STAGES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');

let user = null, root = null, jobsCol = null, unsubs = [];
let jobs = [], data = {}, editing = null, dlgMatch = null, busy = false, filledSearch = false;
const prof = () => data.profile || {};
const cv = () => data.cv || {};
const search = () => data.search || {};
const home = () => countryOf(prof().country || 'CA', prof().countryOther);

const msg = (s, err) => { const m = $('msg'); m.textContent = s; m.className = err ? 'err' : ''; };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtDate = (s) => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
const band = (s) => (s >= 75 ? 'hi' : s >= 55 ? 'mid' : 'lo');
const bandName = (s) => (s >= 75 ? 'Strong match' : s >= 55 ? 'Partial match' : 'Weak match');
const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const list = (a) => (Array.isArray(a) ? a.slice(0, 6).map((x) => String(x).slice(0, 240)) : []);
const save = (patch) => setDoc(root, { ...patch, updatedAt: serverTimestamp() }, { merge: true });

// ---------- Worker calls (owner's Firebase ID token proves who is asking) ----------
async function ai(path, body) {
  const token = await user.getIdToken();
  const r = await fetch(AI + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || 'HTTP ' + r.status);
  return out;
}
function cleanMatch(m) {
  if (!m || typeof m !== 'object') return null;
  const b = {}; for (const [k] of PARTS) b[k] = clamp(m.breakdown?.[k]);
  const score = Math.round(PARTS.reduce((s, [k, , w]) => s + b[k] * w / 100, 0));
  return { score, breakdown: b, summary: String(m.summary || '').slice(0, 300), matched: list(m.matched), gaps: list(m.gaps), tips: list(m.tips), at: Date.now() };
}
const scoreJobs = (country, items) => ai('/score', { country, cv: cv().text, profile: prof(), jobs: items });
function needCV(el) { if ((cv().text || '').length < 200) { el.textContent = 'Add your CV first (CV section).'; return true; } return false; }

// ---------- rendering ----------
function howHTML(m, open) {
  if (!m) return '';
  const b = m.breakdown || {};
  return `<details class="how"${open ? ' open' : ''}><summary>How this score was worked out</summary>
  <div class="bars">${PARTS.map(([k, n, w]) => { const v = clamp(b[k]); return `<div class="bar"><span>${n} <small class="note">(${w}%)</small></span><i><em style="width:${v}%"></em></i><span>${v}%</span></div>`; }).join('')}</div>
  ${m.summary ? `<p>${esc(m.summary)}</p>` : ''}
  <div class="why">
   <div><h4>What matches</h4><ul>${list(m.matched).map((x) => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul></div>
   <div><h4>What's missing</h4><ul>${list(m.gaps).map((x) => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul></div>
   <div><h4>Improve your chances</h4><ul>${list(m.tips).map((x) => `<li>${esc(x)}</li>`).join('') || '<li>—</li>'}</ul></div>
  </div></details>`;
}
const pctHTML = (s) => `<div class="pct ${band(s)}"><b>${s}%</b><span>${bandName(s)}</span></div>`;
const scoreTag = (m) => (m ? `<span class="tag s-${band(m.score)}">${m.score}% match</span>` : '');

// Checklist ticks are kept per country (key "CA_noc"), so switching country doesn't mix them up.
// "Another country" items are shared by every other country.
const ckKey = (k) => home().code + '_' + k;
function stats() {
  const cnt = (k) => jobs.filter((j) => j.stage === k).length;
  $('sTotal').textContent = jobs.length;
  $('sApplied').textContent = jobs.filter((j) => j.stage !== 'saved').length;
  $('sInt').textContent = cnt('interview');
  const all = [...jobs.map((j) => j.match?.score), ...(search().results || []).map((r) => r.match?.score)].filter((n) => typeof n === 'number');
  $('sBest').textContent = all.length ? Math.max(...all) + '%' : '–';
  const checks = home().checks;
  const done = checks.filter(([k]) => data.done?.[ckKey(k)]).length;
  const pct = Math.round(done / checks.length * 100);
  $('sReady').textContent = pct + '%'; $('progBar').style.width = pct + '%';
}
function countryPanels() {
  const h = home(), name = h.name || 'your target country';
  $('ckTitle').textContent = 'Readiness checklist: ' + name;
  $('ckSub').textContent = `The usual steps for job hunting in ${name} from abroad. Skip the ones that don't apply to you.`;
  $('checks').innerHTML = h.checks.map(([k, n, d]) => `<li><label><input type="checkbox" data-ck="${k}" ${data.done?.[ckKey(k)] ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label></li>`).join('');
  $('linksTitle').textContent = 'Where to look' + (h.name ? ' in ' + h.name : '');
  $('links').innerHTML = h.links.map(([u, n, d]) => `<a href="${u}" target="_blank" rel="noopener">${n}<small>${d}</small></a>`).join('');
  $('scams').innerHTML = [...h.scams, ...COMMON_SCAMS].map(([b, t]) => `<li><b>${b}</b> ${t}</li>`).join('');
  stats();
}
const searchCountry = () => countryOf($('fCountry').value, $('fOther').value);
function syncCountryFields() {
  $('fOtherWrap').classList.toggle('hidden', $('fCountry').value !== 'OTHER');
  $('pOtherWrap').classList.toggle('hidden', $('pCountry').value !== 'OTHER');
  $('fPermitText').textContent = searchCountry().permit;
  $('agOtherWrap').classList.toggle('hidden', $('agCountry').value !== 'OTHER');
  $('agPermitText').textContent = countryOf($('agCountry').value).permit;
}
$('fCountry').addEventListener('change', syncCountryFields);
$('pCountry').addEventListener('change', syncCountryFields);

function cvBar() {
  const t = cv().text || '', ok = t.trim().length > 200;
  $('cvbar').className = 'cvbar ' + (ok ? 'ok' : 'no');
  $('cvState').textContent = ok ? 'CV ready for matching' : 'No CV yet';
  $('cvSub').textContent = ok ? `${cv().from || 'Pasted text'} · ${Math.round(t.length / 1000)}k characters${cv().day ? ' · ' + fmtDate(cv().day) : ''}` : 'Add your CV below. Every job is scored against it.';
  if (document.activeElement !== $('cvText')) $('cvText').value = t;
}
function results() {
  const s = search(), rs = (s.results || []).slice().sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1));
  if (!rs.length) { $('results').innerHTML = s.at ? '<div class="empty">No postings found. Try a broader role, or leave the city empty.</div>' : ''; $('srcs').textContent = ''; stats(); return; }
  const saved = new Set(jobs.map((j) => (j.url || '') + '|' + j.title));
  $('results').innerHTML = rs.map((r, i) => {
    const sc = r.match?.score, u = safeUrl(r.url), isSaved = saved.has((r.url || '') + '|' + r.title);
    return `<article class="res${i === 0 && sc >= 75 ? ' top' : ''}">${typeof sc === 'number' ? pctHTML(sc) : '<div class="pct lo"><b>…</b><span>Not scored</span></div>'}
    <div><h3>${esc(r.title)}</h3><div class="note">${esc([r.company, r.location].filter(Boolean).join(' · '))}${r.posted ? ' · ' + esc(r.posted) : ''}</div>
    <div class="tags">${r.permit === 'yes' ? '<span class="tag hot">May sponsor a work permit</span>' : ''}${r.salary ? `<span class="tag">${esc(r.salary)}</span>` : ''}</div>
    ${r.summary ? `<p>${esc(r.summary)}</p>` : ''}
    <div class="row">${u ? `<a class="btn small" href="${esc(u)}" target="_blank" rel="noopener">Open posting</a>` : ''}<button class="small" data-save="${esc(r.rid)}" ${isSaved ? 'disabled' : ''}>${isSaved ? 'Saved' : 'Save to board'}</button></div>
    ${howHTML(r.match, i === 0)}</div></article>`;
  }).join('');
  const when = s.at ? new Date(s.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  $('srcs').textContent = `Searched ${when} for "${s.role || ''}" in ${[s.where, s.country].filter(Boolean).join(', ')}. Scores compare the posting summary with your CV. For a closer check, save the job and paste its full description.`;
  stats();
}
function board() {
  const q = $('q').value.trim().toLowerCase();
  const lst = jobs.filter((j) => !q || [j.title, j.company, j.city, j.country, j.notes].join(' ').toLowerCase().includes(q));
  $('welcome').classList.toggle('hidden', jobs.length > 0);
  const now = today();
  $('board').innerHTML = STAGES.map(([k, n], si) => {
    const items = lst.filter((j) => j.stage === k).sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1));
    return `<div class="col"><h3>${n}<span>${items.length}</span></h3>${items.map((j) => {
      const late = j.date && j.date < now && k !== 'closed' && k !== 'offer', u = safeUrl(j.url);
      return `<div class="card"><h3>${esc(j.title)}</h3><div class="co">${esc([j.company, j.city, (j.city || '').includes(j.country) ? '' : j.country].filter(Boolean).join(' · '))}</div>
      <div class="tags">${scoreTag(j.match)}${j.visa === 'yes' ? '<span class="tag hot">Sponsors permit</span>' : j.visa === 'no' ? '<span class="tag">Must have permit</span>' : ''}${j.salary ? `<span class="tag">${esc(j.salary)}</span>` : ''}${j.date ? `<span class="tag${late ? ' hot' : ''}">${late ? 'Past ' : ''}${esc(fmtDate(j.date))}</span>` : ''}</div>
      <div class="row">${si > 0 ? `<button class="small" data-mv="${esc(j.id)}" data-to="${STAGES[si - 1][0]}" aria-label="Move back to ${STAGES[si - 1][1]}">←</button>` : ''}${si < 4 ? `<button class="small" data-mv="${esc(j.id)}" data-to="${STAGES[si + 1][0]}" aria-label="Move to ${STAGES[si + 1][1]}">→</button>` : ''}<button class="small" data-ed="${esc(j.id)}">Open</button>${u ? `<a class="btn small" href="${esc(u)}" target="_blank" rel="noopener">Posting</a>` : ''}</div></div>`;
    }).join('') || '<div class="empty">Nothing here.</div>'}</div>`;
  }).join('');
  stats();
}
const PF = { pCountry: 'country', pOther: 'countryOther', pRoles: 'roles', pCities: 'cities', pStatus: 'status', pYears: 'years', pLangs: 'langs', pSalary: 'salary', pStart: 'start', pSkills: 'skills' };
function fillProfile() {
  const p = prof();
  for (const [i, k] of Object.entries(PF)) if (document.activeElement !== $(i)) $(i).value = p[k] || (k === 'country' ? 'CA' : '');
  // The search form starts from the profile once per visit; after that it's the owner's to change.
  if (!filledSearch) {
    filledSearch = true;
    $('fCountry').value = COUNTRIES[p.country] ? p.country : 'CA'; $('fOther').value = p.countryOther || '';
    if (p.roles) $('fRole').value = p.roles.split(',')[0].trim();
    if (/sponsored|one employer|Not sure/.test(p.status || '')) $('fPermit').checked = $('agPermit').checked = true;
    // The agent's search fields start from the profile too.
    $('agCountry').value = $('fCountry').value; $('agOther').value = $('fOther').value;
  }
  syncCountryFields();
}

// ---------- CV text (read in the browser; the file is never uploaded) ----------
// pdf.js is loaded on demand. Its worker script is loaded as a plain script, so pdf.js runs on the main thread:
// a Worker from the CDN's origin would be cross-origin. A CV is a page or two, so that's fast enough.
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
const addScript = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load the PDF reader')); document.head.appendChild(s); });
async function pdfText(buf) {
  if (!window.pdfjsLib) { await addScript(PDFJS + 'pdf.min.js'); await addScript(PDFJS + 'pdf.worker.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }
  const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  let out = '';
  for (let p = 1; p <= Math.min(pdf.numPages, 12); p++) { const tc = await (await pdf.getPage(p)).getTextContent(); out += tc.items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n'; }
  return out.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
async function setCV(text, from) {
  text = text.slice(0, 60000);
  if (text.length < 200) throw new Error('Only ' + text.length + ' characters could be read. If it is a scanned PDF, paste the text instead.');
  await save({ cv: { text, from, day: today() } });
  syncAgent();
}
$('readCv').onclick = async () => {
  const f = $('file').files[0], um = $('upMsg');
  if (!f) { um.textContent = 'Choose a file first.'; return; }
  um.textContent = 'Reading ' + f.name + '…'; $('readCv').disabled = true;
  try {
    const text = /pdf/.test(f.type) || /\.pdf$/i.test(f.name) ? await pdfText(await f.arrayBuffer()) : (await f.text()).trim();
    await setCV(text, f.name); um.textContent = 'Done. Matching now uses ' + f.name + '.'; $('file').value = '';
  } catch (err) { um.textContent = 'Could not read it: ' + err.message; }
  $('readCv').disabled = false;
};
$('cvSave').onclick = async () => { try { await setCV($('cvText').value.trim(), 'Pasted text'); $('cvMsg').textContent = 'Saved.'; } catch (err) { $('cvMsg').textContent = err.message; } };
$('cvClear').onclick = async () => {
  const b = $('cvClear');
  if (b.textContent === 'Remove CV') { b.textContent = 'Tap again to remove'; return; }
  b.textContent = 'Remove CV';
  try {
    await save({ cv: {} });
    // The agent keeps a copy of the CV: removing the CV here removes that copy too.
    const wasOn = !!agent.cfg?.on;
    if (wasOn) { await ai('/agent/off', {}); await loadAgent(); }
    $('cvMsg').textContent = wasOn ? 'CV removed (and the daily agent turned off, with its copy).' : 'CV removed.';
  } catch (err) { $('cvMsg').textContent = 'Not removed: ' + err.message; }
};

// ---------- find + score ----------
$('findBtn').onclick = async () => {
  const fm = $('fMsg');
  if (busy || needCV(fm)) return;
  const co = searchCountry(), role = $('fRole').value.trim(), where = $('fWhere').value.trim();
  if (!co.name) { fm.textContent = 'Type which country to search in.'; $('fOther').focus(); return; }
  if (!role) { fm.textContent = 'Type a role to search for.'; $('fRole').focus(); return; }
  // Only these keywords go to the web search: no name, contact or CV text.
  const skills = (prof().skills || '').split(/[,\n;]/).map((s) => s.trim()).filter(Boolean).slice(0, 8).join(', ');
  busy = true; $('findBtn').disabled = true;
  try {
    fm.textContent = `Searching current postings in ${co.name}… (about a minute)`;
    const { jobs: found } = await ai('/search', { country: co.name, code: co.code === 'OTHER' ? '' : co.code, sources: co.sources, role, where, skills, permit: $('fPermit').checked });
    const arr = (found || []).map((r, i) => ({ ...r, rid: 'r' + Date.now().toString(36) + i }));
    if (arr.length) {
      fm.textContent = `Found ${arr.length}. Scoring them against your CV…`;
      const { matches } = await scoreJobs(co.name, arr.map((r) => ({ title: r.title, company: r.company, location: r.location, permit: r.permit, text: r.summary })));
      (matches || []).forEach((m, k) => { const idx = Number.isInteger(m?.i) ? m.i : k; if (arr[idx]) arr[idx].match = cleanMatch(m); });
    }
    await save({ search: { country: co.name, role, where, at: Date.now(), results: arr } });
    fm.textContent = arr.length ? 'Done. Best matches are at the top.' : '';
  } catch (e) { fm.textContent = 'Search failed: ' + e.message; }
  busy = false; $('findBtn').disabled = false;
};
$('results').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const r = (search().results || []).find((x) => x.rid === b.dataset.save); if (!r) return;
  b.disabled = true;
  const j = { title: r.title, company: r.company, country: search().country || '', city: r.location, stage: 'saved', visa: r.permit || '', salary: r.salary || '', date: '', url: r.url || '', desc: r.summary || '', notes: '', match: r.match || null, created: Date.now(), updated: Date.now() };
  try { await setDoc(doc(jobsCol), j); b.textContent = 'Saved'; } catch (err) { b.disabled = false; $('fMsg').textContent = 'Not saved: ' + err.message; }
});

// ---------- job dialog ----------
const F = { jTitle: 'title', jCo: 'company', jCountry: 'country', jCity: 'city', jStage: 'stage', jVisa: 'visa', jSalary: 'salary', jDate: 'date', jUrl: 'url', jDesc: 'desc', jNotes: 'notes' };
const matchBox = () => { $('jMatch').innerHTML = dlgMatch ? `<div class="res" style="margin-bottom:12px">${pctHTML(dlgMatch.score)}<div>${howHTML(dlgMatch, true)}</div></div>` : ''; };
function openJob(j) {
  editing = j ? j.id : null; dlgMatch = j?.match || null;
  $('dlgTitle').textContent = j ? 'Job' : 'Add a job';
  for (const [i, k] of Object.entries(F)) $(i).value = j ? (j[k] || '') : (k === 'stage' ? 'saved' : k === 'country' ? home().name : '');
  matchBox(); $('jScoreMsg').textContent = '';
  $('jDel').classList.toggle('hidden', !j); $('jDel').textContent = 'Delete';
  $('dlg').showModal(); $('jTitle').focus();
}
$('addJob').onclick = () => openJob(null);
$('jCancel').onclick = () => $('dlg').close();
$('jScore').onclick = async () => {
  const m = $('jScoreMsg');
  if (needCV(m)) return;
  const desc = $('jDesc').value.trim();
  if (desc.length < 80) { m.textContent = 'Paste the job description first.'; $('jDesc').focus(); return; }
  $('jScore').disabled = true; m.textContent = 'Comparing with your CV…';
  try {
    const { matches } = await scoreJobs($('jCountry').value.trim() || home().name, [{ title: $('jTitle').value, company: $('jCo').value, location: $('jCity').value, permit: $('jVisa').value, text: desc }]);
    dlgMatch = cleanMatch(matches?.[0]);
    if (!dlgMatch) throw new Error('No score came back.');
    matchBox(); m.textContent = 'Scored. Save the job to keep it.';
  } catch (e) { m.textContent = 'Could not score: ' + e.message; }
  $('jScore').disabled = false;
};
$('jf').addEventListener('submit', async (e) => {
  e.preventDefault();
  const j = {}; for (const [i, k] of Object.entries(F)) j[k] = $(i).value.trim();
  if (j.url && !/^https?:\/\//.test(j.url)) j.url = 'https://' + j.url;
  const old = editing && jobs.find((x) => x.id === editing);
  j.match = dlgMatch || null; j.created = old?.created || Date.now(); j.updated = Date.now();
  $('jSave').disabled = true;
  try { await setDoc(editing ? doc(jobsCol, editing) : doc(jobsCol), j); $('dlg').close(); } catch (err) { msg('Not saved: ' + err.message, true); }
  $('jSave').disabled = false;
});
$('jDel').onclick = async () => {
  const b = $('jDel');
  if (b.textContent === 'Delete') { b.textContent = 'Tap again to delete'; return; }
  try { await deleteDoc(doc(jobsCol, editing)); $('dlg').close(); } catch (err) { msg('Not deleted: ' + err.message, true); }
};
$('board').addEventListener('click', async (e) => {
  const mv = e.target.closest('[data-mv]'), ed = e.target.closest('[data-ed]');
  if (ed) openJob(jobs.find((j) => j.id === ed.dataset.ed));
  if (mv) { try { await updateDoc(doc(jobsCol, mv.dataset.mv), { stage: mv.dataset.to, updated: Date.now() }); } catch (err) { msg('Not moved: ' + err.message, true); } }
});
$('q').addEventListener('input', board);

// ---------- profile & checklist ----------
$('pf').addEventListener('submit', async (e) => {
  e.preventDefault();
  const p = {}; for (const [i, k] of Object.entries(PF)) p[k] = $(i).value.trim().slice(0, 1000);
  if (p.country === 'OTHER' && !p.countryOther) { $('pMsg').textContent = 'Type which country.'; $('pOther').focus(); return; }
  $('pSave').disabled = true;
  try { await save({ profile: p }); syncAgent(); $('pMsg').textContent = 'Saved.'; } catch (err) { $('pMsg').textContent = 'Not saved: ' + err.message; }
  $('pSave').disabled = false;
});
$('checks').addEventListener('change', async (e) => {
  const k = e.target.dataset.ck; if (!k) return;
  try { await save({ done: { ...(data.done || {}), [ckKey(k)]: e.target.checked } }); } catch (err) { e.target.checked = !e.target.checked; msg('Not saved: ' + err.message, true); }
});

// ---------- daily job agent ----------
// Runs in the Worker every morning (see workers/job-search-ai): saved searches, new postings scored against the CV,
// the good ones land in "Found by your agent". Its settings and a copy of the CV text live in the Worker's KV storage,
// because the scheduled run has no signed-in user to read Firestore with. "Turn off" deletes that copy.
let agent = { cfg: null, state: {}, inbox: [] }, agDraft = [], agDirty = false, agLoaded = false;
const AG_PER_SEARCH = [0.2, 0.4]; // US$ per search, estimated (Sonnet search + Opus scoring)
// Any hour of the day (the owner asked for all 24). The Worker accepts 0-23 and runs each search once a day after it.
$('agHour').innerHTML = Array.from({ length: 24 }, (_, h) => `<option value="${h}">${String(h).padStart(2, '0')}:00</option>`).join('');
$('agHour').value = '7'; $('agMin').value = '60';
const agMsg = (t) => { $('agMsg').textContent = t; };
async function loadAgent() {
  try { agent = await ai('/agent/get', {}); } catch (e) { agMsg('Could not load the agent: ' + e.message); return; }
  agent.inbox = agent.inbox || []; agent.state = agent.state || {};
  if (!agDirty) {
    agDraft = (agent.cfg?.searches || []).map((x) => ({ ...x }));
    if (agent.cfg) { $('agDays').value = agent.cfg.days; $('agHour').value = String(agent.cfg.hour); $('agMin').value = String(agent.cfg.minScore); }
  }
  agLoaded = true; renderAgent(); renderInbox();
}
function agCost() {
  const n = agDraft.length, runs = $('agDays').value === 'daily' ? 30 : 22;
  $('agCost').textContent = n ? `About US$${(n * runs * AG_PER_SEARCH[0]).toFixed(0)}–${(n * runs * AG_PER_SEARCH[1]).toFixed(0)} a month (${n} search${n > 1 ? 'es' : ''} × ${runs} days × $0.20–0.40), billed to the Claude API key.` : '';
}
function renderAgent() {
  const c = agent.cfg, on = !!c?.on, st = agent.state || {}, l = st.last;
  $('agState').className = 'cvbar ' + (on ? 'ok' : 'no');
  $('agTitle').textContent = on ? 'Agent is on' : 'Agent is off';
  let sub = on ? `Runs ${c.days === 'daily' ? 'every day' : 'on weekdays'} from ${c.hour}:00 (${c.tz}), keeps jobs at ${c.minScore}% or more.` : 'Add a search below, then turn it on.';
  if (on && l) {
    const when = new Date(l.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    sub += l.error ? ` Last run ${when} ("${l.role}"): failed, ${l.error}.` : ` Last run ${when} ("${l.role}", ${l.country}): ${l.found} found, ${l.fresh} new, ${l.kept} kept.`;
  }
  $('agSub').textContent = sub;
  $('agSearches').innerHTML = agDraft.map((x, i) => `<li><span><b>${esc(x.role)}</b> · ${esc([x.where, x.country].filter(Boolean).join(', '))}${x.permit ? ' · permit support' : ''}</span><button class="small" data-agrm="${i}" type="button" aria-label="Remove this search">Remove</button></li>`).join('') || '<li class="note">No searches yet. Fill in the fields below and click "Add this search".</li>';
  $('agSave').textContent = on ? 'Save changes' : 'Turn on';
  $('agRun').classList.toggle('hidden', !on); $('agOff').classList.toggle('hidden', !on);
  agCost();
}
function renderInbox() {
  const list = (agent.inbox || []).map((r) => ({ ...r, m: cleanMatch(r.match) })).sort((a, b) => (b.m?.score ?? -1) - (a.m?.score ?? -1));
  $('agentInbox').classList.toggle('hidden', !list.length);
  $('agInTitle').textContent = `Found by your agent (${list.length})`;
  $('agentList').innerHTML = list.map((r) => {
    const u = safeUrl(r.url), sc = r.m?.score ?? 0;
    return `<article class="res">${pctHTML(sc)}<div><h3>${esc(r.title)}</h3><div class="note">${esc([r.company, r.location].filter(Boolean).join(' · '))}${r.posted ? ' · ' + esc(r.posted) : ''} · searched for "${esc(r.role)}"</div>
    <div class="tags">${r.permit === 'yes' ? '<span class="tag hot">May sponsor a work permit</span>' : ''}${r.salary ? `<span class="tag">${esc(r.salary)}</span>` : ''}</div>
    ${r.summary ? `<p>${esc(r.summary)}</p>` : ''}
    <div class="row">${u ? `<a class="btn small" href="${esc(u)}" target="_blank" rel="noopener">Open posting</a>` : ''}<button class="small" data-agsave="${esc(r.id)}" type="button">Save to board</button><button class="small" data-agdis="${esc(r.id)}" type="button">Dismiss</button></div>
    ${howHTML(r.m, false)}</div></article>`;
  }).join('');
}
const agentBody = (c) => ({ tz: c.tz, days: c.days, hour: c.hour, minScore: c.minScore, searches: c.searches, cv: cv().text, profile: prof() });
// Keep the agent's CV copy and profile in step when they change here.
async function syncAgent() {
  if (!agent.cfg?.on || (cv().text || '').length < 200) return;
  try { await ai('/agent/set', agentBody(agent.cfg)); } catch (e) { msg('The agent did not get the update: ' + e.message, true); }
}
// The agent's searches are typed in its own fields (country, role, city, permit), not copied from Find & match.
$('agCountry').innerHTML = options;
$('agCountry').addEventListener('change', syncCountryFields);
$('agAdd').onclick = () => {
  const co = countryOf($('agCountry').value, $('agOther').value), role = $('agRole').value.trim(), m = $('agAddMsg');
  if (!co.name) { m.textContent = 'Type which country.'; $('agOther').focus(); return; }
  if (!role) { m.textContent = 'Type a role first.'; $('agRole').focus(); return; }
  if (agDraft.length >= 3) { m.textContent = 'Up to 3 searches. Remove one first.'; return; }
  agDraft.push({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), country: co.name, code: co.code === 'OTHER' ? '' : co.code, sources: co.sources, role, where: $('agWhere').value.trim(), permit: $('agPermit').checked });
  $('agRole').value = ''; $('agWhere').value = '';
  agDirty = true; m.textContent = agent.cfg?.on ? 'Added. Save changes to use it.' : 'Added. Turn on when ready.'; renderAgent();
};
for (const i of ['agRole', 'agWhere', 'agOther']) $(i).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('agAdd').click(); } });
$('agSearches').addEventListener('click', (e) => { const b = e.target.closest('[data-agrm]'); if (!b) return; agDraft.splice(Number(b.dataset.agrm), 1); agDirty = true; renderAgent(); });
$('agDays').addEventListener('change', agCost);
$('agSave').onclick = async () => {
  if (needCV($('agMsg'))) return;
  if (!agDraft.length) { agMsg('Add at least one search first.'); return; }
  const minRaw = $('agMin').value.trim(), minScore = minRaw === '' ? 60 : Math.round(Number(minRaw));
  if (!Number.isFinite(minScore) || minScore < 0 || minScore > 100) { agMsg('The minimum score must be a number from 0 to 100.'); $('agMin').focus(); return; }
  $('agMin').value = String(minScore);
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  $('agSave').disabled = true; agMsg('Saving…');
  try {
    await ai('/agent/set', agentBody({ tz, days: $('agDays').value, hour: Number($('agHour').value), minScore, searches: agDraft }));
    agDirty = false; await loadAgent(); agMsg('Saved. The agent runs on its own from tomorrow morning; use Run now to try it today.');
  } catch (e) { agMsg('Not saved: ' + e.message); }
  $('agSave').disabled = false;
};
$('agRun').onclick = async () => {
  $('agRun').disabled = true;
  try {
    // One search per call (each takes about a minute), so every call stays small for the Worker.
    for (let i = 1; i <= 3; i++) {
      agMsg(`Running search ${i}… (about a minute)`);
      const r = await ai('/agent/run', {});
      if (r.skip) { agMsg(r.skip === 'done today' ? 'All searches already ran today. It runs again on the next scheduled day.' : 'The agent is off.'); break; }
      await loadAgent();
      if (!r.pending) { agMsg(r.last?.error ? 'Done, with an error: ' + r.last.error : `Done. ${agent.inbox.length} job${agent.inbox.length === 1 ? '' : 's'} waiting in Find & match.`); break; }
    }
  } catch (e) { agMsg('Run failed: ' + e.message); }
  $('agRun').disabled = false;
};
$('agOff').onclick = async () => {
  const b = $('agOff');
  if (b.textContent.startsWith('Turn off')) { b.textContent = 'Tap again to turn off'; return; }
  b.textContent = 'Turn off and delete its copy';
  try { await ai('/agent/off', {}); agDirty = false; await loadAgent(); agMsg('Turned off. Its copy of your CV and its found jobs are deleted.'); } catch (e) { agMsg('Not turned off: ' + e.message); }
};
async function agDismiss(ids) {
  await ai('/agent/dismiss', { ids });
  agent.inbox = agent.inbox.filter((x) => !ids.includes(x.id)); renderInbox();
}
$('agentList').addEventListener('click', async (e) => {
  const sv = e.target.closest('[data-agsave]'), ds = e.target.closest('[data-agdis]');
  const id = (sv || ds)?.dataset.agsave || (sv || ds)?.dataset.agdis; if (!id) return;
  const r = agent.inbox.find((x) => x.id === id); if (!r) return;
  (sv || ds).disabled = true;
  try {
    if (sv) await setDoc(doc(jobsCol), { title: r.title, company: r.company, country: r.country || '', city: r.location || '', stage: 'saved', visa: r.permit || '', salary: r.salary || '', date: '', url: r.url || '', desc: r.summary || '', notes: '', match: cleanMatch(r.match), created: Date.now(), updated: Date.now() });
    await agDismiss([id]);
  } catch (err) { (sv || ds).disabled = false; msg('Not done: ' + err.message, true); }
});
$('agDismissAll').onclick = async () => {
  const b = $('agDismissAll');
  if (b.textContent === 'Dismiss all') { b.textContent = 'Tap again to dismiss all'; return; }
  b.textContent = 'Dismiss all';
  try { await agDismiss(agent.inbox.map((x) => x.id)); } catch (err) { msg('Not dismissed: ' + err.message, true); }
};

// ---------- sign-in (same flow as montreal-french) ----------
function gate(text, showIn, showOut) {
  $('gateWrap').classList.remove('hidden'); $('app').classList.add('hidden');
  $('gateMsg').textContent = text; $('signinBtn').classList.toggle('hidden', !showIn); $('deniedOut').classList.toggle('hidden', !showOut);
}
try { await setPersistence(auth, browserLocalPersistence); } catch (e) { console.warn('Auth persistence unavailable:', e); }
try { await getRedirectResult(auth); } catch (e) { console.warn('Redirect sign-in error:', e); }
$('signinBtn').addEventListener('click', async () => {
  try { await signInWithPopup(auth, provider); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { try { await signInWithRedirect(auth, provider); } catch (err) { gate('Sign-in failed: ' + (err.code || err.message), true, false); } }
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') gate('Sign-in failed: ' + (e.code || e.message), true, false);
  }
});
$('signoutBtn').addEventListener('click', () => signOut(auth));
$('deniedOut').addEventListener('click', () => signOut(auth));

onAuthStateChanged(auth, (u) => {
  unsubs.forEach((f) => f()); unsubs = []; user = u; jobs = []; data = {}; filledSearch = false; agLoaded = false; agDirty = false;
  if (!u) { gate('Private page. Sign in with the owner\'s Google account.', true, false); return; }
  gate('Loading…', false, false);
  root = doc(fs, 'userJobSearch', u.uid); jobsCol = collection(root, 'jobs');
  // permission-denied = signed in with an account that isn't the owner's.
  const denied = (err) => gate(err.code === 'permission-denied' ? 'This account can\'t open this page.' : 'Could not load: ' + (err.code || err.message), false, true);
  unsubs.push(onSnapshot(root, (snap) => {
    $('gateWrap').classList.add('hidden'); $('app').classList.remove('hidden');
    $('who').textContent = u.displayName || u.email || '';
    data = snap.exists() ? snap.data() : {};
    fillProfile(); countryPanels(); cvBar(); results();
    if (!agLoaded) { agLoaded = true; loadAgent(); }
  }, denied));
  unsubs.push(onSnapshot(jobsCol, (snap) => { jobs = snap.docs.map((d) => ({ ...d.data(), id: d.id })); board(); results(); }, denied));
});
