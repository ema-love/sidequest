// Pixel art drawn from tiny string maps (or generated in code) — crisp at any size.
const PALETTE = {
  K: '#12051f', P: '#ff4fa3', M: '#a3195e', L: '#ff9fd0', H: '#ffe0f0',
  G: '#ffd84d', O: '#b8860b', Y: '#fff1a0', C: '#4fffd2', c: '#12a88a',
  B: '#2e8bff', W: '#ffffff', R: '#ff6b3d', V: '#7b2cff', v: '#3d0f6b', S: '#6b5a8a',
  N: '#c6ff3d', n: '#6fc21f', T: '#fff1c9', D: '#2a0f4a', d: '#4a1f7a',
}

/** Renders a char map as SVG, merging runs into single rects. */
export function PixelArt({ map, size = 4, palette, className, style, title }) {
  const pal = palette ? { ...PALETTE, ...palette } : PALETTE
  const h = map.length, w = Math.max(...map.map(r => r.length))
  const rects = []
  map.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let run = 1
      while (row[x + run] === ch) run++
      if (ch !== '.' && pal[ch]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run + 0.02} height="1.02" fill={pal[ch]} />)
      x += run
    }
  })
  return (
    <svg className={className} style={style} width={w * size} height={h * size} viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {rects}
    </svg>
  )
}

/* ---------------- generated treasure chest ---------------- */
function grid(w, h) { return Array.from({ length: h }, () => Array(w).fill('.')) }
function outline(g) {
  const h = g.length, w = g[0].length
  const out = g.map(r => [...r])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (g[y][x] === '.') continue
    const edge = y === 0 || y === h - 1 || x === 0 || x === w - 1 || g[y - 1][x] === '.' || g[y + 1][x] === '.' || g[y][x - 1] === '.' || g[y][x + 1] === '.'
    if (edge) out[y][x] = 'K'
  }
  return out
}
const STRAPS = [[6, 7, 8], [23, 24, 25]]
function strap(g, y, x0, x1) {
  for (const [a, b, c] of STRAPS) { if (a >= x0 && c <= x1) { g[y][a] = 'Y'; g[y][b] = 'G'; g[y][c] = 'O' } }
}
function buildChest() {
  const W = 32
  // lid
  const lid = grid(W, 12)
  const spans = [[7, 24], [5, 26], [3, 28], [2, 29]]
  for (let y = 0; y < 12; y++) {
    const [x0, x1] = spans[y] || [1, 30]
    for (let x = x0; x <= x1; x++) {
      let ch = 'P'
      if (y <= 2) ch = 'L'
      if (y === 2 && x % 3 === 0) ch = 'H'
      if (y >= 7 && y <= 8) ch = (x + y) % 2 ? 'P' : 'M'
      if (x === x0 + 1) ch = 'L'
      if (x === x1 - 1 && y > 2) ch = 'M'
      lid[y][x] = ch
    }
    if (y < 10) strap(lid, y, ...(spans[y] || [1, 30]))
  }
  for (let x = 1; x <= 30; x++) { lid[10][x] = x % 4 === 0 ? 'Y' : 'G'; lid[11][x] = 'O' }
  // base
  const base = grid(W, 15)
  for (let y = 0; y < 15; y++) for (let x = 1; x <= 30; x++) {
    let ch = 'P'
    if (y === 0) ch = 'Y'
    else if (y === 1) ch = 'G'
    else if (y === 6 || y === 10) ch = 'M'
    else if (y >= 11 && y <= 12) ch = 'M'
    else if (y === 13) ch = 'O'
    if (y > 1 && y < 13 && x === 2) ch = 'L'
    if (y > 1 && y < 13 && x === 29) ch = 'M'
    base[y][x] = ch
    if (y > 1 && y < 13) strap(base, y, 1, 30)
  }
  // lock plate with gem
  for (let y = 0; y < 9; y++) for (let x = 13; x <= 18; x++) base[y][x] = 'G'
  for (let x = 13; x <= 18; x++) { base[0][x] = 'K'; base[8][x] = 'K' }
  for (let y = 0; y < 9; y++) { base[y][12] = 'K'; base[y][19] = 'K' }
  base[1][14] = 'Y'; base[2][14] = 'Y'; base[1][15] = 'Y'
  base[3][15] = 'W'; base[3][16] = 'C'; base[4][15] = 'C'; base[4][16] = 'c'; base[2][15] = 'C'; base[2][16] = 'C'; base[5][15] = 'c'; base[5][16] = 'c'
  base[6][15] = 'K'; base[6][16] = 'K'; base[7][15] = 'K'
  const toStr = g => outline(g).map(r => r.join(''))
  return { lid: toStr(lid), base: toStr(base) }
}
export const CHEST = buildChest()

