---
name: montreal-french
description: Run, verify and ship changes to the private montreal-french release-schedule page (static, Firestore, owner-only). Use when editing anything under montreal-french/.
---

1. Read `montreal-french/CLAUDE.md`.
2. Edit `montreal-french/index.html` (one file: CSS, render code, Firebase module script).
3. Check the scripts parse (`node -e` with `new Function` on each non-module script; the module script: `node --check` on a
   copy saved as `.mjs`), then preview with `admin-static` → `http://localhost:5178/montreal-french/`.
4. A change to the stored shape needs the `montrealFrench/{docId}` rule in `firestore.rules` updated and deployed first
   (skill `deploy-firestore-rules`), then merge to `main`. Check `https://pumbafluffycorgi.com/montreal-french/` returns 200.
