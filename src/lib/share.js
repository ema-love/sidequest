// Pixel-style Instagram graphics drawn on <canvas>.
import { prettyDate, prettyMonth } from './dates.js'
import { categoryIcon } from '../data/quests/index.js'
import { coverOf } from './media.js'

const C = { night: '#1a0b2e', night2: '#2d1250', ink: '#0d0517', pink: '#ff4fa3', yellow: '#ffd84d', blue: '#2e8bff', white: '#ffffff', dim: '#b9a6d9' }
const FONT = '"Press Start 2P", monospace'
const DIFF_COLOR = { Easy: '#2bb673', Medium: C.yellow, 'Boss Level': C.pink }

async function ready() {
  try { await document.fonts.load(`24px ${FONT}`) } catch { /* fallback font */ }
}

function seeded(seed) {
  let s = 0
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

function sky(ctx, w, h, seed) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, C.ink); g.addColorStop(0.5, C.night); g.addColorStop(1, C.night2)
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  const rnd = seeded(seed)
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(rnd() * w / 6) * 6, y = Math.floor(rnd() * h / 6) * 6
    const big = rnd() > 0.85
    ctx.fillStyle = [C.white, C.yellow, C.pink, C.blue][Math.floor(rnd() * 4)]
    ctx.globalAlpha = 0.4 + rnd() * 0.6
    if (big) { ctx.fillRect(x, y - 6, 6, 18); ctx.fillRect(x - 6, y, 18, 6) } else ctx.fillRect(x, y, 6, 6)
  }
  ctx.globalAlpha = 1
}

/** Chunky stepped pixel frame with a hard drop shadow. */
function pixelBox(ctx, x, y, w, h, { fill = C.night, border = C.white, shadow = C.ink, px = 8 } = {}) {
  ctx.fillStyle = shadow
  ctx.fillRect(x + px * 2, y + px * 2, w, h)
  ctx.fillStyle = border
  ctx.fillRect(x + px, y, w - px * 2, h)
  ctx.fillRect(x, y + px, w, h - px * 2)
  ctx.fillStyle = fill
  ctx.fillRect(x + px * 2, y + px, w - px * 4, h - px * 2)
  ctx.fillRect(x + px, y + px * 2, w - px * 2, h - px * 4)
}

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

function label(ctx, text, x, y, color, size = 22) {
  ctx.font = `${size}px ${FONT}`
  const w = ctx.measureText(text).width + 36, h = size + 30
  pixelBox(ctx, x, y, w, h, { fill: color, border: C.ink, shadow: C.ink, px: 4 })
  ctx.fillStyle = color === C.yellow ? C.ink : C.white
  ctx.fillText(text, x + 18, y + h / 2 + size / 2 - 2)
  return w
}

// Emoji don't render in the pixel font, so draw them in the system emoji font.
const emoji = (ctx, e, x, y, size) => { ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.fillText(e, x, y) }
const plain = s => s.replace(/[\p{Extended_Pictographic}‍️]/gu, '').replace(/\s+/g, ' ').trim()

const toBlob = canvas => new Promise(r => canvas.toBlob(r, 'image/png'))

/** 1080×1080 card for today's quest. */
export async function questCard(row) {
  await ready()
  const S = 1080, cv = Object.assign(document.createElement('canvas'), { width: S, height: S })
  const ctx = cv.getContext('2d')
  ctx.imageSmoothingEnabled = false
  sky(ctx, S, S, row.reveal_date)
  ctx.textBaseline = 'alphabetic'

  ctx.font = `40px ${FONT}`; ctx.fillStyle = C.ink
  const title = "EMA'S SIDE QUESTS"
  const tw = ctx.measureText(title).width
  ctx.fillText(title, (S - tw) / 2 + 6, 126)
  ctx.fillStyle = C.yellow; ctx.fillText(title, (S - tw) / 2, 120)
  ctx.font = `22px ${FONT}`; ctx.fillStyle = C.dim
  const sub = `TODAY'S SIDE QUEST · ${prettyDate(row.reveal_date)}`
  ctx.fillText(sub, (S - ctx.measureText(sub).width) / 2, 172)

  let x = 90
  x += label(ctx, plain(row.category).toUpperCase(), x, 220, C.blue, 20) + 28
  label(ctx, row.difficulty.toUpperCase(), x, 220, DIFF_COLOR[row.difficulty], 20)

  // dialogue box
  const bx = 70, by = 320, bw = S - 140, bh = 520
  pixelBox(ctx, bx, by, bw, bh, { fill: C.night, border: C.white, px: 10 })
  ctx.fillStyle = C.pink; ctx.fillRect(bx + 40, by - 10, 260, 46)
  ctx.font = `20px ${FONT}`; ctx.fillStyle = C.white; ctx.fillText('QUEST GET!', bx + 62, by + 22)
  emoji(ctx, categoryIcon(row.category), bx + bw - 120, by + 100, 64)

  let size = 34, lines
  do {
    ctx.font = `${size}px ${FONT}`
    lines = wrap(ctx, plain(row.title), bw - 140)
    size -= 2
  } while (lines.length * (size * 1.7) > bh - 150 && size > 18)
  const lh = (size + 2) * 1.75
  const ty = by + 60 + Math.max(60, (bh - 80 - lines.length * lh) / 2) + size
  ctx.fillStyle = C.white
  lines.forEach((l, i) => ctx.fillText(l, bx + 60, ty + i * lh))
  ctx.fillStyle = C.yellow; ctx.fillText('▼', bx + bw - 90, by + bh - 50)

  if (row.hook) {
    ctx.font = `20px ${FONT}`
    const hl = wrap(ctx, `“${plain(row.hook)}”`, S - 200).slice(0, 2)
    ctx.fillStyle = C.pink
    hl.forEach((l, i) => ctx.fillText(l, (S - ctx.measureText(l).width) / 2, 920 + i * 38))
  }
  ctx.font = `18px ${FONT}`; ctx.fillStyle = C.dim
  const foot = '▶ PRESS START ON YOUR OWN SIDE QUEST'
  ctx.fillText(foot, (S - ctx.measureText(foot).width) / 2, 1030)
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

/** Cover-fit + pixelate an image into a tile. */
function drawPixelated(ctx, src, x, y, w, h, block = 6) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height
  const scale = Math.max(w / sw, h / sh)
  const cw = w / scale, ch = h / scale
  const small = Object.assign(document.createElement('canvas'), { width: Math.ceil(w / block), height: Math.ceil(h / block) })
  const sctx = small.getContext('2d')
  sctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, small.width, small.height)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, h)
}

