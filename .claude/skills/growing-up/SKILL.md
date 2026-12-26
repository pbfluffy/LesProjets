---
name: growing-up
description: Run, verify and ship changes to the private growing-up page (yearly salary table, Excel paste; static, Firestore, sign-in only). Use when editing anything under growing-up/.
---

0. Follow skill `security-first`: this page holds real pay. Never copy a figure from it, or from chat, into a file.
1. Read `growing-up/CLAUDE.md` (data shape, formulas, privacy).
2. Edit, then run `npm test` in `growing-up/` and the ESLint gate on `growing-up` (command in the root `CLAUDE.md`).
3. Preview. Sign-in only works on the real auth domain, so test a copy: replace the three gstatic Firebase imports with
   stubs (`onAuthStateChanged` calls back with a fake user, `setDoc` merges into an object and replays it to
   `onSnapshot`). Save it as an untracked `_gutest/` in the repo root, serve it with `admin-static`, delete it
   afterwards. Use made-up figures. Check 400 px and 1280 px, light and dark.
4. A change to the stored shape needs the `userGrowingUp/{uid}` rule deployed first (skill `deploy-firestore-rules`), then
   merge to `main`.
5. After the deploy, check `https://pumbafluffycorgi.com/growing-up/` returns 200 (trailing slash).
