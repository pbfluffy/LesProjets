import { useEffect, useMemo, useState } from 'react'
import { LangContext, makeT } from './LangContext.jsx'
import { readSharedLang, writeSharedLang } from '../../shared/sharedLang.js'
import SpeakView from './SpeakView.jsx'
import { useProgress } from './useProgress.js'
import { weakest } from './progress.js'
import { UNITS } from './content.js'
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
  const { best, record, user, sync, canSignIn, signIn, signOut } = useProgress()
  const [jump, setJump] = useState(() => (params.get('go') === 'weak' ? { ...weakest(best, UNITS), n: 0 } : null))

  useEffect(() => {
    // Drop the shortcut's query so a reload doesn't jump again.
    if (window.location.search) history.replaceState(null, '', window.location.pathname)
  }, [])

  const openWeakest = () => { setTab('speak'); setJump({ ...weakest(best, UNITS), n: Date.now() }) }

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
              <button className={s.tool} onClick={signOut} title={`${user.email || ''} · ${t('signOut')}`}>
                {user.photoURL
                  ? <img className={s.avatar} src={user.photoURL} alt="" referrerPolicy="no-referrer" />
                  : (user.displayName || '?').slice(0, 1)}
                <span className={s.syncDot} data-sync={sync} aria-label={t('sync_' + sync)} />
              </button>
            ) : (
              user === null && canSignIn && <button className={s.tool} onClick={signIn}>{t('signIn')}</button>
            )}
            <button className={s.tool} onClick={toggleLang} aria-label="Language">{lang === 'en' ? 'ไทย' : 'EN'}</button>
            <button className={`${s.tool} ${s.icon}`} onClick={toggleTheme} aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}>
              {/* SVG, not ☀/☾ text: iPhone draws those as colour emoji. */}
              {theme === 'dark'
                ? <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" strokeWidth="2" strokeLinecap="round" /></svg>
                : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" /></svg>}
            </button>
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
        <div hidden={tab !== 'speak'}><SpeakView best={best} record={record} jump={jump} onWeakest={openWeakest} /></div>
        <div hidden={tab !== 'ear'}><EarView /></div>
      </main>
    </LangContext.Provider>
  )
}
