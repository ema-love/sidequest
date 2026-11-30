// Instagram graphics, painted in the same living pixel world as the app.
import { prettyDate, prettyMonth } from './dates.js'
import { categoryIcon } from '../data/quests/index.js'
import { coverOf } from './media.js'
import { paintSceneStill, timeOfDay } from './scene.js'

const C = { ink: '#0a0418', pink: '#ff4fa3', gold: '#ffd84d', blue: '#2e8bff', white: '#ffffff', mint: '#4fffd2', lime: '#c6ff3d', uv: '#7b2cff', coral: '#ff7a59', dim: '#c5b4ea' }
const FONT = '"Press Start 2P", monospace'
const RAR = {
  Easy: { r1: C.mint, r2: C.lime, label: 'EASY', gems: 1 },
  Medium: { r1: C.blue, r2: C.uv, label: 'MEDIUM', gems: 2 },
  'Boss Level': { r1: C.gold, r2: C.pink, label: 'BOSS LEVEL', gems: 3 },
}

async function ready() { try { await document.fonts.load(`24px ${FONT}`) } catch { /* fallback */ } }
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const toBlob = canvas => new Promise(r => canvas.toBlob(r, 'image/png'))
const emoji = (ctx, e, x, y, size) => { ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.fillText(e, x, y) }
const plain = s => s.replace(/[\p{Extended_Pictographic}‍️]/gu, '').replace(/\s+/g, ' ').trim()

function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/), lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w } else line = test
  }
  if (line) lines.push(line)
  return lines
}

/** Notched panel with rarity rings: r1 / ink / r2, plus a soft glow. */
function card(ctx, x, y, w, h, r1, r2, n = 12) {
  ctx.save()
  ctx.shadowColor = r1; ctx.shadowBlur = 60
  ctx.fillStyle = r1; notched(ctx, x, y, w, h, n); ctx.fill()
  ctx.restore()
  ctx.fillStyle = C.ink; notched(ctx, x + 8, y + 8, w - 16, h - 16, n); ctx.fill()
  ctx.fillStyle = r2; notched(ctx, x + 16, y + 16, w - 32, h - 32, n); ctx.fill()
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, '#24104f'); g.addColorStop(1, '#0a0418')
  ctx.fillStyle = g; notched(ctx, x + 22, y + 22, w - 44, h - 44, n); ctx.fill()
}
function notched(ctx, x, y, w, h, n) {
  const s = n / 2
  ctx.beginPath()
  ctx.moveTo(x + n, y); ctx.lineTo(x + w - n, y); ctx.lineTo(x + w - n, y + s); ctx.lineTo(x + w - s, y + s); ctx.lineTo(x + w - s, y + n); ctx.lineTo(x + w, y + n)
  ctx.lineTo(x + w, y + h - n); ctx.lineTo(x + w - s, y + h - n); ctx.lineTo(x + w - s, y + h - s); ctx.lineTo(x + w - n, y + h - s); ctx.lineTo(x + w - n, y + h)
  ctx.lineTo(x + n, y + h); ctx.lineTo(x + n, y + h - s); ctx.lineTo(x + s, y + h - s); ctx.lineTo(x + s, y + h - n); ctx.lineTo(x, y + h - n)
  ctx.lineTo(x, y + n); ctx.lineTo(x + s, y + n); ctx.lineTo(x + s, y + s); ctx.lineTo(x + n, y + s); ctx.closePath()
}
function gem(ctx, x, y, s, fill, dark) {
  const p = [[2, 0], [3, 0], [4, 0], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]]
  for (const [px, py] of p) { ctx.fillStyle = py >= 3 && px >= 3 ? dark : px === 2 && py === 1 ? '#fff' : fill; ctx.fillRect(x + px * s, y + py * s, s, s) }
}
/** Big extruded gradient title. */
function title(ctx, text, cx, y, size) {
  ctx.font = `${size}px ${FONT}`
  const w = ctx.measureText(text).width, x = cx - w / 2
  ctx.fillStyle = C.ink; ctx.fillText(text, x, y + size * 0.28)
  ctx.fillStyle = C.uv; ctx.fillText(text, x, y + size * 0.15)
  const g = ctx.createLinearGradient(0, y - size, 0, y)
  g.addColorStop(0, '#fff7d1'); g.addColorStop(0.4, C.gold); g.addColorStop(0.7, C.coral); g.addColorStop(1, C.pink)
  ctx.fillStyle = g; ctx.fillText(text, x, y)
}
function centered(ctx, text, cx, y, color, size) {
  ctx.font = `${size}px ${FONT}`
  const w = ctx.measureText(text).width
  ctx.fillStyle = C.ink; ctx.fillText(text, cx - w / 2 + 3, y + 3)
  ctx.fillStyle = color; ctx.fillText(text, cx - w / 2, y)
}
function dimBand(ctx, y0, y1, a = 0.55) {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, 'rgba(10,4,24,0)'); g.addColorStop(0.3, `rgba(10,4,24,${a})`); g.addColorStop(0.7, `rgba(10,4,24,${a})`); g.addColorStop(1, 'rgba(10,4,24,0)')
  ctx.fillStyle = g; ctx.fillRect(0, y0, ctx.canvas.width, y1 - y0)
}

