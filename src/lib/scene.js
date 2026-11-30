// =====================================================================
// The living pixel world behind everything.
// A low-res canvas (≈180px tall) upscaled with crisp pixels: dithered sky,
// a ringed planet, auroras, floating blossom islands with waterfalls,
// mountains, and a mirror sea that reflects the whole scene.
// The same renderer paints the Instagram graphics.
// =====================================================================

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }

export const PALETTES = {
  // Peach Soda — violet planet, gold rings, mint-teal sea
  morning: {
    name: 'Peach Soda',
    sky: ['#2a1457', '#5b2a8c', '#b4428f', '#ff6f91', '#ff9a76', '#ffc988', '#fff0b8'],
    planet: ['#2a0f5e', '#4b1fa8', '#7b2cff', '#a97bff', '#e2d1ff'], ring: ['#ffd84d', '#ff9a3c'], halo: '#ffe2f0',
    far: '#c4639e', farRim: '#ffd9b0', near: '#5a2380', nearRim: '#ffd84d',
    rock: ['#3a1866', '#5a2380', '#8a3fa8'], grass: ['#c6ff3d', '#7de05a'], blossom: ['#ff4fa3', '#ffd0e6'], crystal: '#4fffd2',
    water: ['#ff9ab8', '#4fd1c5', '#2a7c8f', '#1b3f6e'], shimmer: ['#fff5d6', '#ffffff', '#ffd84d'],
    cloud: ['#ffe6f2', '#ffb3d1', '#e07ab8'], stars: 0.15, aurora: null, fire: ['#fff3a0', '#ffffff'],
  },
  // Electric Candy — hot pink planet, lime rings, electric blue sky
  afternoon: {
    name: 'Electric Candy',
    sky: ['#0f2ab8', '#1f56e8', '#2e8bff', '#5fb4ff', '#a9dcff', '#ffd0f0', '#fff0c2'],
    planet: ['#8a0f4f', '#c2307a', '#ff4fa3', '#ff9fd0', '#fff0f8'], ring: ['#c6ff3d', '#4fffd2'], halo: '#ffffff',
    far: '#7a6cff', farRim: '#fff0c2', near: '#2f1fa0', nearRim: '#ff4fa3',
    rock: ['#1f1470', '#3d2bb0', '#6a5cff'], grass: ['#c6ff3d', '#4fffd2'], blossom: ['#ffd84d', '#fff6c8'], crystal: '#ff4fa3',
    water: ['#ffc8ec', '#2e8bff', '#1a5bd6', '#0b1f7a'], shimmer: ['#ffffff', '#c6ff3d', '#ffd0f0'],
    cloud: ['#ffffff', '#d6e2ff', '#9fb0ff'], stars: 0, aurora: null, fire: ['#ffffff', '#c6ff3d'],
  },
  // Ultraviolet Hour — tangerine planet, mint rings, chartreuse aurora
  evening: {
    name: 'Ultraviolet Hour',
    sky: ['#05020f', '#0e0526', '#1d0846', '#3d0f6b', '#7a1a86', '#c42a8c', '#ff5aa0'],
    planet: ['#7a1f3d', '#e2456f', '#ff7a59', '#ffb86b', '#ffe6b0'], ring: ['#4fffd2', '#c6ff3d'], halo: '#ff9ac8',
    far: '#3a0f5e', farRim: '#ff5aa0', near: '#160629', nearRim: '#ffd84d',
    rock: ['#12051f', '#2a0f4a', '#4a1f7a'], grass: ['#c6ff3d', '#4fffd2'], blossom: ['#ff4fa3', '#ffb0d8'], crystal: '#4fffd2',
    water: ['#ff5aa0', '#5a1680', '#250a4a', '#0a0420'], shimmer: ['#ffd84d', '#ff9ac8', '#4fffd2'],
    cloud: ['#4a1a6e', '#7a2a8e', '#c44a9e'], stars: 1, aurora: ['#c6ff3d', '#4fffd2', '#2e8bff'], fire: ['#c6ff3d', '#ff4fa3'],
  },
}

