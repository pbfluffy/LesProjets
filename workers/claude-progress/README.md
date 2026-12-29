# claude-progress

The data behind the owner's **"Claude Task Progress"** iPhone widget (a Claude artifact). The widget fetches `GET /`
at each reload, about every 15 minutes, and at once when you tap its refresh button. Claude updates the task list
after each step of its work. A Windows scheduled task on the owner's PC sends the Codex usage every 15 minutes.

Live: https://claude-progress.pbfluffygaming.workers.dev/ (read is public; it holds only short task names, short to-dos and usage %).
The To-do tab of the montreal-french dashboard reads the same data (CORS only for the site and the local preview).

## Updating

```bash
node push-progress.mjs tasks "Intro end screen=100" "IG profile photo=40"   # replaces the task list
node push-progress.mjs tasks --job="Season clothes" --state=working "Render=100" "Check pictures=40"   # with the headline for the dashboard (waiting = needs the owner, done = finished)
node push-progress.mjs codex                                                # current Codex usage (codex-usage.mjs)
node push-progress.mjs todo                                                 # the to-do list, from TODO.md in the series folder (indented "- why:" and "- step: text | button | https://link" lines explain a task on the dashboard)
```

Writes need the key in `%USERPROFILE%\.claude-progress-key`. The script reads it and sends it to the Worker, never prints it.

The to-do list has one source, `TODO.md` in the Montreal French series folder. Only open lines with a widget note are sent:
`- [ ] Full text <!-- widget: long name | short name | by 2026-12-28 -->`. The short name (13 characters at most) is for the small
and medium sizes; the date can start with `by` (turns red once it has passed) or `from`, or be a word or two.

## One-time key setup (owner)

Run this in PowerShell, in this folder. It makes a random key, saves it to the key file and stores the same value as
the Worker secret. Nobody types or sees it.

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $k = [Convert]::ToBase64String($b); Set-Content -NoNewline -Encoding ascii "$env:USERPROFILE\.claude-progress-key" $k; $k | npx wrangler secret put PROGRESS_KEY; Remove-Variable k, b
```

## Codex usage job

Windows Task Scheduler: **"Claude progress - Codex usage"**, every 15 minutes, runs
`conhost.exe --headless node push-progress.mjs codex` (headless, so no window pops up). It only runs while the PC is on.
To stop it: `Unregister-ScheduledTask -TaskName "Claude progress - Codex usage"`.

## Limits

- iOS decides when widgets reload: expect 15–60 minutes. The refresh button (medium size and up) is instant.
- Claude usage can't be read by a widget. Use the Claude app's own "Usage" widget next to it.