/* ---------------- floating island pedestal ---------------- */
function buildIsland() {
  const W = 56, H = 26, g = grid(W, H), cx = W / 2
  const bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx + 0.5) / (W / 2)
    // grass top ellipse
    if (y < 6) {
      const e = dx * dx + ((y - 3) / 3) ** 2
      if (e < 1) g[y][x] = y < 2 ? 'N' : y < 4 ? (bay[(y % 4) * 4 + (x % 4)] < 6 ? 'C' : 'N') : 'n'
      continue
    }
    // rock cone, jagged
    const depth = (1 - Math.abs(dx) ** 1.5) * (H - 6) * (0.9 + 0.1 * Math.sin(x * 0.8))
    if (y - 6 < depth) {
      const t = (y - 6) / (H - 6)
      const light = dx < -0.2 ? 1 : 0
      const b = bay[(y % 4) * 4 + (x % 4)] / 16
      g[y][x] = t < 0.2 ? (light ? 'd' : 'v') : light && b > t ? 'd' : t > 0.7 && b < 0.4 ? 'D' : 'v'
      if (y === 6 + Math.floor(depth) - 1 && x % 5 === 2) g[y][x] = 'C'
    }
  }
  // glowing runes on the rim
  for (let x = 10; x < W - 10; x += 6) g[7][x] = 'P'
  for (let x = 13; x < W - 13; x += 6) g[9][x] = 'G'
  // hanging crystals
  ;[[14, 3], [22, 5], [34, 4], [41, 2]].forEach(([x, len]) => {
    let y = 6; while (y < H && g[y][x] !== '.') y++
    for (let k = 0; k < len && y + k < H; k++) g[y + k][x] = k === len - 1 ? 'W' : 'C'
  })
  return outline(g).map(r => r.join(''))
}
export const ISLAND = buildIsland()

/* ---------------- small sprites ---------------- */
const FLAME = ['...Y....', '...YY...', '..YRY...', '..RRYY..', '.RRYYRR.', '.RRYWYR.', 'RRYWWYRR', 'RRYWWYRR', '.RRYYRR.', '..RRRR..']
export const Flame = ({ size = 3, lit = true }) => (
  <PixelArt map={FLAME} size={size} className={lit ? 'flame lit' : 'flame'} palette={lit ? undefined : { R: '#4a3a66', Y: '#6b5a8a', W: '#8f80aa' }} />
)
const STAR = ['....Y....', '...YYY...', 'YYYYWYYYY', '.YYYYYYY.', '..YYYYY..', '.YYY.YYY.', '.YY...YY.']
export const PixelStar = ({ size = 3, on = true }) => <PixelArt map={STAR} size={size} palette={on ? undefined : { Y: '#5b4a7a', W: '#7b6a9a' }} />

const SPEAKER_ON = ['...W.....', '..WW..C..', 'WWWW.C.C.', 'WWWW.C.C.', 'WWWW.C.C.', '..WW..C..', '...W.....']
const SPEAKER_OFF = ['...W.....', '..WW.....', 'WWWW.P.P.', 'WWWW..P..', 'WWWW.P.P.', '..WW.....', '...W.....']
export const Speaker = ({ muted }) => <PixelArt map={muted ? SPEAKER_OFF : SPEAKER_ON} size={3} />

const KEY = ['.GGG.....', 'G...G....', 'G...GGGGG', 'G...G.G.G', '.GGG.....']
export const PixelKey = ({ size = 3 }) => <PixelArt map={KEY} size={size} />

const HEART = ['.PP.PP.', 'PHPPPPP', 'PLPPPPP', '.PPPPP.', '..PPP..', '...P...']
export const PixelHeart = ({ size = 3 }) => <PixelArt map={HEART} size={size} />

const CROWN = ['Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YPYYCYYPY', 'YYYYYYYYY', 'OOOOOOOOO']
export const Crown = ({ size = 3 }) => <PixelArt map={CROWN} size={size} />

const GEM = ['..KKK..', '.KWCCK.', 'KWCCCCK', 'KCCCCcK', '.KCCcK.', '..KcK..', '...K...']
export const RARITY = {
  Easy: { C: '#4fffd2', c: '#12a88a', label: 'EASY', gems: 1 },
  Medium: { C: '#2e8bff', c: '#7b2cff', label: 'MEDIUM', gems: 2 },
  'Boss Level': { C: '#ffd84d', c: '#ff4fa3', label: 'BOSS LEVEL', gems: 3 },
}
export const Gem = ({ difficulty = 'Easy', size = 3, off = false }) => {
  const r = RARITY[difficulty]
  return <PixelArt map={GEM} size={size} palette={off ? { C: '#3a2a5a', c: '#241640', W: '#4a3a6a' } : { C: r.C, c: r.c }} />
}
export const Pips = ({ difficulty, size = 2 }) => (
  <span className="pips" aria-label={difficulty}>
    {[0, 1, 2].map(i => <Gem key={i} difficulty={difficulty} size={size} off={i >= RARITY[difficulty].gems} />)}
  </span>
)

/* hotbar icons */
const ICON_CHEST = ['..KKKKKKKK..', '.KPPGPPGPPK.', 'KLPPGPPGPPMK', 'KOOOOKKOOOOK', 'KPPPGYYGPPPK', 'KPPPGKKGPPPK', 'KLPPGPPGPPMK', 'KMMMGMMGMMMK', 'KKKKKKKKKKKK']
const ICON_SCROLL = ['.KKKKKKKKKK.', 'KYYYYYYYYYYK', '.KTTTTTTTTK.', '.KTKKKKKTTK.', '.KTTTTTTTTK.', '.KTKKKKKKTK.', '.KTTTTTTTTK.', '.KTKKKKTTTK.', '.KTTTTTTTTK.', 'KYYYYYYYYYYK', '.KKKKKKKKKK.']
const ICON_TROPHY = ['..KKKKKKKK..', 'KKKYGGGGOKKK', 'KGKYGGGGOKGK', 'KGKYGGGGOKGK', '.KKYGGGGOKK.', '...KYGGOK...', '....KGOK....', '....KGOK....', '...KKGOKK...', '..KPPPPPPK..', '..KMMMMMMK..', '..KKKKKKKK..']
export const NavIcon = ({ name, size = 3 }) => <PixelArt map={{ chest: ICON_CHEST, scroll: ICON_SCROLL, trophy: ICON_TROPHY }[name]} size={size} />
