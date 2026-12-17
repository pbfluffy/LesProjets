// Speech in and out with the browser's Web Speech API.
// The claude.ai prototype used window.claude.use('tts'/'dictation'); those exist
// only inside claude.ai, so this app uses speechSynthesis and SpeechRecognition.

/* ---------- out: speechSynthesis ---------- */

let voice = null       // best French voice on this device
let voiceIsQc = false  // true when it is an fr-CA voice

function pickVoice() {
  try {
    const all = speechSynthesis.getVoices()
    const qc = all.find((v) => /^fr[-_]CA/i.test(v.lang))
    voice = qc || all.find((v) => /^fr/i.test(v.lang)) || null
    voiceIsQc = !!qc
  } catch { /* no speechSynthesis */ }
}
if (typeof speechSynthesis !== 'undefined') {
  pickVoice()
  // Chrome fills the voice list asynchronously.
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

// 'qc' (Québec voice), 'fr' (some other French voice, e.g. France), 'none'.
export function voiceKind() {
  pickVoice()
  return voiceIsQc ? 'qc' : voice ? 'fr' : 'none'
}

export function say(text, slow) {
  return new Promise((resolve) => {
    try {
      speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.lang = voice?.lang || 'fr-CA'
      if (voice) u.voice = voice
      u.rate = slow ? 0.6 : 0.92
      u.onend = resolve
      u.onerror = resolve
      speechSynthesis.speak(u)
    } catch { resolve() }
  })
}

export async function sayWords(text) {
  for (const w of text.replace(/[?!.,]/g, '').split(/\s+/).filter(Boolean)) {
    await say(w, true)
    await new Promise((r) => setTimeout(r, 250))
  }
}

/* ---------- in: SpeechRecognition ---------- */

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export const canListen = !!SR

// True while a recognition pass is running; the auto-updater waits for it.
let active = 0
export const isListening = () => active > 0

// How long the mic stays open. Browsers stop recognition at the first pause
// (iPhone very quickly) and give up if you don't start talking within a few
// seconds, so we run it in continuous mode and decide ourselves when you're done.
export const LISTEN_TIMING = {
  startMs: 10000,  // time to start speaking before "I didn't hear anything"
  pauseMs: 2200,   // silence after speech that counts as "done"
  maxMs: 30000,    // hard limit for one attempt (long tongue twisters fit)
  restarts: 4,     // times we reopen the mic if the browser closes it early
}

// Starts listening in fr-CA. Callbacks:
//   onPartial(text)        the transcript so far, while speaking
//   onFinal(alternatives)  array of transcripts, best guess first (once)
//   onError(code)          'not-allowed' | 'no-speech' | 'network' | 'language-not-supported' | 'aborted' | …
//   onEnd()                always called last, once
// Returns stop(): finish now and grade what was heard.
export function listen(callbacks) {
  // A still-playing Listen keeps the iPhone audio session busy and the mic
  // fails to start; it would also be heard by the recognizer.
  try { speechSynthesis.cancel() } catch { /* no speechSynthesis */ }
  return createListener(SR, LISTEN_TIMING, callbacks)
}

// The listening logic, separate from window so it can be tested with a fake
// recognizer (test/listen.test.js).
export function createListener(SRClass, timing, { onPartial, onFinal, onError, onEnd }) {
  const { startMs, pauseMs, maxMs, restarts } = timing
  let rec = null
  let finished = false
  let stopping = false   // we asked the recognizer to stop; its onend finishes
  let restartsLeft = restarts
  let committed = ''     // text from earlier sessions (after a restart)
  let current = ''       // text of the running session
  let alts = null        // alternatives, when the whole attempt is one result
  let heard = false
  const t0 = Date.now()
  let silenceTimer = null, startTimer = null, maxTimer = null, fallbackTimer = null
  active++

  const text = () => [committed, current].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()

  function finish(error) {
    if (finished) return
    finished = true
    active--
    ;[silenceTimer, startTimer, maxTimer, fallbackTimer].forEach(clearTimeout)
    if (rec) { rec.onresult = rec.onerror = rec.onend = null; try { rec.abort() } catch { /* gone */ } }
    const said = text()
    if (said) onFinal(alts && !committed ? alts : [said])
    else if (error) onError(error)
    else onError('no-speech')
    onEnd()
  }

  // Ask the recognizer to stop (it then sends its last result and onend). Some
  // iPhone versions never send onend, so finish anyway shortly after.
  function stop() {
    if (finished || stopping) return
    stopping = true
    try { rec?.stop() } catch { finish(); return }
    fallbackTimer = setTimeout(() => finish(), 1200)
  }

  function armSilence() {
    clearTimeout(silenceTimer)
    silenceTimer = setTimeout(stop, pauseMs)
  }

  function start() {
    rec = new SRClass()
    rec.lang = 'fr-CA'
    rec.interimResults = true
    rec.continuous = true
    rec.maxAlternatives = 5
    current = ''
    rec.onresult = (e) => {
      // Rebuild from every result of this session: Chrome sends one result per
      // phrase, iPhone keeps rewriting a single growing result.
      const parts = []
      for (let i = 0; i < e.results.length; i++) parts.push(e.results[i][0].transcript)
      current = parts.join(' ')
      alts = e.results.length === 1 && e.results[0].isFinal ? [...e.results[0]].map((a) => a.transcript) : null
      if (text()) {
        if (!heard) { heard = true; clearTimeout(startTimer) }
        onPartial(text())
        armSilence()
      }
    }
    rec.onerror = (e) => {
      // no-speech / aborted after an early close are handled by onend (restart);
      // anything else (mic blocked, no network, language) ends the attempt.
      if (e.error === 'no-speech' || (e.error === 'aborted' && !stopping)) return
      if (!stopping) finish(e.error)
    }
    rec.onend = () => {
      if (stopping) { finish(); return }
      // The browser closed the mic by itself. Keep what it heard and reopen,
      // unless time is up or we already restarted too often.
      committed = text()
      current = ''
      const left = maxMs - (Date.now() - t0)
      if (restartsLeft > 0 && left > 500 && (heard || Date.now() - t0 < startMs)) {
        restartsLeft--
        try { start() } catch { finish() }
      } else {
        finish()
      }
    }
    rec.start()
  }

  try { start() } catch { finish('start-failed'); return () => {} }
  startTimer = setTimeout(() => { if (!heard) stop() }, startMs)
  maxTimer = setTimeout(stop, maxMs)
  return stop
}