export function timeOfDay(d = new Date()) {
  const h = d.getHours()
  if (h >= 5 && h < 12) return 'morning'
  if (h >= 12 && h < 17) return 'afternoon'
  return 'evening'
}

function rng(seed) {
  let s = 0
  for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0
  s ||= 1
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c }

function put(d, W, x, y, c) {
  const o = (y * W + x) * 4
  d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255
}

/** Dithered vertical gradient. */
function gradientCanvas(w, h, stops) {
  const c = mk(w, h), ctx = c.getContext('2d'), img = ctx.createImageData(w, h)
  const cols = stops.map(hex), n = cols.length - 1
  for (let y = 0; y < h; y++) {
    const f = (y / Math.max(1, h - 1)) * n, i = Math.min(n - 1, Math.floor(f)), fr = f - i
    const k = Math.min(1, Math.max(0, (fr - 0.32) / 0.36)) // solid bands, dithered seams
    for (let x = 0; x < w; x++) put(img.data, w, x, y, k > bay(x, y) ? cols[i + 1] : cols[i])
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/** Gas giant with a tilted ring and a dithered halo. */
function planetSprite(r, pal) {
  const rx = r * 2.15, ry = r * 0.6, tilt = -0.32
  const w = Math.ceil(rx * 2 + 8), h = Math.ceil(r * 2.9 + 8)
  const c = mk(w, h), ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data
  const cx = w / 2, cy = h / 2, cos = Math.cos(tilt), sin = Math.sin(tilt)
  const body = pal.planet.map(hex), ring = pal.ring.map(hex), halo = hex(pal.halo)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x - cx + 0.5, dy = y - cy + 0.5
    const u = dx * cos + dy * sin, v = -dx * sin + dy * cos
    const e = Math.sqrt((u / rx) ** 2 + (v / ry) ** 2)
    const inRing = e > 0.7 && e < 1 && !(e > 0.83 && e < 0.87)
    const dist = Math.hypot(dx, dy), inBody = dist < r
    if (inRing && (v > 0 || !inBody)) {
      const shade = (u / rx + 1) / 2 // darker toward the right
      const col = e < 0.83 ? ring[0] : ring[1]
      if (v <= 0 && shade > 0.55 + bay(x, y) * 0.4) put(d, w, x, y, body[0])
      else put(d, w, x, y, col)
    } else if (inBody) {
      const light = (-dx * 0.62 - dy * 0.55) / r // -1..1
      const band = Math.sin((dy / r) * 7 + Math.sin(dx * 0.25) * 0.6) * 0.12
      let t = 0.52 + light * 0.42 + band
      // ring shadow across the body
      if (Math.abs(v) < ry * 0.25 && u > -rx * 0.3) t -= 0.18
      const f = Math.max(0, Math.min(0.999, t)) * (body.length - 1)
      const i = Math.floor(f)
      let col = (f - i) > bay(x, y) ? body[Math.min(body.length - 1, i + 1)] : body[i]
      if (dist > r - 1.2 && light > 0.25) col = body[body.length - 1]
      put(d, w, x, y, col)
    } else if (dist < r * 1.45) {
      const k = 1 - (dist - r) / (r * 0.45)
      if (k * 0.55 > bay(x, y)) put(d, w, x, y, halo)
    }
  }
  ctx.putImageData(img, 0, 0)
  return c
}

/** Mountain silhouette layer with rim light. */
function mountainCanvas(w, h, horizon, amp, base, col, rim, seed) {
  const R = rng(seed), p = [R() * 9, R() * 9, R() * 9, R() * 9]
  const c = mk(w, h), ctx = c.getContext('2d')
  const H = x => base + amp * (0.55 * Math.sin(x * 0.045 + p[0]) + 0.3 * Math.sin(x * 0.11 + p[1]) + 0.35 * Math.abs(Math.sin(x * 0.023 + p[2])) + 0.12 * Math.sin(x * 0.37 + p[3]))
  ctx.fillStyle = col
  const tops = []
  for (let x = 0; x < w; x++) { const t = Math.round(horizon - H(x)); tops.push(t); ctx.fillRect(x, t, 1, horizon - t + 1) }
  ctx.fillStyle = rim
  for (let x = 1; x < w - 1; x++) {
    if (tops[x] <= tops[x + 1]) ctx.fillRect(x, tops[x], 1, 1) // lit slope
    if (tops[x] < tops[x - 1] && tops[x] <= tops[x + 1]) ctx.fillRect(x, tops[x], 1, 2)
  }
  // dithered lit texture just under the ridge
  ctx.globalAlpha = 0.35
  for (let x = 0; x < w; x++) for (let k = 2; k < 7; k++) if (bay(x, tops[x] + k) < 0.5 - k * 0.06 && tops[x] <= tops[x + 1]) ctx.fillRect(x, tops[x] + k, 1, 1)
  ctx.globalAlpha = 1
  return c
}

/** Floating island: grass top, blossom trees, crystal underside. */
function islandSprite(wd, pal, seed) {
  const R = rng(seed)
  const hw = wd / 2, depth = Math.round(wd * 0.75)
  const w = wd + 2, h = depth + 14
  const c = mk(w, h), ctx = c.getContext('2d')
  const top = 10
  const rock = pal.rock
  for (let x = 0; x < wd; x++) {
    const k = 1 - ((x - hw + 0.5) / hw) ** 2
    const dpt = Math.max(1, Math.round(depth * k * (0.75 + R() * 0.25)))
    for (let y = 0; y < dpt; y++) {
      const shade = x < hw * 0.8 ? (y < 3 ? 2 : 1) : 0
      ctx.fillStyle = bay(x, y) < 0.3 && shade > 0 ? rock[shade - 1] : rock[shade]
      ctx.fillRect(x + 1, top + 2 + y, 1, 1)
    }
    if (R() > 0.82 && dpt > 4) { ctx.fillStyle = pal.crystal; ctx.fillRect(x + 1, top + 2 + dpt, 1, 1 + Math.floor(R() * 3)) }
  }
  // grass lip
  for (let x = 0; x < wd; x++) {
    ctx.fillStyle = pal.grass[0]; ctx.fillRect(x + 1, top, 1, 1)
    ctx.fillStyle = bay(x, 1) < 0.5 ? pal.grass[1] : pal.grass[0]; ctx.fillRect(x + 1, top + 1, 1, 1)
    if (R() > 0.7) { ctx.fillStyle = pal.grass[1]; ctx.fillRect(x + 1, top + 2, 1, 1) }
  }
  // blossom trees
  const trees = Math.max(1, Math.round(wd / 12))
  for (let i = 0; i < trees; i++) {
    const tx = Math.round(3 + R() * (wd - 6)), th = 3 + Math.floor(R() * 3)
    ctx.fillStyle = rock[0]; ctx.fillRect(tx, top - th, 1, th)
    const cr = 2 + Math.floor(R() * 2)
    for (let yy = -cr; yy <= cr; yy++) for (let xx = -cr - 1; xx <= cr + 1; xx++) {
      if ((xx * xx) / ((cr + 1) * (cr + 1)) + (yy * yy) / (cr * cr) > 1) continue
      ctx.fillStyle = (yy < 0 && xx < 1) || bay(tx + xx, yy + 9) < 0.2 ? pal.blossom[1] : pal.blossom[0]
      ctx.fillRect(tx + xx, top - th - cr + yy, 1, 1)
    }
  }
  return { canvas: c, fallX: Math.round(wd * (0.25 + R() * 0.5)) + 1, fallY: top + 2, depth }
}

function cloudSprite(w, h, pal, seed) {
  const R = rng(seed), c = mk(w, h), ctx = c.getContext('2d')
  const n = 4 + Math.floor(R() * 3)
  const blobs = Array.from({ length: n }, (_, i) => ({
    x: (w / (n + 1)) * (i + 1) + (R() - 0.5) * 4, y: h * 0.62 - R() * h * 0.3, r: h * (0.25 + R() * 0.25),
  }))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let inside = false, edge = 1
    for (const b of blobs) {
      const k = ((x - b.x) ** 2 + ((y - b.y) * 1.4) ** 2) / (b.r * b.r)
      if (k < 1) { inside = true; edge = Math.min(edge, k) }
    }
    if (!inside || y > h * 0.78) continue
    const low = y / h
    ctx.fillStyle = low > 0.62 ? pal.cloud[2] : low > 0.45 && bay(x, y) < low ? pal.cloud[1] : edge > 0.75 && low < 0.4 ? '#ffffff' : pal.cloud[0]
    if (edge > 0.75 && low < 0.4 && pal.cloud[0] === '#ffffff') ctx.fillStyle = pal.cloud[0]
    ctx.fillRect(x, y, 1, 1)
  }
  return c
}

