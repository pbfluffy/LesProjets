import { useEffect, useRef, useState } from 'react'
import { UNITS, ORDER } from './content.js'
import { gradeBest, wordClasses } from './grade.js'
import { dueList } from './srs.js'
import { say, sayWords, voiceKind, canListen, listen, IS_IOS } from './speech.js'
import { useLang } from './LangContext.jsx'
import s from './App.module.css'

const POS_KEY = 'parle-pos'   // { u, i } — where the learner left off

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ }
}
function validPos(p) {
  return p && UNITS[p.u]?.items[p.i] ? p : { u: 0, i: 0 }
}

const MIC_ERRORS = {
  'not-allowed': 'micBlocked',
  'service-not-allowed': 'micBlocked',
  'no-speech': 'micNoSpeech',
  'network': 'micNetwork',
  'language-not-supported': 'micLang',
}

const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>

// best / srs / record come from useProgress (App), which also syncs them when signed in.
// jump = { u, i, n, review? }: a position to open (home-screen shortcut or the
// Weakest button); n changes on every request so the same phrase can be reopened,
// and review starts the review round there.
export default function SpeakView({ best, srs, record, jump, onWeakest }) {
  const { t } = useLang()
  const [pos, setPos] = useState(() => validPos(jump || load(POS_KEY, null)))
  const [said, setSaid] = useState('')
  const [result, setResult] = useState(null) // { pct, marks, heard }
  const [listening, setListening] = useState(false)
  const [micMsg, setMicMsg] = useState(null) // string key into STRINGS, or { key, code }
  const [micTrace, setMicTrace] = useState('') // recognizer events of a failed attempt
  const heardOnce = useRef(false) // an attempt on this page load gave words
  const [micOk, setMicOk] = useState(canListen)
  const [voice, setVoice] = useState('qc')
  const [mine, setMine] = useState(null)
  // Review round: Next goes to the next phrase that is due (srs.js) instead of
  // the next phrase in the unit. Leaving with a unit chip ends the round.
  const [reviewing, setReviewing] = useState(false)
  const [notice, setNotice] = useState(null)
  const [nextReview, setNextReview] = useState(null) // days until this phrase is due again
  const stopRef = useRef(null)
  const chipsRef = useRef(null)

  const unit = UNITS[pos.u]
  const levelName = t('level_' + unit.level)
  const [fr, soundsLike, english, tip] = unit.items[pos.i]
  const due = dueList(srs, UNITS, ORDER, Date.now())
  const isHere = (p) => p.u === pos.u && p.i === pos.i
  const dueLeft = due.filter((p) => !isHere(p)).length

  useEffect(() => {
    // Voices load late in Chrome; check again once they have.
    setVoice(voiceKind())
    const id = setTimeout(() => setVoice(voiceKind()), 1200)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => { save(POS_KEY, pos) }, [pos])
  // Keep the current unit's chip in view (13 units don't fit on a phone).
  useEffect(() => {
    const row = chipsRef.current
    const chip = row?.querySelector('[aria-pressed="true"]')
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' })
  }, [pos.u])
  useEffect(() => {
    if (!jump) return
    reset()
    setPos(validPos(jump))
    setReviewing(!!jump.review)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump])
  useEffect(() => () => stopRef.current?.(), [])
  useEffect(() => () => { if (mine) URL.revokeObjectURL(mine) }, [mine])

  function reset() {
    stopRef.current?.()
    setSaid('')
    setResult(null)
    setMicMsg(null)
    setNotice(null)
    setNextReview(null)
  }

  function startReview() {
    if (!due.length) return
    reset()
    setReviewing(true)
    setPos(due[0])
  }

  function pickUnit(k) {
    reset()
    setReviewing(false)
    setPos({ u: k, i: 0 })
  }

  function score(alternatives) {
    const r = gradeBest(fr, alternatives)
    if (!r) return
    setSaid(r.heard)
    setResult(r)
    setNextReview(record(`${pos.u}-${pos.i}`, r.pct).i)
  }

  function toggleMic() {
    if (listening) { stopRef.current?.(); return }
    setSaid('')
    setResult(null)
    setMicMsg(null)
    setListening(true)
    stopRef.current = listen({
      onPartial: (text) => setSaid(text),
      onFinal: (alts) => { heardOnce.current = true; score(alts) },
      onError: (code, trace) => {
        if (code === 'aborted') return
        setMicTrace(code === 'no-speech' ? trace : '')
        const key = MIC_ERRORS[code]
        setMicMsg(key ? key : { key: 'micError', code })
        // A blocked mic or an unsupported language won't fix itself: fall back
        // to the keyboard-mic box instead of offering a button that can't work.
        if (key === 'micBlocked' || key === 'micLang') setMicOk(false)
      },
      onEnd: () => { setListening(false); stopRef.current = null },
    })
  }

  function go(d) {
    if (reviewing && d > 0) {
      const next = due.find((p) => !isHere(p))
      reset()
      if (next) { setPos(next); return }
      setReviewing(false)
      // Phrases failed in this round (<50%) are due again today: say so
      // instead of "all done" while the Review chip still counts them.
      setNotice(due.length ? { key: 'reviewRetry', n: due.length } : 'reviewDone')
      return
    }
    reset()
    // Next / Previous walk the units in screen order (ORDER: easy → hard).
    setPos(({ u, i }) => {
      const k = ORDER.indexOf(u)
      i += d
      if (i >= UNITS[u].items.length) { u = ORDER[(k + 1) % ORDER.length]; i = 0 }
      if (i < 0) { u = ORDER[Math.max(0, k - 1)]; i = k === 0 ? 0 : UNITS[u].items.length - 1 }
      return { u, i }
    })
  }

  const pct = result?.pct ?? 0
  const verdict = pct >= 95 ? t('v95') : pct >= 85 ? t('v85') : pct >= 60 ? t('v60') : t('v0')
  const barColor = pct >= 85 ? 'var(--p-ok)' : pct >= 50 ? 'var(--p-mid)' : 'var(--p-red)'
  const note = micMsg
    ? (typeof micMsg === 'string' ? t(micMsg) : t(micMsg.key, { code: micMsg.code }))
    : listening ? t('micListening') : micOk ? t('micNote') : t('noMicNote')

  return (
    <>
      <div className={`${s.units} ${s.scroll}`} ref={chipsRef}>
        {due.length > 0 || reviewing
          ? <button className={s.weak} onClick={startReview} aria-pressed={reviewing} disabled={!due.length}>↻ {t('reviewDue', { n: due.length })}</button>
          : <button className={s.weak} onClick={onWeakest}>★ {t('weakest')}</button>}
        {ORDER.map((k) => (
          <button key={k} aria-pressed={!reviewing && k === pos.u} onClick={() => pickUnit(k)}>
            <span className={s.lvl} data-level={UNITS[k].level}>{UNITS[k].level}</span>{UNITS[k].name}
          </button>
        ))}
      </div>

      {notice && <p className={s.notice} role="status">{typeof notice === 'string' ? t(notice) : t(notice.key, { n: notice.n })}</p>}
      <section className={s.card} aria-live="polite">
        {reviewing && <p className={s.reviewBar}>↻ {dueLeft ? t('reviewing', { n: dueLeft }) : t('reviewLast')}</p>}
        <div className={s.meta}>
          <span><b className={s.lvl} data-level={unit.level} title={levelName}>{unit.level}</b>{unit.name} · {t('ofN', { i: pos.i + 1, n: unit.items.length })}</span>
          <span className={s.dots}>
            {unit.items.map((_, k) => {
              const b = best[`${pos.u}-${k}`]
              return <i key={k} className={`${b >= 85 ? s.g : b >= 50 ? s.m : ''} ${k === pos.i ? s.cur : ''}`} />
            })}
          </span>
        </div>

        <div className={`${s.phrase} ${s.fr}`} lang="fr-CA">
          {wordClasses(fr, result?.marks).map(({ w, c }, k) => (
            <span key={k}><span className={c ? s[c] : ''}>{w}</span>{' '}</span>
          ))}
        </div>
        <p className={s.sound}>{t('soundsLike')} <b lang="fr-CA">{soundsLike}</b></p>
        <p className={s.mean} lang="en">{english}</p>

        <div className={s.row}>
          <button className={s.play} onClick={() => say(fr, false)}><PlayIcon />{t('listen')}</button>
          <button onClick={() => say(fr, true)}>{t('slowly')}</button>
          <button onClick={() => sayWords(fr)}>{t('wordByWord')}</button>
        </div>
        {voice !== 'qc' && <p className={s.warn}>{voice === 'fr' ? t('voiceFr') : t('voiceNone')}</p>}

        {micOk && (
          <button
            className={`${s.mic} ${listening ? s.on : ''}`}
            onClick={toggleMic}
            aria-label={listening ? t('stop') : t('speakNow')}
            aria-pressed={listening}
          >
            {listening
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12z" /></svg>}
          </button>
        )}
        <p className={s.micnote}>{note}</p>
        {micMsg === 'micNoSpeech' && IS_IOS && heardOnce.current && (
          // iPhone's recognizer can go deaf after the first attempt; a reload
          // always brings it back (the phrase is saved in parle-pos).
          <p className={s.micnote}>
            {t('micStuck')}{' '}
            <button className={s.restart} onClick={() => window.location.reload()}>{t('micRestart')}</button>
          </p>
        )}
        {micMsg === 'micNoSpeech' && micTrace && <p className={s.trace}>mic: {micTrace}</p>}

        <form className={s.said} onSubmit={(e) => { e.preventDefault(); score([said]) }}>
          <input
            value={said}
            onChange={(e) => setSaid(e.target.value)}
            autoComplete="off" autoCapitalize="off" spellCheck="false" lang="fr-CA"
            placeholder={t('saidPlaceholder')}
            aria-label={t('saidPlaceholder')}
          />
          <button className={s.play} type="submit" disabled={!said.trim() || listening}>{t('check')}</button>
        </form>

        {result && (
          <div className={s.result}>
            <div className={s.score}><b>{pct}%</b><span>{verdict}</span></div>
            <div className={s.bar}><i style={{ width: `${pct}%`, background: barColor }} /></div>
            <div className={s.mean}>{t('heard', { s: result.heard })}</div>
            {nextReview !== null && (
              <div className={s.next}>{nextReview === 0 ? t('next0') : nextReview === 1 ? t('next1') : t('nextN', { n: nextReview })}</div>
            )}
          </div>
        )}

        <div className={s.tip}>
          <h2>{t('tipHead')}</h2>
          <p lang="en">{tip}</p>
        </div>

        <div className={s.self}>
          <label>
            {t('recordSelf')}
            <input
              type="file" accept="audio/*" capture="user" hidden
              onChange={(e) => { const f = e.target.files[0]; if (f) setMine(URL.createObjectURL(f)) }}
            />
          </label>
          {mine && <audio src={mine} controls />}
        </div>
        {micOk && <p className={s.fine}>{t('micPrivacy')}</p>}
      </section>

      <div className={s.nav}>
        <button onClick={() => go(-1)} disabled={pos.u === ORDER[0] && pos.i === 0}>{t('prev')}</button>
        <button className={s.play} onClick={() => go(1)}>{reviewing ? t('nextReviewBtn') : t('next')}</button>
      </div>
    </>
  )
}
