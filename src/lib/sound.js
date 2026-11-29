// Tiny chiptune synth — square/triangle waves via WebAudio, no audio files needed.
let ctx = null
let muted = (() => { try { return localStorage.getItem('esq-muted') === '1' } catch { return false } })()
const listeners = new Set()

export const isMuted = () => muted
export function setMuted(m) {
  muted = m
  try { localStorage.setItem('esq-muted', m ? '1' : '0') } catch { /* private mode */ }
  listeners.forEach(fn => fn(m))
}
export const onMuteChange = fn => (listeners.add(fn), () => listeners.delete(fn))

function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C() }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, start, dur, { type = 'square', vol = 0.08, slide = 0 } = {}) {
  const a = ac(); if (!a) return
  const t = a.currentTime + start
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t); o.stop(t + dur + 0.02)
}

function noise(start, dur, vol = 0.05) {
  const a = ac(); if (!a) return
  const len = Math.floor(a.sampleRate * dur)
  const buf = a.createBuffer(1, len, a.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = a.createBufferSource(), g = a.createGain()
  src.buffer = buf; g.gain.value = vol
  src.connect(g).connect(a.destination)
  src.start(a.currentTime + start)
}

const play = fn => (...args) => { if (!muted) fn(...args) }

export const sfx = {
  click: play(() => { tone(660, 0, 0.05); tone(990, 0.04, 0.05) }),
  blip: play(() => tone(1200 + Math.random() * 200, 0, 0.025, { vol: 0.03 })),
  shake: play(() => { for (let i = 0; i < 8; i++) tone(110 + (i % 2) * 30, i * 0.09, 0.08, { type: 'triangle', vol: 0.12 }); noise(0, 0.7, 0.03) }),
  reveal: play(() => {
    noise(0, 0.25, 0.08)
    ;[523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.1 + i * 0.07, 0.14))
    tone(1568, 0.48, 0.4, { vol: 0.06 })
  }),
  coin: play(() => { tone(988, 0, 0.08); tone(1319, 0.08, 0.3) }),
  levelUp: play(() => {
    const seq = [523, 523, 523, 659, 784, 0, 659, 784, 1047]
    seq.forEach((f, i) => f && tone(f, i * 0.11, 0.12))
    ;[1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 1.05 + i * 0.05, 0.5, { vol: 0.04 }))
  }),
  star: play(() => { tone(1568, 0, 0.06); tone(2093, 0.06, 0.12) }),
  error: play(() => tone(220, 0, 0.25, { slide: -120 })),
  save: play(() => { tone(784, 0, 0.06, { type: 'triangle' }); tone(1175, 0.06, 0.1, { type: 'triangle' }) }),
}