/** A complete scene for a palette at a size. draw() is cheap; build() is done once. */
export class Scene {
  constructor(W, H, key = timeOfDay(), seed = 'ema') {
    this.W = W; this.H = H; this.key = key; this.pal = PALETTES[key]; this.seed = seed
    this.m = 10 // parallax margin
    this.build()
  }
  build() {
    const { W, H, pal, m } = this
    const R = rng(this.seed + this.key)
    this.horizon = Math.round(H * 0.7)
    this.sky = gradientCanvas(W, this.horizon + 2, pal.sky)
    this.water = gradientCanvas(W, H - this.horizon, pal.water)
    const r = Math.max(9, Math.round(Math.min(W * 0.75, H) * 0.15))
    this.planet = planetSprite(r, pal)
    this.planetPos = { x: Math.round(W * (W < H * 0.8 ? 0.62 : 0.7)), y: Math.round(H * 0.27) }
    this.far = mountainCanvas(W + m * 2, H, this.horizon, H * 0.08, H * 0.1, pal.far, pal.farRim, this.seed + 'f')
    this.near = mountainCanvas(W + m * 4, H, this.horizon + 1, H * 0.05, H * 0.035, pal.near, pal.nearRim, this.seed + 'n')
    const nIsl = W > 200 ? 3 : 2
    this.islands = Array.from({ length: nIsl }, (_, i) => {
      const wd = Math.round((i === 0 ? 0.2 : 0.11 + R() * 0.05) * Math.min(W, H * 1.6))
      const sp = islandSprite(Math.max(12, wd), pal, this.seed + i)
      return { ...sp, x: Math.round(W * [0.12, 0.8, 0.45][i] - sp.canvas.width / 2), y: Math.round(H * [0.42, 0.5, 0.2][i]), ph: R() * 6, par: 2 + i }
    })
    this.clouds = Array.from({ length: W > 200 ? 5 : 3 }, (_, i) => ({
      c: cloudSprite(Math.round(18 + R() * 22), Math.round(8 + R() * 6), pal, this.seed + 'c' + i),
      x: R() * W, y: Math.round(H * (0.08 + R() * 0.45)), v: 0.6 + R() * 1.2,
    }))
    const nStars = Math.round(W * H * 0.012 * (0.15 + pal.stars))
    this.stars = Array.from({ length: nStars }, () => ({
      x: R() * W, y: R() * this.horizon * 0.85, ph: R() * 6, sp: 0.6 + R() * 2.4,
      c: ['#ffffff', '#ffffff', '#ffd84d', '#4fffd2', '#ff9ac8'][Math.floor(R() * 5)], big: R() > 0.92,
    }))
    this.flies = Array.from({ length: W > 200 ? 34 : 20 }, () => ({ x: R() * W, y: this.horizon - R() * H * 0.5, ph: R() * 6, sp: 0.15 + R() * 0.35, c: pal.fire[Math.floor(R() * pal.fire.length)] }))
    this.shoot = null
  }

