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

// Starts one recognition pass in fr-CA. Callbacks:
//   onPartial(text)        interim transcript while speaking
//   onFinal(alternatives)  array of transcripts, best guess first
//   onError(code)          'not-allowed' | 'no-speech' | 'network' | 'language-not-supported' | …
//   onEnd()                always called last
// Returns a stop() function.
export function listen({ onPartial, onFinal, onError, onEnd }) {
  const rec = new SR()
  rec.lang = 'fr-CA'
  rec.interimResults = true
  rec.continuous = false
  rec.maxAlternatives = 5
  let finalSent = false
  let ended = false
  const done = () => { if (!ended) { ended = true; active-- } }
  active++
  let lastPartial = ''

  rec.onresult = (e) => {
    let interim = ''
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i]
      if (r.isFinal) {
        finalSent = true
        onFinal([...r].map((a) => a.transcript))
      } else {
        interim += r[0].transcript
      }
    }
    if (interim) { lastPartial = interim; onPartial(interim) }
  }
  rec.onerror = (e) => onError(e.error)
  rec.onend = () => {
    // Some browsers (iOS Safari) end without a final result when the user stops
    // early; grade the last interim text instead of losing it.
    if (!finalSent && lastPartial) onFinal([lastPartial])
    done()
    onEnd()
  }
  try { rec.start() } catch { done(); onError('start-failed'); onEnd() }
  return () => { try { rec.stop() } catch { /* already stopped */ } }
}
