import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { sfx } from '../lib/sound.js'
import { mountScene, setSceneMood, timeOfDay, PALETTES } from '../lib/scene.js'
import { playerTitle, nextTitleLevel } from '../lib/game.js'

/** The living pixel world + CRT scanlines + vignette + cinema letterbox. */
export function World() {
  const ref = useRef(null)
  useEffect(() => mountScene(ref.current), [])
  return (
    <>
      <canvas ref={ref} className="world" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="scanlines" aria-hidden="true" />
      <div className="letterbox top" aria-hidden="true" />
      <div className="letterbox bottom" aria-hidden="true" />
      <div id="flash" className="flash" aria-hidden="true" />
    </>
  )
}

/* ---- cinema helpers ---- */
export function cinema(on) { document.body.classList.toggle('cinema', on) }
export function flash(color = '#ffffff') {
  const el = document.getElementById('flash'); if (!el) return
  el.style.setProperty('--flash', color)
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go')
}
export function quake(strength = 'big') {
  const el = document.querySelector('.app'); if (!el) return
  el.classList.remove('quake', 'quake-big'); void el.offsetWidth
  el.classList.add(strength === 'big' ? 'quake-big' : 'quake')
  setTimeout(() => el.classList.remove('quake', 'quake-big'), 700)
}

