import { useState } from 'react'
import { useApp, go } from '../App.jsx'
import { store } from '../lib/store.js'
import { sfx } from '../lib/sound.js'
import { PixelKey } from '../components/Pixel.jsx'
import { Panel } from '../components/Fx.jsx'

export default function Login() {
  const { user, isOwner } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async e => {
    e.preventDefault()
    setBusy(true); setErr(''); sfx.click()
    try { await store.signIn(email.trim(), password); sfx.coin(); go('/') }
    catch (e2) { sfx.error(); setErr(e2.message || 'Login failed') }
    finally { setBusy(false) }
  }

  return (
    <section className="page narrow">
      <h1 className="page-title"><span className="grad-text">PLAYER 1</span></h1>
      <Panel tone="gold" as="form" className="login" onSubmit={submit}>
        <div className="center"><PixelKey size={6} /></div>
        {user && !isOwner && store.mode === 'supabase' && (
          <p className="warn-text">You're signed in, but this account isn't the owner yet. Run the owner SQL from the README.</p>
        )}
        {store.mode === 'demo' ? (
          <>
            <p>Demo mode: no password needed. Your quests are saved in this browser until you connect Supabase.</p>
            <button className="btn mega gold" disabled={busy}>▶ PRESS START</button>
          </>
        ) : (
          <>
            <label className="field-label" htmlFor="email">Email</label>
            <input id="email" className="pixel-input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
            <label className="field-label" htmlFor="pw">Password</label>
            <input id="pw" className="pixel-input" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
            {err && <p className="warn-text">✖ {err}</p>}
            <button className="btn mega gold" disabled={busy}>{busy ? 'LOADING…' : '▶ PRESS START'}</button>
          </>
        )}
        <p className="muted small center">Visitors don't need to log in — <a href="#/collection">browse the collection</a>.</p>
      </Panel>
    </section>
  )
}
