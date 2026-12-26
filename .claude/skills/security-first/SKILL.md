---
name: security-first
description: Security and privacy rules that come before features in every app of this repo. Use before editing, committing, publishing or reviewing anything that touches sign-in, personal data, the database, Workers, admin pages, test data, or text shown from other people, and before every commit and every "put it live".
---

# Security and privacy come before features

**The owner's rule:** security and privacy matter more than features. If a feature can't be built safely, stop, say so
in plain words, and offer the safer version. Never ship first and secure later, and never weaken a protection to make
something work, look nicer or finish faster.

This repository is **public**. Anything committed is public for good: old commits and pull requests stay readable even
after a file is fixed. So private data has to be caught *before* the commit.

## 1. Never put private data in the repo

- No real salary, tax, wallet, bill or bank figures; no names, emails, phones, addresses, ids or CV text. This covers
  code, tests, examples, comments, docs, screenshots, commit messages, branch names and PR text.
- Whatever the owner pastes or shows in chat (a spreadsheet, a screenshot, an amount) is **private by default**. Use it to
  understand, then test with **made-up round numbers**, never the real ones and never "nearly" the real ones.
- No secrets (skill `secrets-handling`). Never print a private value while scanning: report file and line only.
- Never send private data to outside services, and don't put it in a URL.

## 2. While building

- **Text from the database, a link or another person is hostile.** Escape it before `innerHTML`, ids, numbers and picture
  addresses included. Never place it inside `onclick="…"`. Prefer `textContent` and listeners. Links: `https:` only.
- **All apps share one sign-in**, so a hole in any page exposes the private ones. A small app is not a small risk.
- **The database rules are the real lock**, not the page. New data starts as owner-only, with field names, types and sizes
  checked. For anything strangers can write, limit exactly what they can write and who it can claim to be from.
- **Workers:** check the signed-in user on every private route, on the server. Sign-in hand-offs need a one-time code,
  a short life and a try limit. No detailed errors to strangers.
- Collect only what the feature needs. Private pages: `noindex`, not on the landing page, Content-Security-Policy kept.
- A new outside script, service or tracker on a page that shows private data needs the owner's yes first.

## 3. Before every commit

1. Read the whole diff as a stranger would: `git diff --cached`.
2. Run `node .github/lint/privacy-check.cjs`. It also runs by itself on commit and push once this is set (per computer):
   `git config core.hooksPath .githooks`
3. If it stops you, fix the cause. Don't use `--no-verify`. Add `privacy-ok` to a line only when the value is truly
   made-up or already public, and tell the owner you did.
4. The check is a safety net: it can't recognise a name, a photo or a round real figure. Step 1 still counts.

## 4. Before "put it live"

- Try to break it, not only to use it: signed out, as another user, with hostile text (`<img src=x onerror=…>`, quotes)
  and with bad ids. Test the rules with both allowed and refused requests.
- Keep the existing security tests passing (`growing-up/test/csp.test.js`, `village-77/worker/test/line.test.mjs`). Never
  loosen a test to get a release out. A new protection gets a test.
- Tell the owner about any new risk **before** asking to publish, along with what was not tested.
- After the release, check again that private data is refused without sign-in.

## 5. If something goes wrong

1. Tell the owner straight away, plainly, even if it was Claude's mistake and even if it is already fixed.
2. Stop the leak first: take the page or file down, or change the key (the owner does that).
3. Deleting it in a new commit is not enough. Say where copies remain: old commits, pull requests, caches.
4. Rewriting history, and anything sent to GitHub, needs the owner's yes. Don't describe the leaked data or its location in public
   text (commit message, PR, docs).
5. Add a check or a test so it can't happen the same way again.

Ask first for anything that opens access, shares data, turns a protection off, or changes repo or hosting settings.