  draw(ctx, t, mood = {}, par = { x: 0, y: 0 }) {
    const { W, H, pal, m, horizon } = this
    const warp = mood.warp || 0
    const P = k => ({ x: Math.round(par.x * k), y: Math.round(par.y * k * 0.5) })
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.sky, 0, 0)

    // stars (twinkle, or warp streaks)
    const cx = W / 2, cy = H * 0.42
    for (const s of this.stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph)
      ctx.fillStyle = s.c
      if (warp > 0.02) {
        const dx = s.x - cx, dy = s.y - cy, k = ((t * 0.9 + s.ph) % 1) * warp * 0.7
        const x = s.x + dx * k, y = s.y + dy * k
        ctx.globalAlpha = Math.min(1, warp + 0.3)
        const len = 1 + warp * 6
        for (let i = 0; i < len; i++) ctx.fillRect(Math.round(x - (dx / 40) * i), Math.round(y - (dy / 40) * i), 1, 1)
      } else {
        ctx.globalAlpha = 0.25 + tw * 0.75
        const p = P(0.3), x = Math.round(s.x + p.x), y = Math.round(s.y + p.y)
        ctx.fillRect(x, y, 1, 1)
        if (s.big && tw > 0.7) { ctx.globalAlpha *= 0.6; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3) }
      }
    }
    ctx.globalAlpha = 1

    // aurora ribbons
    if (pal.aurora) {
      for (let x = 0; x < W; x++) {
        const yc = H * 0.14 + Math.sin(x * 0.045 + t * 0.4) * H * 0.04 + Math.sin(x * 0.13 - t * 0.25) * H * 0.015
        const len = H * (0.08 + 0.05 * Math.sin(x * 0.07 + t * 0.6))
        const col = pal.aurora[Math.floor((x * 0.08 + t * 0.5)) % pal.aurora.length]
        ctx.fillStyle = col
        for (let k = 0; k < len; k++) {
          const a = (1 - k / len) * (0.55 + 0.25 * Math.sin(x * 0.2 + t))
          if (a > bay(x, Math.round(yc + k))) { ctx.globalAlpha = 0.55; ctx.fillRect(x, Math.round(yc + k), 1, 1) }
        }
      }
      ctx.globalAlpha = 1
    }

    // planet
    const pp = P(1)
    const bob = Math.round(Math.sin(t * 0.3) * 1)
    ctx.drawImage(this.planet, Math.round(this.planetPos.x - this.planet.width / 2 + pp.x), Math.round(this.planetPos.y - this.planet.height / 2 + pp.y + bob))

    // shooting star
    if (!this.shoot && Math.random() < 0.004 && pal.stars > 0.1) this.shoot = { x: Math.random() * W, y: Math.random() * H * 0.3, t0: t }
    if (this.shoot) {
      const k = (t - this.shoot.t0) * 60
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 10; i++) { ctx.globalAlpha = 1 - i / 10; ctx.fillRect(Math.round(this.shoot.x + k - i), Math.round(this.shoot.y + (k - i) * 0.45), 1, 1) }
      ctx.globalAlpha = 1
      if (k > 60) this.shoot = null
    }

    // clouds (far)
    for (const c of this.clouds) {
      const x = ((c.x + t * c.v) % (W + c.c.width)) - c.c.width
      ctx.drawImage(c.c, Math.round(x + P(1.5).x), c.y)
    }

    // far mountains
    const fp = P(2)
    ctx.drawImage(this.far, -m + fp.x, fp.y)

    // islands + waterfalls
    for (const is of this.islands) {
      const ip = P(is.par), y = Math.round(is.y + Math.sin(t * 0.7 + is.ph) * 1.4) + ip.y
      const x = is.x + ip.x
      // waterfall
      const fx = x + is.fallX, top = y + is.fallY
      for (let k = 0; k < horizon - top; k++) {
        const fade = 1 - k / (horizon - top)
        if (fade * 0.9 < bay(fx, k)) continue
        ctx.globalAlpha = 0.85
        ctx.fillStyle = ((k + Math.floor(t * 14)) % 5 === 0) ? '#ffffff' : pal.crystal
        ctx.fillRect(fx, top + k, 1, 1)
      }
      ctx.globalAlpha = 1
      ctx.drawImage(is.canvas, x, y)
    }

    // near mountains
    const np = P(4)
    ctx.drawImage(this.near, -m * 2 + np.x, np.y)

    // mirror sea: reflect everything above the horizon, wobbling
    for (let y = horizon; y < H; y++) {
      const dy = y - horizon
      const src = Math.max(0, Math.round(horizon - 1 - dy * 1.6))
      const wob = Math.round(Math.sin(dy * 0.8 + t * 2.2) * (1 + dy * 0.03))
      ctx.drawImage(ctx.canvas, 0, src, W, 1, wob, y, W, 1)
    }
    ctx.globalAlpha = 0.62
    ctx.drawImage(this.water, 0, horizon)
    ctx.globalAlpha = 1
    // horizon glint + shimmer
    ctx.fillStyle = pal.shimmer[0]
    ctx.globalAlpha = 0.6; ctx.fillRect(0, horizon, W, 1); ctx.globalAlpha = 1
    for (let i = 0; i < W * 0.12; i++) {
      const seed = (i * 7919) % 997
      const y = horizon + 2 + ((seed * 13) % (H - horizon - 2))
      const x = (seed * 31 + Math.floor(t * (8 + (seed % 7)))) % W
      if (Math.sin(t * 3 + seed) < 0.4) continue
      ctx.fillStyle = pal.shimmer[seed % pal.shimmer.length]
      ctx.fillRect(x, y, 2 + (seed % 4), 1)
    }

    // fireflies / pixel petals
    for (const f of this.flies) {
      const y = ((f.y - t * f.sp * 6) % (H * 0.75) + H * 0.75) % (H * 0.75) + H * 0.1
      const x = f.x + Math.sin(t * 0.8 + f.ph) * 4 + P(5).x
      const on = 0.5 + 0.5 * Math.sin(t * 2.5 + f.ph * 3)
      ctx.fillStyle = f.c
      ctx.globalAlpha = 0.3 + on * 0.7
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
      if (on > 0.8) { ctx.globalAlpha = 0.25; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3) }
    }
    ctx.globalAlpha = 1

    if (mood.dim > 0.01) { ctx.fillStyle = '#05020f'; ctx.globalAlpha = mood.dim; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1 }
  }
}