/** 1080×1080 card for today's quest. */
export async function questCard(row) {
  await ready()
  const S = 1080, cv = mk(S, S), ctx = cv.getContext('2d')
  paintSceneStill(cv, 216, 216, timeOfDay(), row.reveal_date)
  ctx.imageSmoothingEnabled = false
  const r = RAR[row.difficulty]
  dimBand(ctx, 0, 230, 0.6)
  title(ctx, "EMA'S SIDE QUESTS", S / 2, 120, 44)
  centered(ctx, `TODAY'S SIDE QUEST · ${prettyDate(row.reveal_date)}`, S / 2, 182, C.mint, 20)

  const x = 90, y = 240, w = S - 180, h = 620
  card(ctx, x, y, w, h, r.r1, r.r2)
  // top row
  emoji(ctx, categoryIcon(row.category), x + 50, y + 92, 40)
  ctx.font = `20px ${FONT}`; ctx.fillStyle = r.r1; ctx.fillText(plain(row.category).toUpperCase(), x + 110, y + 82)
  // banner
  const bg = ctx.createLinearGradient(x, 0, x + w, 0); bg.addColorStop(0, r.r1); bg.addColorStop(1, r.r2)
  ctx.fillStyle = bg; ctx.fillRect(x + 22, y + 116, w - 44, 54)
  ctx.font = `20px ${FONT}`; ctx.fillStyle = C.ink; ctx.fillText('QUEST GET!', x + 50, y + 153)
  // quest text
  let size = 34, lines
  do { ctx.font = `${size}px ${FONT}`; lines = wrap(ctx, plain(row.title), w - 120); size -= 2 } while (lines.length * size * 1.8 > 300 && size > 18)
  const lh = (size + 2) * 1.8
  const ty = y + 200 + Math.max(0, (310 - lines.length * lh) / 2) + size
  lines.forEach((l, i) => { ctx.fillStyle = C.ink; ctx.fillText(l, x + 60 + 3, ty + i * lh + 3); ctx.fillStyle = C.white; ctx.fillText(l, x + 60, ty + i * lh) })
  // foot
  ctx.fillStyle = 'rgba(255,255,255,.18)'
  for (let k = x + 50; k < x + w - 50; k += 20) ctx.fillRect(k, y + h - 110, 10, 3)
  for (let i = 0; i < 3; i++) gem(ctx, x + 56 + i * 44, y + h - 82, 5, i < r.gems ? r.r1 : '#3a2a5a', i < r.gems ? r.r2 : '#241640')
  ctx.font = `20px ${FONT}`; ctx.fillStyle = r.r1; ctx.fillText(r.label, x + 210, y + h - 56)
  ctx.fillStyle = C.gold; const xp = { Easy: 50, Medium: 100, 'Boss Level': 250 }[row.difficulty]
  const xs = `+${xp} XP`; ctx.fillText(xs, x + w - 60 - ctx.measureText(xs).width, y + h - 56)

  dimBand(ctx, 880, 1080, 0.65)
  if (row.hook) {
    ctx.font = `22px ${FONT}`
    wrap(ctx, `“${plain(row.hook)}”`, S - 180).slice(0, 2).forEach((l, i) => centered(ctx, l, S / 2, 940 + i * 40, C.white, 22))
  }
  centered(ctx, '▶ PRESS START ON YOUR OWN SIDE QUEST', S / 2, 1040, C.lime, 16)
  return toBlob(cv)
}