/** Burst of pixel confetti + star sparks from its container's centre. */
export function Confetti({ fire, count = 80, colors = ['#ff4fa3', '#ffd84d', '#2e8bff', '#ffffff', '#c6ff3d', '#4fffd2'] }) {
  const [bursts, setBursts] = useState([])
  useEffect(() => {
    if (!fire) return
    const id = fire
    const pieces = Array.from({ length: count }, (_, i) => {
      const angle = Math.random() * Math.PI * 2, dist = 140 + Math.random() * 300
      return {
        i, dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist * 0.85 - 140, rot: Math.random() * 720 - 360,
        size: [6, 8, 10, 12, 14][Math.floor(Math.random() * 5)], color: colors[i % colors.length], delay: Math.random() * 0.12, star: i % 7 === 0,
      }
    })
    setBursts(b => [...b, { id, pieces }])
    const t = setTimeout(() => setBursts(b => b.filter(x => x.id !== id)), 2400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fire])
  return (
    <div className="confetti" aria-hidden="true">
      {bursts.flatMap(b => b.pieces.map(p => (
        <i key={`${b.id}-${p.i}`} className={p.star ? 'spark' : ''} style={{
          '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': `${p.rot}deg`, '--c': p.color,
          width: p.size, height: p.size, background: p.star ? 'transparent' : p.color, animationDelay: `${p.delay}s`,
        }} />
      )))}
    </div>
  )
}

/** Retro dialogue typewriter. Tap to skip. */
export function Typewriter({ text, speed = 26, instant = false, onDone, start = true }) {
  const [n, setN] = useState(instant ? text.length : 0)
  const done = useRef(instant)
  useEffect(() => {
    if (instant) { setN(text.length); return }
    if (!start) { setN(0); return }
    done.current = false
    setN(0)
    let i = 0
    const t = setInterval(() => {
      i++
      setN(i)
      if (i % 3 === 0 && text[i] !== ' ') sfx.blip()
      if (i >= text.length) { clearInterval(t); done.current = true; onDone?.() }
    }, speed)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, instant, start])
  const skip = () => { if (!done.current) { done.current = true; setN(text.length); onDone?.() } }
  return (
    <p className="typewriter" onClick={skip} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <span aria-hidden="true" className="ghost">{text.slice(n)}</span>
      {n >= text.length && <span className="caret" aria-hidden="true">▼</span>}
    </p>
  )
}

/** Pointer-driven 3D tilt + holo foil position for trading cards. */
export function useTilt(max = 12) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia('(hover: none)').matches) return
    const move = e => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height
      el.style.setProperty('--ry', `${(px - 0.5) * max}deg`)
      el.style.setProperty('--rx', `${(0.5 - py) * max}deg`)
      el.style.setProperty('--hx', `${px * 100}%`)
      el.style.setProperty('--hy', `${py * 100}%`)
      el.classList.add('tilting')
    }
    const leave = () => { el.classList.remove('tilting'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg') }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [max])
  return ref
}

/** Sparkle trail behind the cursor (desktop only). */
export function SparkleCursor() {
  useEffect(() => {
    if (matchMedia('(hover: none)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let last = 0
    const cols = ['#ff4fa3', '#ffd84d', '#4fffd2', '#c6ff3d', '#ffffff']
    const move = e => {
      const now = performance.now(); if (now - last < 45) return; last = now
      const s = document.createElement('i')
      s.className = 'cursor-spark'
      s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`
      s.style.setProperty('--c', cols[Math.floor(Math.random() * cols.length)])
      s.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}px`)
      document.body.appendChild(s)
      setTimeout(() => s.remove(), 700)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return null
}

/** Accessible modal with an ornate pixel frame. */
export function Modal({ open, onClose, title, children, wide, tone = 'gold' }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('no-scroll') }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal frame tone-${tone} ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <Corners />
        <div className="frame-inner">
          <div className="modal-head">
            <h2 className="grad-text">{title}</h2>
            <button className="btn tiny ghost" onClick={() => { sfx.click(); onClose?.() }} aria-label="Close">✕</button>
          </div>
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  )
}

/** Ornate gem corners for any .frame. */
export const Corners = () => (<><i className="f-glow" /><i className="f-border" /><i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" /></>)

/** Glassy ornate panel. */
export function Panel({ children, tone = 'pink', className = '', as: Tag = 'div', ...rest }) {
  return (
    <Tag className={`frame tone-${tone} ${className}`} {...rest}>
      <Corners />
      <div className="frame-inner">{children}</div>
    </Tag>
  )
}

export function LevelUp({ level, onClose }) {
  useEffect(() => {
    if (!level) return
    sfx.levelUp(); cinema(true); setSceneMood({ warp: 1, dim: 0.3 }); flash('#ffd84d')
    const t = setTimeout(onClose, 4800)
    return () => { clearTimeout(t); cinema(false); setSceneMood({ warp: 0, dim: 0 }) }
  }, [level, onClose])
  if (!level) return null
  return (
    <div className="levelup" onClick={onClose} role="alert">
      <div className="rays" />
      <div className="levelup-inner">
        <div className="lu-title" data-text="LEVEL UP!">LEVEL UP!</div>
        <div className="lu-level">LV {level}</div>
        <div className="lu-sub">{playerTitle(level) !== playerTitle(level - 1) ? <>New title unlocked: <b>{playerTitle(level)}</b></> : nextTitleLevel(level) ? <>Next title unlocks at <b>LV {nextTitleLevel(level)}</b></> : <>You are <b>{playerTitle(level)}</b></>}</div>
        <div className="lu-tap">tap to continue</div>
      </div>
      <Confetti fire={level} count={130} />
    </div>
  )
}

export function Toast({ toast }) {
  if (!toast) return null
  return (
    <div key={toast.id} className={`toast ${toast.kind || ''}`} role="status">
      {toast.kind === 'xp' && <span className="toast-tag">ACHIEVEMENT</span>}
      {toast.text}
    </div>
  )
}

/** Title screen: once per session. Tap to start (also unlocks audio). */
export function Intro({ onDone }) {
  const [leaving, setLeaving] = useState(false)
  const pal = PALETTES[timeOfDay()]
  useEffect(() => {
    setSceneMood({ warp: 0.8, dim: 0.35 })
    const t = setTimeout(() => setSceneMood({ warp: 0.15, dim: 0.35 }), 1400)
    return () => clearTimeout(t)
  }, [])
  const go = () => {
    if (leaving) return
    sfx.start(); flash('#ffffff')
    setLeaving(true)
    setSceneMood({ warp: 1, dim: 0 })
    setTimeout(() => { setSceneMood({ warp: 0, dim: 0 }); onDone() }, 850)
  }
  useEffect(() => {
    const k = e => (e.key === 'Enter' || e.key === ' ') && go()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  return (
    <div className={`intro ${leaving ? 'leaving' : ''}`} onClick={go} role="button" tabIndex={0} aria-label="Press start">
      <div className="intro-inner">
        <div className="intro-kicker">✦ A DAILY CREATIVE ADVENTURE ✦</div>
        <h1 className="intro-title">
          <span className="it-small">EMA'S</span>
          <span className="it-big" data-text="SIDE">SIDE</span>
          <span className="it-big" data-text="QUESTS">QUESTS</span>
        </h1>
        <div className="intro-world">WORLD: {pal.name.toUpperCase()}</div>
        <div className="intro-start">▶ PRESS START</div>
      </div>
    </div>
  )
}
