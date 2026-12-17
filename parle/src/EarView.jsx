import { useState } from 'react'
import { PAIRS } from './content.js'
import { say } from './speech.js'
import { useLang } from './LangContext.jsx'
import s from './App.module.css'

function newRound() {
  const pr = PAIRS[Math.floor(Math.random() * PAIRS.length)]
  return {
    ans: pr[Math.random() < 0.5 ? 0 : 1],
    order: Math.random() < 0.5 ? pr : [pr[1], pr[0]],
    picked: null,
  }
}

export default function EarView() {
  const { t } = useLang()
  const [round, setRound] = useState(newRound)
  const [tally, setTally] = useState({ ok: 0, n: 0 })
  const done = round.picked !== null

  function pick(w) {
    // After answering, the buttons replay each word so both can be compared.
    if (done) { say(w, true); return }
    setRound((r) => ({ ...r, picked: w }))
    setTally((x) => ({ ok: x.ok + (w === round.ans ? 1 : 0), n: x.n + 1 }))
  }

  const right = round.picked === round.ans
  const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" /></svg>

  return (
    <section className={s.card}>
      <div className={s.meta}>
        <span>{t('earMeta')}</span>
        <span>{tally.n > 0 && `${tally.ok} / ${tally.n}`}</span>
      </div>
      <p className={s.mean}>{t('earIntro')}</p>
      <div className={s.row}>
        <button className={s.play} onClick={() => say(round.ans, false)}><PlayIcon />{t('playWord')}</button>
        <button onClick={() => say(round.ans, true)}>{t('againSlow')}</button>
      </div>
      <div className={s.pair}>
        {round.order.map((w) => {
          const cls = !done ? '' : w === round.ans ? s.right : w === round.picked ? s.wrong : ''
          return <button key={w} className={cls} lang="fr-CA" onClick={() => pick(w)}>{w}</button>
        })}
      </div>
      <div className={s.tip} aria-live="polite">
        <h2>{!done ? t('earHead') : right ? t('correct') : t('itWas', { w: round.ans })}</h2>
        <p>{done ? t('earAfter') : t('earTip')}</p>
      </div>
      <div className={s.nav} style={{ margin: '18px 0 0' }}>
        <span />
        <button className={s.play} onClick={() => setRound(newRound())}>{t('nextPair')}</button>
      </div>
    </section>
  )
}
