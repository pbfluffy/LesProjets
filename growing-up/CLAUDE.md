# growing-up

Private, sign-in-only version of the owner's salary spreadsheet: one row per year, based on the sheet's columns.
Live: `/growing-up/`. `noindex`, not on the landing page.

- **Static, no build**: `index.html` (markup + CSS), `app.js` (page + Firebase), `calc.js` (pure maths and Excel-paste
  parsing, tested by `npm test`), `lang.js` (translations). `deploy.yml` copies the four files, `update.js`, `sw.js`, the manifest and `icons/`, and stamps the commit into `?v=dev`
  and the `VERSION` in `sw.js`. A new file must be added to that copy step.
- **Sign-in**: any Google account, and each account only sees its own data. The rule `userGrowingUp/{uid}` leaves out
  admins on purpose, unlike most `user<Thing>` rules here. No figure goes to localStorage.
- **Content-Security-Policy** (top of `index.html`): only the listed scripts run and data only goes to the listed services. A new
  service, script or picture host must be added there, and the hash updated when the inline script changes (`npm test` prints it).
  No inline `onclick`. Don't add a "no-referrer" rule: the Firebase key only answers pages that say they are pumbafluffycorgi.com.
- **Public repo**: never use the owner's real figures in tests, comments or pull requests; make figures up.
- **Data**: `userGrowingUp/{uid}` = `{ years: { "2020": { position, company, base, incentive, bonusMonths, rate, note } },
  bonuses: { "<id>": { year, half, salary, bonus, n } }, birthYear, currency, rate, hours, links: { "<company>": url },
  deductions: { spouse, kids, kids2, parents (counts), social, life, health, … (baht; `GROUPS` in `app.js`) }, updatedAt }`. Only typed values are stored; the other columns are calculated.
  A new top-level field needs the rule's `hasOnly` list updated and deployed first.
- **Formulas** (top of `calc.js`) were inferred from the column titles of a screenshot with no figures: base and
  incentive are per month, bonus is in months of base, Wage/H is base / `hours` (per month). The paste dialog compares the sheet's
  own Monthly, A.Salary and A.In with ours and says where they differ.
- **Column names**: the page says "Average Salary", "Average In", "Base Growth %" and "Base Salary" (owner's words) for the sheet's A.Salary, A.In, B.Growth and
  B.Salary. The two "Average" ones are yearly totals. Pasting accepts both spellings.
- **Half-year bonuses** were a second table and are now in the year's row (owner's request): Bonus H1 = months 1-6, H2 = the rest;
  each one, with its Ratio = bonus / B.Salary, is edited inside the year. A.In still uses Bonus(M) × base, not the amounts.
  Rows have ids because a half can appear twice in a year. Ratios add up to that year's Bonus(M), replacing the typed one
  (owner's choice). Pasting the sheet's bonus table replaces all bonuses of the years it contains.
- **Currency switch** (replaced the USD/Year column): shows every amount in the home currency, USD or CAD. USD rate: the year's own,
  else Settings, else today's from open.er-api.com. CAD: always today's, for every year (there is no typed CAD rate). Typing and storage stay in the home currency; growth is never converted.
- **Hide details** (tick box, per device: `localStorage["growingup_less"]`): leaves out Wage/H, Incentive, Bonus H1/H2 and Bonus(M), the owner's pick.
  Only the display changes; draw columns from `cols()`, not `COLS`.
- **Tax** (`thaiTax` in `calc.js`): the button under the income opens an estimate for the latest year: Thai rates, standard expenses, personal allowance
  and the person's own `deductions`: `ownDeductions` applies the 2026 legal limits and the window shows what counts, the room left and the tax saved. Shown only when the home currency is THB. Review `TAX_BANDS`, `ownDeductions` and the 2026 wording every year (Thai ESG drops to 100,000 in 2027).
- **Languages** (`lang.js`): English, Thai, French. The English text is the key: write fixed texts in English in `index.html`, use `tx('…')` in `app.js`
  (`say`/`msg`/`gate` translate by themselves), and add both translations to `WORDS`; `npm test` fails on a missing one. Don't put a ternary inside `tx()`, or the test can't see the texts.
  French is stored as `localStorage["growingup_lang"]` because the shared `lang` key only knows th/en. Number format is the same in every language.
- **LinkedIn links** (Settings, one address per company): `linkedIn()` in `calc.js` accepts only linkedin.com addresses, both when saving and
  when drawing the link. Links open without telling LinkedIn which page they came from.
- **Phones** (≤ 700 px): the table is replaced by one card per year (`renderCards`), newest first; tap to see every figure.
- **Hide amounts** (tick box by the currency switch, moved out of Settings at the owner's request; per device: `localStorage["growingup_hide"]`): every amount on the page must be printed with
  `amount()` or `wage()`, never `money()` directly, or it won't be masked. The paste preview is left readable on purpose.
- **Icon** (`icons/*.png`, 512 and 192 rounded, 180 square because iOS rounds it): a real photo of Pumba, the owner's corgi, cut out on the
  app's green with a sprout growing from his head (owner's choice over cartoon versions). `icon-512-maskable.png` is a square version with everything inside the middle 80 %, for Android.
- **Updates** (`update.js`): same as Stock Ranges. The version shows at the bottom; `version.json` is checked on opening, on coming back and every
  15 seconds while on screen (owner's request), and a new version reloads by itself (up to 5 tries), but never with a dialog open, a field focused or a save under way.
- **PWA** (`manifest.webmanifest`, `sw.js`): installable. Offline it opens and says the figures need a connection: the service worker saves
  only the app's files, SDK and fonts, and Firestore keeps no copy on disk. Don't add `persistentLocalCache`: figures would stay on the device.
- **Colours** follow the sheet: green = the current year (automatic; old docs may still hold an unused `mark`), yellow = a year still ahead (left out of the totals).
