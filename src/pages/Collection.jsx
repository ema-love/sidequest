import { useMemo, useState } from 'react'
import { useApp, go } from '../App.jsx'
import { store } from '../lib/store.js'
import { sfx } from '../lib/sound.js'
import { monthKey, prettyDate, prettyMonth } from '../lib/dates.js'
import { coverOf, linkInfo } from '../lib/media.js'
import { monthlyRecap } from '../lib/share.js'
import { CATEGORIES, DIFFICULTY_ORDER, categoryIcon } from '../data/quests/index.js'
import { Flame, PixelStar } from '../components/Pixel.jsx'
import { Modal } from '../components/Fx.jsx'
import { CategoryChip, DifficultyChip, CompleteModal, ImageModal } from '../components/Quest.jsx'

export const publicLink = () => `${window.location.origin}${window.location.pathname}#/collection`

function Cover({ row, big }) {
  const c = coverOf(row)
  if (c?.kind === 'image') return <img src={c.url} alt="" loading="lazy" />
  if (c?.kind === 'video') return <video src={`${c.url}#t=0.1`} muted playsInline preload="metadata" />
  const link = (row.media || []).find(m => m.kind === 'link')
  return (
    <div className={`cover-placeholder ${big ? 'big' : ''}`}>
      <span>{link ? linkInfo(link.url).icon : categoryIcon(row.category)}</span>
      {link && <small>{linkInfo(link.url).type}</small>}
    </div>
  )
}

function StatsHeader({ stats }) {
  const items = [
    ['Quests done', stats.completed],
    ['Streak', <span key="s" className="inline-flame"><Flame size={2} lit={stats.current > 0} /> {stats.current}</span>],
    ['Longest', stats.longest],
    ['Level', stats.level],
    ['Fave', stats.favouriteCategory === '—' ? '—' : `${categoryIcon(stats.favouriteCategory)} ${stats.favouriteCategory}`],
  ]
  return (
    <div className="stats">
      {items.map(([label, value], i) => (
        <div key={label} className={`stat pixel-box thin c${i}`}>
          <div className="stat-value">{value}</div>
          <div className="stat-label">{label}</div>
        </div>
      ))}
    </div>
  )
}