/* ---------------- live background controller ---------------- */
export const sceneMood = { dim: 0, warp: 0 }
const target = { dim: 0, warp: 0 }
export function setSceneMood(next) { Object.assign(target, next) }

export function mountScene(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let scene = null, raf = 0, last = 0, key = timeOfDay()
  const par = { x: 0, y: 0 }, aim = { x: 0, y: 0 }

  const size = () => {
    const vw = window.innerWidth, vh = window.innerHeight
    const H = vh < 700 ? 160 : 190
    const W = Math.max(60, Math.round(H * (vw / vh)))
    if (scene && scene.W === W && scene.H === H && scene.key === key) return
    canvas.width = W; canvas.height = H
    scene = new Scene(W, H, key, 'ema')
  }
  size()
  let rt
  const onResize = () => { clearTimeout(rt); rt = setTimeout(size, 150) }
  const onMove = e => { aim.x = (e.clientX / window.innerWidth - 0.5) * -8; aim.y = (e.clientY / window.innerHeight - 0.5) * -6 }
  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onMove, { passive: true })

  const frame = now => {
    raf = requestAnimationFrame(frame)
    if (now - last < (reduce ? 1000 : 33)) return
    last = now
    const t = now / 1000
    const k = timeOfDay(); if (k !== key) { key = k; size() }
    sceneMood.dim += (target.dim - sceneMood.dim) * 0.12
    sceneMood.warp += (target.warp - sceneMood.warp) * 0.1
    if (matchMedia('(hover: none)').matches) { aim.x = Math.sin(t * 0.15) * 4; aim.y = Math.cos(t * 0.11) * 2 }
    par.x += (aim.x - par.x) * 0.06; par.y += (aim.y - par.y) * 0.06
    scene.draw(ctx, t, sceneMood, par)
  }
  raf = requestAnimationFrame(frame)
  const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(frame) }
  document.addEventListener('visibilitychange', vis)
  return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); window.removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis) }
}

/** Paint a still frame (for share graphics) onto a big canvas, pixel-perfect. */
export function paintSceneStill(target, W, H, key, seed, t = 12.3) {
  const s = new Scene(W, H, key, seed)
  const c = mk(W, H)
  s.draw(c.getContext('2d'), t, { dim: 0 }, { x: 0, y: 0 })
  const tctx = target.getContext('2d')
  tctx.imageSmoothingEnabled = false
  tctx.drawImage(c, 0, 0, W, H, 0, 0, target.width, target.height)
}
