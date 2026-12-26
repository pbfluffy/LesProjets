# growing-up

Private, sign-in-only version of the owner's salary spreadsheet: one row per year, same columns in the same order.
Live: `/growing-up/`. `noindex`, not on the landing page.

- **Static, no build**: `index.html` (markup + CSS), `app.js` (page + Firebase), `calc.js` (pure maths and Excel-paste
  parsing, tested by `npm test`). `deploy.yml` copies the three files and stamps the commit into `?v=dev`.
- **Sign-in**: any Google account, and each account only sees its own data. The rule `userGrowingUp/{uid}` leaves out
  admins on purpose, unlike most `user<Thing>` rules here. Nothing goes to localStorage.
- **Data**: `userGrowingUp/{uid}` = `{ years: { "2020": { position, company, base, incentive, bonusMonths, rate, note } },
  bonuses: { "<id>": { year, half, salary, bonus, n } }, birthYear, currency, rate, hours, updatedAt }`. Only typed values are stored; the other columns are calculated.
  A new top-level field needs the rule's `hasOnly` list updated and deployed first.
- **Formulas** (top of `calc.js`) were inferred from the column titles of a screenshot with no figures: base and
  incentive are per month, bonus is in months of base, USD/Year is A.In / rate. The paste dialog compares the sheet's
  own Monthly, A.Salary and A.In with ours and says where they differ.
- **Half-year bonuses** (second table): Ratio = bonus / B.Salary, Wage/H = B.Salary / `hours` (per month; owner's answer).
  Rows have ids because a half can appear twice in a year. Ratios add up to that year's Bonus(M), replacing the typed one
  (owner's choice). Pasting this table replaces all bonuses of the years it contains.
- **Colours** follow the sheet: green = the current year (automatic; old docs may still hold an unused `mark`), yellow = a year still ahead (left out of the totals).