/** 1080×1350 collage of a month's completed quests. */
export async function monthlyRecap(monthKey, rows, statsLine) {
  await ready()
  const W = 1080, H = 1350
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H })
  const ctx = cv.getContext('2d')
  sky(ctx, W, H, monthKey)

  ctx.font = `30px ${FONT}`; ctx.fillStyle = C.pink
  const t1 = 'MONTHLY RECAP'
  ctx.fillText(t1, (W - ctx.measureText(t1).width) / 2, 92)
  ctx.font = `46px ${FONT}`
  const t2 = prettyMonth(monthKey).toUpperCase()
  ctx.fillStyle = C.ink; ctx.fillText(t2, (W - ctx.measureText(t2).width) / 2 + 6, 170)
  ctx.fillStyle = C.yellow; ctx.fillText(t2, (W - ctx.measureText(t2).width) / 2, 164)
  ctx.font = `18px ${FONT}`; ctx.fillStyle = C.white
  ctx.fillText(statsLine, (W - ctx.measureText(statsLine).width) / 2, 218)

  const items = rows.slice(0, 16)
  const n = Math.max(items.length, 1)
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4
  const gridRows = Math.ceil(n / cols)
  const top = 260, bottom = H - 110, gap = 26
  const tile = Math.min((W - 120 - gap * (cols - 1)) / cols, (bottom - top - gap * (gridRows - 1)) / gridRows)
  const gx = (W - (tile * cols + gap * (cols - 1))) / 2

  const sources = await Promise.all(items.map(async r => {
    const c = coverOf(r)
    if (!c) return null
    return c.kind === 'image' ? loadImage(c.url) : videoFrame(c.url)
  }))

  items.forEach((r, i) => {
    const x = gx + (i % cols) * (tile + gap), y = top + Math.floor(i / cols) * (tile + gap)
    const border = [C.pink, C.yellow, C.blue][i % 3]
    pixelBox(ctx, x, y, tile, tile, { fill: C.night2, border, px: 6 })
    const ix = x + 12, iy = y + 12, is = tile - 24
    let drawn = false
    if (sources[i]) { try { drawPixelated(ctx, sources[i], ix, iy, is, is, Math.max(3, Math.round(is / 90))); drawn = true } catch { /* tainted */ } }
    if (!drawn) {
      ctx.fillStyle = C.night; ctx.fillRect(ix, iy, is, is)
      emoji(ctx, categoryIcon(r.category), ix + is / 2 - is * 0.18, iy + is / 2 + is * 0.12, is * 0.36)
    }
    // date tag
    ctx.font = `${Math.min(24, Math.max(10, Math.round(tile / 18)))}px ${FONT}`
    const d = prettyDate(r.reveal_date).split(' ').slice(0, 2).join(' ')
    const dw = ctx.measureText(d).width + 16
    const th = Math.min(44, tile / 9)
    ctx.fillStyle = C.ink; ctx.fillRect(ix, iy + is - th, dw, th)
    ctx.fillStyle = C.yellow; ctx.fillText(d, ix + 8, iy + is - th / 3.2)
    if (r.favourite) emoji(ctx, '⭐', ix + is - tile / 7, iy + tile / 7, tile / 9)
  })
  if (!items.length) {
    ctx.font = `22px ${FONT}`; ctx.fillStyle = C.white
    const e = 'NO QUESTS COMPLETED YET'
    ctx.fillText(e, (W - ctx.measureText(e).width) / 2, H / 2)
  }
  ctx.font = `18px ${FONT}`; ctx.fillStyle = C.dim
  const foot = "EMA'S SIDE QUESTS ★ ONE QUEST A DAY"
  ctx.fillText(foot, (W - ctx.measureText(foot).width) / 2, H - 48)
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
