// The 6-digit code for a LINE sign-in that ends in a different browser than the one it started in (phones do
// this: LINE often returns to Safari). The browser LINE returned to shows the code, the one where the person
// pressed "Sign in" asks for it. Without it, anyone could send somebody a LINE sign-in link carrying their own
// id and collect the account that signs in. The village-77 Worker checks the code (5 tries, 10 minutes).
//
//   showLineCode({ code, lang, connect })            connect: linking LINE to a Google account, not signing in
//   askLineCode({ lang, submit, onCancel })           submit(code) resolves when accepted; throws with
//                                                     err.status 403 = wrong code, anything else = give up
//
// Plain DOM like tour.js, so the home page and Cloudlingo can use it too.

const ID = 'pf-line-code'
const TEXT = {
  en: {
    showT: 'Your sign-in code', showConnectT: 'Your code to connect LINE',
    show: 'Go back to the app or browser where you pressed the button and type this code there. It works for 10 minutes.',
    warn: 'Only use it if you started this yourself. Never send it to anyone, whoever asks: it would let them into your account.',
    askT: 'Type your LINE code', ask: 'Finish in the page LINE opened. It shows a 6-digit code: type it here.',
    label: '6-digit code', ok: 'Continue', cancel: 'Cancel', close: 'Close',
    wrong: 'That code isn’t right. Check it and try again.', gone: 'This sign-in is no longer valid. Please start again.',
  },
  th: {
    showT: 'รหัสเข้าสู่ระบบของคุณ', showConnectT: 'รหัสสำหรับเชื่อม LINE',
    show: 'กลับไปที่แอปหรือเบราว์เซอร์ที่คุณกดปุ่มไว้ แล้วพิมพ์รหัสนี้ที่นั่น ใช้ได้ภายใน 10 นาที',
    warn: 'ใช้เฉพาะเมื่อคุณเป็นคนเริ่มเองเท่านั้น อย่าส่งรหัสนี้ให้ใครไม่ว่าใครจะขอ เพราะเขาจะเข้าบัญชีของคุณได้',
    askT: 'พิมพ์รหัสจาก LINE', ask: 'ทำต่อให้เสร็จในหน้าที่ LINE เปิดขึ้นมา หน้านั้นจะแสดงรหัส 6 หลัก ให้พิมพ์ที่นี่',
    label: 'รหัส 6 หลัก', ok: 'ต่อไป', cancel: 'ยกเลิก', close: 'ปิด',
    wrong: 'รหัสไม่ถูกต้อง ตรวจสอบแล้วลองใหม่', gone: 'การเข้าสู่ระบบนี้ใช้ไม่ได้แล้ว กรุณาเริ่มใหม่',
  },
}

const el = (tag, css, text) => {
  const n = document.createElement(tag)
  n.style.cssText = css
  if (text) n.textContent = text
  return n
}

function open(title, dark) {
  document.getElementById(ID)?.remove()
  const root = el('div', 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.55)')
  root.id = ID
  const card = el('form', `width:100%;max-width:360px;max-height:100%;overflow:auto;box-sizing:border-box;padding:22px;border-radius:16px;font:16px/1.5 system-ui,sans-serif;text-align:left;background:${dark ? '#1e1e1b' : '#fff'};color:${dark ? '#f0ede8' : '#1a1916'}`)
  card.setAttribute('role', 'dialog')
  card.setAttribute('aria-modal', 'true')
  card.setAttribute('aria-label', title)
  card.append(el('h2', 'margin:0 0 8px;font-size:20px;line-height:1.3;color:inherit', title))
  root.append(card)
  document.body.append(root)
  return { root, card }
}
const isDark = () => { try { return localStorage.getItem('theme') === 'dark' } catch { return false } }
const button = (text, main) => {
  const b = el('button', `min-height:44px;padding:0 18px;border-radius:10px;font:600 16px system-ui,sans-serif;cursor:pointer;border:1px solid ${main ? '#067a3a' : '#8a867e'};background:${main ? '#067a3a' : 'transparent'};color:${main ? '#fff' : 'inherit'}`, text)
  b.type = main ? 'submit' : 'button'
  return b
}

export function showLineCode({ code, lang, connect }) {
  const t = TEXT[lang] || TEXT.en
  const { root, card } = open(connect ? t.showConnectT : t.showT, isDark())
  const big = el('p', 'margin:12px 0;font:700 34px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em;text-align:center;user-select:all', String(code))
  const close = button(t.close, true)
  card.append(el('p', 'margin:0', t.show), big, el('p', 'margin:0 0 16px;font-size:14px;font-weight:600', t.warn), close)
  card.addEventListener('submit', (e) => { e.preventDefault(); root.remove() })
  close.focus()
}

export function askLineCode({ lang, submit, onCancel }) {
  if (document.getElementById(ID)) return // already asking
  const t = TEXT[lang] || TEXT.en
  const { root, card } = open(t.askT, isDark())
  const label = el('label', 'display:block;margin:14px 0 4px;font-size:14px;font-weight:600', t.label)
  const input = el('input', 'display:block;width:100%;box-sizing:border-box;min-height:52px;margin-top:4px;padding:8px 12px;border:1px solid #8a867e;border-radius:10px;background:transparent;color:inherit;font:600 24px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.14em')
  Object.assign(input, { type: 'text', inputMode: 'numeric', maxLength: 6, autocomplete: 'one-time-code' })
  label.append(input)
  const msg = el('p', `margin:8px 0 0;min-height:1.5em;font-size:14px;color:${isDark() ? '#f1948a' : '#922b21'}`)
  msg.setAttribute('role', 'alert')
  const row = el('div', 'display:flex;gap:10px;justify-content:flex-end;margin-top:8px')
  const cancel = button(t.cancel), ok = button(t.ok, true)
  row.append(cancel, ok)
  card.append(el('p', 'margin:0', t.ask), label, msg, row)
  let over = false
  cancel.addEventListener('click', () => { root.remove(); onCancel?.() })
  card.addEventListener('submit', async (e) => {
    e.preventDefault()
    const code = input.value.replace(/\D/g, '')
    if (over || ok.disabled) return
    if (code.length !== 6) { msg.textContent = t.wrong; input.focus(); return }
    ok.disabled = true
    msg.textContent = ''
    try {
      await submit(code)
      root.remove()
    } catch (err) {
      over = err.status !== 403
      msg.textContent = over ? t.gone : t.wrong
      if (over) { ok.hidden = true; ok.style.display = 'none'; cancel.textContent = t.close } else { input.value = ''; input.focus() }
    } finally { ok.disabled = false }
  })
  input.focus()
}