export default function Collection({ openId }) {
  const { rows, stats, isOwner, loading, upsertRow, notify } = useApp()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [diff, setDiff] = useState('')
  const [month, setMonth] = useState('')
  const [recapOpen, setRecapOpen] = useState(false)
  const [recapMonth, setRecapMonth] = useState('')
  const [addMore, setAddMore] = useState(false)

  const completed = useMemo(() => rows.filter(r => r.status === 'completed'), [rows])
  const months = useMemo(() => [...new Set(completed.map(r => monthKey(r.reveal_date)))].sort().reverse(), [completed])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return completed
      .filter(r => !cat || r.category === cat)
      .filter(r => !diff || r.difficulty === diff)
      .filter(r => !month || monthKey(r.reveal_date) === month)
      .filter(r => !needle || `${r.title} ${r.notes} ${r.category} ${r.hook}`.toLowerCase().includes(needle))
      .sort((a, b) => (a.favourite !== b.favourite ? (a.favourite ? -1 : 1) : a.reveal_date < b.reveal_date ? 1 : -1))
  }, [completed, q, cat, diff, month])

  const open = openId ? completed.find(r => r.id === openId) : null
  const close = () => go('/collection')

  const toggleFav = async (row, e) => {
    e?.stopPropagation()
    if (!isOwner) return
    sfx.star()
    upsertRow({ ...row, favourite: !row.favourite })
    try { upsertRow(await store.updateEntry(row.id, { favourite: !row.favourite })) } catch (err) { upsertRow(row); notify(`Couldn't save: ${err.message}`, 'warn') }
  }
  const removeMedia = async (row, m) => {
    if (!confirm('Remove this item from the card?')) return
    try { await store.deleteMedia(m); upsertRow({ ...row, media: row.media.filter(x => x.id !== m.id) }); sfx.click() } catch (e) { notify(e.message, 'warn') }
  }
  const copyLink = async () => {
    sfx.click()
    try {
      if (navigator.share && /Mobi/i.test(navigator.userAgent)) await navigator.share({ title: "Ema's Side Quests", url: publicLink() })
      else { await navigator.clipboard.writeText(publicLink()); notify('Public link copied — paste it in your bio ✦') }
    } catch { /* cancelled */ }
  }

  const recapRows = completed.filter(r => monthKey(r.reveal_date) === recapMonth).sort((a, b) => (a.reveal_date < b.reveal_date ? -1 : 1))
  const recapStats = () => {
    const xp = recapRows.reduce((s, r) => s + (r.xp || 0), 0)
    const c = {}; recapRows.forEach(r => { c[r.category] = (c[r.category] || 0) + 1 })
    const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]
    return `${recapRows.length} QUEST${recapRows.length === 1 ? '' : 'S'} · ${xp} XP${top ? ` · TOP: ${top.split(' ')[0].toUpperCase()}` : ''}`
  }

  return (
    <section className="page">
      <h1 className="page-title">{isOwner ? 'MY COLLECTION' : "EMA'S COLLECTION"}</h1>
      <p className="subline">{isOwner ? 'Your trophy room of finished quests.' : 'A trophy room of daily creative side quests.'}</p>
      <StatsHeader stats={stats} />

      <div className="toolbar pixel-box thin">
        <input className="pixel-input search" type="search" placeholder="🔍 Search quests & notes…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search" />
        <div className="filters">
          <select className="pixel-input" value={cat} onChange={e => setCat(e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {CATEGORIES.map(c => <option key={c.key} value={c.name}>{c.icon} {c.name}</option>)}
          </select>
          <select className="pixel-input" value={diff} onChange={e => setDiff(e.target.value)} aria-label="Filter by difficulty">
            <option value="">All levels</option>
            {DIFFICULTY_ORDER.map(d => <option key={d}>{d}</option>)}
          </select>
          <select className="pixel-input" value={month} onChange={e => setMonth(e.target.value)} aria-label="Filter by month">
            <option value="">All months</option>
            {months.map(m => <option key={m} value={m}>{prettyMonth(m)}</option>)}
          </select>
        </div>
        <div className="toolbar-actions">
          <button className="btn small blue" onClick={copyLink}>🔗 PUBLIC LINK</button>
          {isOwner && <button className="btn small pink" disabled={!months.length}
            onClick={() => { sfx.click(); setRecapMonth(month || months[0]); setRecapOpen('pick') }}>▦ MONTHLY RECAP</button>}
        </div>
      </div>

      {loading && !rows.length ? <div className="loading-block big">LOADING<span className="dots" /></div>
        : list.length === 0 ? (
          <div className="pixel-box empty">
            <p>{completed.length ? 'No quests match those filters.' : 'The trophy room is empty… for now.'}</p>
            {isOwner && !completed.length && <a className="btn yellow" href="#/">START TODAY'S QUEST</a>}
          </div>
        ) : (
          <div className="grid">
            {list.map((r, i) => (
              <article key={r.id} className={`card c${i % 3} ${r.favourite ? 'fav' : ''}`} tabIndex={0}
                onClick={() => { sfx.click(); go(`/collection/${r.id}`) }}
                onKeyDown={e => e.key === 'Enter' && go(`/collection/${r.id}`)}>
                <div className="card-cover"><Cover row={r} />
                  {(r.media || []).filter(m => m.kind !== 'link').length > 1 && <span className="count-badge">+{r.media.filter(m => m.kind !== 'link').length - 1}</span>}
                </div>
                <button className={`fav-btn ${r.favourite ? 'on' : ''}`} onClick={e => toggleFav(r, e)} disabled={!isOwner}
                  aria-label={r.favourite ? 'Unpin favourite' : 'Mark as favourite'} title={isOwner ? 'Favourite' : ''}
                  style={!isOwner && !r.favourite ? { display: 'none' } : undefined}>
                  <PixelStar size={3} on={r.favourite} />
                </button>
                <div className="card-body">
                  <div className="card-date">{prettyDate(r.reveal_date)}</div>
                  <h3 className="card-title">{r.title}</h3>
                  <div className="chips"><CategoryChip category={r.category} /><DifficultyChip difficulty={r.difficulty} /></div>
                  {r.notes && <p className="card-notes">{r.notes}</p>}
                </div>
              </article>
            ))}
          </div>
        )}

      <Modal open={!!open} onClose={close} title={open ? prettyDate(open.reveal_date) : ''} wide>
        {open && (
          <div className="detail">
            <div className="detail-head">
              <h3>{open.title}</h3>
              {isOwner && <button className={`fav-btn inline ${open.favourite ? 'on' : ''}`} onClick={e => toggleFav(open, e)} aria-label="Toggle favourite"><PixelStar size={4} on={open.favourite} /></button>}
            </div>
            <div className="chips"><CategoryChip category={open.category} /><DifficultyChip difficulty={open.difficulty} /><span className="chip xp">+{open.xp} XP</span></div>
            {open.notes && <div className="detail-notes pixel-box thin"><div className="hook-label">✎ Notes</div><p>{open.notes}</p></div>}
            <div className="detail-media">
              {open.media.filter(m => m.kind !== 'link').map(m => (
                <figure key={m.id} className="media-item">
                  {m.kind === 'image' ? <a href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt={open.title} loading="lazy" /></a>
                    : <video src={m.url} controls playsInline preload="metadata" />}
                  {isOwner && <button className="thumb-x" onClick={() => removeMedia(open, m)} aria-label="Remove">✕</button>}
                </figure>
              ))}
              {!open.media.some(m => m.kind !== 'link') && <div className="cover-placeholder big"><span>{categoryIcon(open.category)}</span></div>}
            </div>
            {open.media.some(m => m.kind === 'link') && (
              <ul className="link-list big">
                {open.media.filter(m => m.kind === 'link').map(m => (
                  <li key={m.id}>
                    <a href={m.url} target="_blank" rel="noreferrer" className="btn small blue">{linkInfo(m.url).icon} {m.label || linkInfo(m.url).type} ↗</a>
                    <small>{linkInfo(m.url).host}</small>
                    {isOwner && <button className="btn tiny ghost" onClick={() => removeMedia(open, m)} aria-label="Remove link">✕</button>}
                  </li>
                ))}
              </ul>
            )}
            {open.hook && <p className="muted small">📣 “{open.hook}”</p>}
            {isOwner && <div className="modal-actions"><button className="btn yellow" onClick={() => { sfx.click(); setAddMore(true) }}>＋ ADD MORE WORK / EDIT NOTES</button></div>}
          </div>
        )}
      </Modal>
      {open && <CompleteModal row={open} open={addMore} editOnly onClose={() => setAddMore(false)} />}

      <Modal open={recapOpen === 'pick'} onClose={() => setRecapOpen(false)} title="MONTHLY RECAP">
        <label className="field-label" htmlFor="recap-month">Which month?</label>
        <select id="recap-month" className="pixel-input" value={recapMonth} onChange={e => setRecapMonth(e.target.value)}>
          {months.map(m => <option key={m} value={m}>{prettyMonth(m)} ({completed.filter(r => monthKey(r.reveal_date) === m).length})</option>)}
        </select>
        <div className="modal-actions"><button className="btn pink" onClick={() => { sfx.reveal(); setRecapOpen('show') }}>MAKE COLLAGE</button></div>
      </Modal>
      <ImageModal open={recapOpen === 'show'} onClose={() => setRecapOpen(false)} title={`RECAP · ${recapMonth ? prettyMonth(recapMonth).toUpperCase() : ''}`}
        make={() => monthlyRecap(recapMonth, recapRows, recapStats())} filename={`side-quests-recap-${recapMonth}.png`}
        shareText={`My ${recapMonth ? prettyMonth(recapMonth) : ''} side quests ✦`} />
    </section>
  )
}
