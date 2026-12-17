import { useEffect, useMemo, useState } from 'react'
import { LangContext, makeT } from './LangContext.jsx'
import { readSharedLang, writeSharedLang } from '../../shared/sharedLang.js'
import SpeakView from './SpeakView.jsx'
import EarView from './EarView.jsx'
import s from './App.module.css'

function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

export default function App() {
  const [lang, setLang] = useState(() => readSharedLang() || 'en')
  const [theme, setTheme] = useState(readTheme)
  const [tab, setTab] = useState('speak')
  const t = useMemo(() => makeT(lang), [lang])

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
        <div className={s.wrap}>
          <div className={s.logo} aria-hidden="true">P</div>
          <div className={s.title}>
            <h1>Parle!</h1>
            <p>{t('tagline')}</p>
          </div>
          <div className={s.tools}>
            <button className={s.tool} onClick={toggleLang} aria-label="Language">{lang === 'en' ? 'ไทย' : 'EN'}</button>
            <button className={s.tool} onClick={toggleTheme} aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}>
              {theme === 'dark' ? '☀' : '☾'}
            </button>
          </div>
          <div className={s.tabs} role="tablist">
            <button role="tab" aria-selected={tab === 'speak'} onClick={() => setTab('speak')}>{t('tabSpeak')}</button>
            <button role="tab" aria-selected={tab === 'ear'} onClick={() => setTab('ear')}>{t('tabEar')}</button>
          </div>
        </div>
      </header>
      <main className={s.wrap}>
        {/* Both stay mounted so the ear-training tally survives a tab switch. */}
        <div hidden={tab !== 'speak'}><SpeakView /></div>
        <div hidden={tab !== 'ear'}><EarView /></div>
      </main>
    </LangContext.Provider>
  )
}