function loadImage(src) {
  return new Promise(res => {
    const img = new Image(); img.crossOrigin = 'anonymous'
    const t = setTimeout(() => res(null), 8000)
    img.onload = () => { clearTimeout(t); res(img) }; img.onerror = () => { clearTimeout(t); res(null) }
    img.src = src
  })
}
function videoFrame(src) {
  return new Promise(res => {
    const v = document.createElement('video')
    v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.preload = 'auto'
    const t = setTimeout(() => res(null), 8000)
    v.onloadeddata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2) }
    v.onseeked = () => { clearTimeout(t); res(v) }
    v.onerror = () => { clearTimeout(t); res(null) }
    v.src = src
  })
}
function drawCover(ctx, src, x, y, w, h) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height
  const scale = Math.max(w / sw, h / sh), cw = w / scale, ch = h / scale
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, x, y, w, h)
}

/** 1080×1350 collage of a month's completed quests, as trading cards. */
export async function monthlyRecap(monthKey, rows, statsLine) {
  await ready()
  const W = 1080, H = 1350, cv = mk(W, H), ctx = cv.getContext('2d')
  paintSceneStill(cv, 216, 270, 'evening', monthKey)
  dimBand(ctx, 0, 270, 0.65)
  centered(ctx, 'MONTHLY RECAP', W / 2, 80, C.mint, 24)
  title(ctx, prettyMonth(monthKey).toUpperCase(), W / 2, 168, 50)
  centered(ctx, statsLine, W / 2, 228, C.white, 18)

  const items = rows.slice(0, 16), n = Math.max(items.length, 1)
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4
  const gridRows = Math.ceil(n / cols)
  const top = 270, bottom = H - 120, gap = 30
  const tile = Math.min((W - 120 - gap * (cols - 1)) / cols, (bottom - top - gap * (gridRows - 1)) / gridRows)
  const gx = (W - (tile * cols + gap * (cols - 1))) / 2
  const sources = await Promise.all(items.map(async r => { const c = coverOf(r); if (!c) return null; return c.kind === 'image' ? loadImage(c.url) : videoFrame(c.url) }))

  items.forEach((r, i) => {
    const x = gx + (i % cols) * (tile + gap), y = top + Math.floor(i / cols) * (tile + gap)
    const rr = RAR[r.difficulty]
    card(ctx, x, y, tile, tile, rr.r1, rr.r2, Math.max(6, tile / 30))
    const pad = Math.max(16, tile * 0.06), ix = x + pad, iy = y + pad, is = tile - pad * 2
    let drawn = false
    if (sources[i]) { try { drawCover(ctx, sources[i], ix, iy, is, is); drawn = true } catch { /* tainted */ } }
    if (!drawn) emoji(ctx, categoryIcon(r.category), ix + is / 2 - is * 0.18, iy + is / 2 + is * 0.12, is * 0.36)
    const fs = Math.min(22, Math.max(10, Math.round(tile / 18)))
    ctx.font = `${fs}px ${FONT}`
    const d = prettyDate(r.reveal_date).split(' ').slice(0, 2).join(' ')
    const dw = ctx.measureText(d).width + 18, th = fs + 16
    ctx.fillStyle = C.ink; ctx.fillRect(ix, iy + is - th, dw, th)
    ctx.fillStyle = rr.r1; ctx.fillText(d, ix + 9, iy + is - 8)
    if (r.favourite) emoji(ctx, '⭐', ix + is - fs * 2.2, iy + fs * 2, fs * 1.6)
  })
  if (!items.length) centered(ctx, 'NO QUESTS CLEARED YET', W / 2, H / 2, C.white, 22)
  dimBand(ctx, H - 120, H, 0.6)
  centered(ctx, "EMA'S SIDE QUESTS ★ ONE QUEST A DAY", W / 2, H - 50, C.lime, 18)
  return toBlob(cv)
}

/** Share via the native sheet (Instagram on phones) or fall back to a download. */
export async function shareOrDownload(blob, filename, text) {
  const file = new File([blob], filename, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return 'shared' } catch (e) { if (e.name === 'AbortError') return 'cancelled' }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return 'downloaded'
}
