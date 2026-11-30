import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { store } from './lib/store.js'
import { dateKey } from './lib/dates.js'
import { effectiveStatus, stats as computeStats } from './lib/game.js'
import { isMuted, onMuteChange, setMuted, sfx } from './lib/sound.js'
import { World, LevelUp, Toast, Intro, SparkleCursor } from './components/Fx.jsx'
import { Speaker, NavIcon } from './components/Pixel.jsx'
import Today from './pages/Today.jsx'
import QuestLog from './pages/QuestLog.jsx'
import Collection from './pages/Collection.jsx'
import Login from './pages/Login.jsx'

const AppCtx = createContext(null)
export const useApp = () => useContext(AppCtx)

function useHashRoute() {
  const get = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0]
  const [route, setRoute] = useState(get)
  useEffect(() => {
    const on = () => { setRoute(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
export const go = path => { window.location.hash = path }

export default function App() {
  const route = useHashRoute()
  const [user, setUser] = useState(undefined)
  const [isOwner, setIsOwner] = useState(false)
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [muted, setMutedState] = useState(isMuted())
  const [toast, setToast] = useState(null)
  const [levelUp, setLevelUp] = useState(0)
  const [intro, setIntro] = useState(() => { try { return sessionStorage.getItem('esq-intro') !== '1' } catch { return true } })
  const endIntro = useCallback(() => { setIntro(false); try { sessionStorage.setItem('esq-intro', '1') } catch { /* */ } }, [])

  useEffect(() => onMuteChange(setMutedState), [])
  useEffect(() => {
    store.getUser().then(setUser)
    return store.onAuthChange(setUser)
  }, [])

  const notify = useCallback((text, kind) => {
    const id = Date.now()
    setToast({ id, text, kind })
    setTimeout(() => setToast(t => (t?.id === id ? null : t)), 2800)
  }, [])

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const owner = user ? await store.checkOwner() : false
      setIsOwner(owner)
      const data = await store.listAll()
      setRows(data)
      if (owner) {
        // Persist "skipped" for any past quest left in progress.
        const today = dateKey()
        data.filter(r => effectiveStatus(r, today) === 'skipped' && r.status !== 'skipped')
          .forEach(r => store.updateEntry(r.id, { status: 'skipped' }).catch(() => {}))
      }
    } catch (e) {
      console.error(e)
      setError(e.message || 'Could not reach the quest database.')
    } finally { setLoading(false) }
  }, [user])
  useEffect(() => { if (user !== undefined) load() }, [user, load])

  const upsertRow = useCallback(row => {
    setRows(rs => {
      const next = rs.some(r => r.id === row.id) ? rs.map(r => (r.id === row.id ? row : r)) : [row, ...rs]
      return next.sort((a, b) => (a.reveal_date < b.reveal_date ? 1 : -1))
    })
  }, [])

  const stats = useMemo(() => computeStats(rows), [rows])
  const ctx = { user, isOwner, rows, loading, error, reload: load, upsertRow, stats, notify, celebrateLevel: setLevelUp }

  const [base, param] = route.split('/').filter(Boolean)
  let page
  if (base === 'log') page = <QuestLog />
  else if (base === 'collection') page = <Collection openId={param} />
  else if (base === 'login') page = <Login />
  else page = <Today />

  const nav = [
    { href: '/', label: "Today's Quest", short: 'Quest', key: undefined, icon: 'chest' },
    { href: '/log', label: 'Quest Log', short: 'Log', key: 'log', icon: 'scroll' },
    { href: '/collection', label: 'My Collection', short: 'Trophies', key: 'collection', icon: 'trophy' },
  ]

  return (
    <AppCtx.Provider value={ctx}>
      <World />
      <SparkleCursor />
      <div className={`app ${intro ? 'behind-intro' : ''}`}>
        <header className="topbar">
          <a href="#/" className="logo" onClick={() => sfx.click()}>
            <span className="logo-top">EMA'S</span>
            <span className="logo-main grad-text">SIDE QUESTS</span>
          </a>
          <div className="top-actions">
            <button className="btn tiny ghost icon" onClick={() => { setMuted(!muted); if (muted) setTimeout(sfx.click, 0) }}
              aria-label={muted ? 'Turn sound on' : 'Mute sound'} title={muted ? 'Sound off' : 'Sound on'}>
              <Speaker muted={muted} />
            </button>
            {user
              ? <button className="btn tiny ghost" onClick={async () => { sfx.click(); await store.signOut(); go('/collection') }}>Log out</button>
              : <a className="btn tiny ghost" href="#/login" onClick={() => sfx.click()}>Log in</a>}
          </div>
        </header>
        {store.mode === 'demo' && (
          <div className="demo-banner">DEMO MODE · saved in this browser only · connect Supabase to go live</div>
        )}
        {error && <div className="error-banner">⚠ {error} <button className="btn tiny" onClick={load}>Retry</button></div>}
        <main key={base || 'home'} className="page-enter">{page}</main>
        <footer className="foot">★ ONE QUEST A DAY · PRESS START ★</footer>
      </div>
      <nav className="hotbar" aria-label="Main">
        {nav.map((n, i) => (
          <a key={n.href} href={`#${n.href}`} className={`slot ${base === n.key ? 'active' : ''}`}
            aria-current={base === n.key ? 'page' : undefined} onClick={() => sfx.click()} onMouseEnter={() => sfx.hover()}>
            <span className="slot-key">{i + 1}</span>
            <NavIcon name={n.icon} size={3} />
            <span className="slot-label"><span className="full">{n.label}</span><span className="short">{n.short}</span></span>
          </a>
        ))}
      </nav>
      <Toast toast={toast} />
      <LevelUp level={levelUp} onClose={() => setLevelUp(0)} />
      {intro && <Intro onDone={endIntro} />}
    </AppCtx.Provider>
  )
}
