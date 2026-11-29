import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../lib/sound.js'

/** Fixed night sky with twinkling pixel stars. */
export function StarField() {
  const stars = useMemo(() => Array.from({ length: 90 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: Math.random() > 0.88 ? 'big' : Math.random() > 0.5 ? 'mid' : 'small',
    color: ['#ffffff', '#ffffff', '#ffd84d', '#ff4fa3', '#2e8bff'][Math.floor(Math.random() * 5)],
    delay: Math.random() * 4,
    dur: 1.6 + Math.random() * 3,
  })), [])
  return (
    <div className="starfield" aria-hidden="true">
      {stars.map(s => (
        <i key={s.id} className={`star ${s.size}`}
          style={{ left: `${s.left}%`, top: `${s.top}%`, '--c': s.color, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }} />
      ))}
      <div className="moon" />
    </div>
  )
}

/** Burst of square pixel confetti from the centre of its container. */
export function Confetti({ fire, count = 70 }) {
  const [bursts, setBursts] = useState([])
  useEffect(() => {
    if (!fire) return
    const id = fire
    const pieces = Array.from({ length: count }, (_, i) => {
      const angle = Math.random() * Math.PI * 2
      const dist = 120 + Math.random() * 260
      return {
        i, dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist * 0.8 - 120,
        rot: Math.random() * 720 - 360, size: [6, 8, 10, 12][Math.floor(Math.random() * 4)],
        color: ['#ff4fa3', '#ffd84d', '#2e8bff', '#ffffff'][i % 4], delay: Math.random() * 0.15,
      }
    })
    setBursts(b => [...b, { id, pieces }])
    const t = setTimeout(() => setBursts(b => b.filter(x => x.id !== id)), 2200)
    return () => clearTimeout(t)
  }, [fire, count])
  return (
    <div className="confetti" aria-hidden="true">
      {bursts.flatMap(b => b.pieces.map(p => (
        <i key={`${b.id}-${p.i}`} style={{
          '--dx': `${p.dx}px`, '--dy': `${p.dy}px`, '--rot': `${p.rot}deg`,
          width: p.size, height: p.size, background: p.color, animationDelay: `${p.delay}s`,
        }} />
      )))}
    </div>
  )
}

/** Retro dialogue typewriter. Tap to skip. */
export function Typewriter({ text, speed = 28, instant = false, onDone }) {
  const [n, setN] = useState(instant ? text.length : 0)
  const done = useRef(instant)
  useEffect(() => {
    if (instant) { setN(text.length); return }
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
  }, [text, instant])
  const skip = () => { if (!done.current) { done.current = true; setN(text.length); onDone?.() } }
  const finished = n >= text.length
  return (
    <p className="typewriter" onClick={skip} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <span aria-hidden="true" className="ghost">{text.slice(n)}</span>
      {finished && <span className="caret" aria-hidden="true">▼</span>}
    </p>
  )
}

/** Accessible pixel modal. */
export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('no-scroll') }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal pixel-box ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn tiny ghost" onClick={() => { sfx.click(); onClose?.() }} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function LevelUp({ level, onClose }) {
  useEffect(() => {
    if (!level) return
    sfx.levelUp()
    const t = setTimeout(onClose, 4200)
    return () => clearTimeout(t)
  }, [level, onClose])
  if (!level) return null
  return (
    <div className="levelup" onClick={onClose} role="alert">
      <div className="rays" />
      <div className="levelup-inner">
        <div className="lu-title">LEVEL UP!</div>
        <div className="lu-level">LV {level}</div>
        <div className="lu-sub">Ema grew stronger ✦ tap to continue</div>
      </div>
      <Confetti fire={level} count={110} />
    </div>
  )
}

export function Toast({ toast }) {
  if (!toast) return null
  return <div key={toast.id} className={`toast ${toast.kind || ''}`} role="status">{toast.text}</div>
}
