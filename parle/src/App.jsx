import { useEffect, useMemo, useState } from 'react'
import { LangContext, makeT } from './LangContext.jsx'
import { readSharedLang, writeSharedLang } from '../../shared/sharedLang.js'
import SpeakView from './SpeakView.jsx'
import { useProgress } from './useProgress.js'
import { weakest } from './progress.js'
import { dueList } from './srs.js'
import { UNITS, ORDER } from './content.js'
import EarView from './EarView.jsx'
import s from './App.module.css'

// Home-screen shortcuts (manifest.json) open ?tab=ear or ?go=weak.
const params = new URLSearchParams(window.location.search)

function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

export default function App() {
  const [lang, setLang] = useState(() => readSharedLang() || 'en')
  const [theme, setTheme] = useState(readTheme)
  const [tab, setTab] = useState(params.get('tab') === 'ear' ? 'ear' : 'speak')
  const t = useMemo(() => makeT(lang), [lang])
  const { best, srs, record, user, sync, canSignIn, signIn, signOut } = useProgress()
  // "Weakest phrase" shortcut: phrases due for review come first (and start a
  // review round), then the weakest / first untried phrase.
  const [jump, setJump] = useState(() => {
    if (params.get('go') !== 'weak') return null
    const due = dueList(srs, UNITS, ORDER, Date.now())
    return due.length ? { ...due[0], review: true, n: 0 } : { ...weakest(best, UNITS, ORDER), n: 0 }
  })

  useEffect(() => {
    // Drop the shortcut's query so a reload doesn't jump again.
    if (window.location.search) history.replaceState(null, '', window.location.pathname)
  }, [])

  const openWeakest = () => { setTab('speak'); setJump({ ...weakest(best, UNITS, ORDER), n: Date.now() }) }

  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const toggleLang = () => {
    const next = lang === 'en' ? 'th' : 'en'
    setLang(next)
    writeSharedLang(next)
  }
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.setAttribute('data-theme', next)
    // Plain string, never JSON: every app on the origin reads this key.
    try { localStorage.setItem('theme', next) } catch { /* storage blocked */ }
  }

  return (
    <LangContext.Provider value={{ lang, t }}>
      <header className={s.header}>
        <div className={`${s.wrap} ${s.top}`}>
          <img className={s.logo} src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
          <h1 className={s.title}>Parle!</h1>
          <div className={s.tools}>
            {user ? (
              <button className={`${s.tool} ${s.acct}`} onClick={signOut} title={`${user.email || ''} · ${t('signOut')}`}>
                {user.photoURL
                  ? <img className={s.avatar} src={user.photoURL} alt="" referrerPolicy="no-referrer" />
                  : (user.displayName || '?').slice(0, 1)}
                <span className={s.syncDot} data-sync={sync} aria-label={t('sync_' + sync)} />
              </button>
            ) : (
              user === null && canSignIn && <button className={s.tool} onClick={signIn}>{t('signIn')}</button>
            )}
            {/* Same control group as the other apps (stock-ranges, bill-splitter):
                language as TH/EN text, then a line-style sun/moon icon. */}
            <div className={s.toolGroup}>
              <button className={s.ctrl} onClick={toggleLang} title={lang === 'en' ? 'ภาษาไทย' : 'English'} aria-label="Language">
                {lang === 'en' ? 'TH' : 'EN'}
              </button>
              <button className={s.ctrl} onClick={toggleTheme} title={theme === 'dark' ? t('themeLight') : t('themeDark')} aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {theme === 'dark'
                    ? <><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></>
                    : <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />}
                </svg>
              </button>
            </div>
          </div>
          <p className={s.tagline}>{t('tagline')}</p>
          <div className={s.tabs} role="tablist">
            <button role="tab" aria-selected={tab === 'speak'} onClick={() => setTab('speak')}>{t('tabSpeak')}</button>
            <button role="tab" aria-selected={tab === 'ear'} onClick={() => setTab('ear')}>{t('tabEar')}</button>
          </div>
        </div>
      </header>
      <main className={s.wrap}>
        {/* Both stay mounted so the ear-training tally survives a tab switch. */}
        <div hidden={tab !== 'speak'}><SpeakView best={best} srs={srs} record={record} jump={jump} onWeakest={openWeakest} /></div>
        <div hidden={tab !== 'ear'}><EarView /></div>
      </main>
    </LangContext.Provider>
  )
}
