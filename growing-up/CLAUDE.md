# growing-up

Private, sign-in-only version of the owner's salary spreadsheet: one row per year, same columns in the same order.
Live: `/growing-up/`. `noindex`, not on the landing page.

- **Static, no build**: `index.html` (markup + CSS), `app.js` (page + Firebase), `calc.js` (pure maths and Excel-paste
  parsing, tested by `npm test`). `deploy.yml` copies the three files and stamps the commit into `?v=dev`.
- **Sign-in**: any Google account, and each account only sees its own data. The rule `userGrowingUp/{uid}` leaves out
  admins on purpose, unlike most `user<Thing>` rules here. Nothing goes to localStorage.
- **Data**: `userGrowingUp/{uid}` = `{ years: { "2020": { position, company, base, incentive, bonusMonths, rate, note, mark } },
  birthYear, currency, rate, updatedAt }`. Only typed values are stored; the other columns are calculated.
  A new top-level field needs the rule's `hasOnly` list updated and deployed first.
- **Formulas** (top of `calc.js`) were inferred from the column titles of a screenshot with no figures: base and
  incentive are per month, bonus is in months of base, USD/Year is A.In / rate. The paste dialog compares the sheet's
  own Monthly, A.Salary and A.In with ours and says where they differ.
- **Colours** follow the sheet: green = a year the user marked, yellow = a year still ahead (left out of the totals).
