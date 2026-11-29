// Pixel art drawn from tiny string maps — every sprite is crisp at any size.
const PALETTE = {
  K: '#2a0f3a', P: '#ff4fa3', D: '#c2307a', L: '#ff9fd0', G: '#ffd84d', O: '#c99a1e',
  B: '#2e8bff', W: '#ffffff', Y: '#ffd84d', R: '#ff6b3d', S: '#6b5a8a',
}

export function PixelArt({ map, size = 4, palette = PALETTE, className, style, title }) {
  const h = map.length, w = map[0].length
  const rects = []
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && palette[ch]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.05" height="1.05" fill={palette[ch]} />)
  }))
  return (
    <svg className={className} style={style} width={w * size} height={h * size} viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {rects}
    </svg>
  )
}

export const CHEST_LID = [
  '..KKKKKKKKKKKKKKKK..',
  '.KLLGGLLLLLLLLGGLLK.',
  'KLPPGGPPPPPPPPGGPPPK',
  'KPPPGGPPPPPPPPGGPPDK',
  'KDDDGGDDDDDDDDGGDDDK',
  'KOOOOOOOOKKOOOOOOOOK',
]
export const CHEST_BASE = [
  'KGGGGGGGKGGKGGGGGGGK',
  'KPPPGGPPKBBKPPGGPPPK',
  'KPPPGGPPKGGKPPGGPPPK',
  'KPPPGGPPPKKPPPGGPPPK',
  'KPPPGGPPPPPPPPGGPPPK',
  'KDDDGGDDDDDDDDGGDDDK',
  'KOOOOOOOOOOOOOOOOOOK',
  'KKKKKKKKKKKKKKKKKKKK',
]

const FLAME = [
  '...Y....',
  '...YY...',
  '..YRY...',
  '..RRYY..',
  '.RRYYRR.',
  '.RRYWYR.',
  'RRYWWYRR',
  'RRYWWYRR',
  '.RRYYRR.',
  '..RRRR..',
]
export const Flame = ({ size = 3, lit = true }) => (
  <PixelArt map={FLAME} size={size} className={lit ? 'flame lit' : 'flame'} palette={lit ? PALETTE : { ...PALETTE, R: '#4a3a66', Y: '#6b5a8a', W: '#8f80aa' }} />
)

const STAR = [
  '....Y....',
  '...YYY...',
  'YYYYWYYYY',
  '.YYYYYYY.',
  '..YYYYY..',
  '.YYY.YYY.',
  '.YY...YY.',
]
export const PixelStar = ({ size = 3, on = true }) => (
  <PixelArt map={STAR} size={size} palette={on ? PALETTE : { Y: '#5b4a7a', W: '#7b6a9a' }} />
)

const SPEAKER_ON = ['...W.....', '..WW..B..', 'WWWW.B.B.', 'WWWW.B.B.', 'WWWW.B.B.', '..WW..B..', '...W.....']
const SPEAKER_OFF = ['...W.....', '..WW.....', 'WWWW.P.P.', 'WWWW..P..', 'WWWW.P.P.', '..WW.....', '...W.....']
export const Speaker = ({ muted }) => <PixelArt map={muted ? SPEAKER_OFF : SPEAKER_ON} size={3} />

const KEY = ['.GGG.....', 'G...G....', 'G...GGGGG', 'G...G.G.G', '.GGG.....']
export const PixelKey = ({ size = 3 }) => <PixelArt map={KEY} size={size} />

const HEART = ['.PP.PP.', 'PLPPPPP', 'PPPPPPP', '.PPPPP.', '..PPP..', '...P...']
export const PixelHeart = ({ size = 3 }) => <PixelArt map={HEART} size={size} />
