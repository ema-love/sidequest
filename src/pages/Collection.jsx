import { useMemo, useState } from 'react'
import { useApp, go } from '../App.jsx'
import { store } from '../lib/store.js'
import { sfx } from '../lib/sound.js'
import { monthKey, prettyDate, prettyMonth } from '../lib/dates.js'
import { coverOf, linkInfo } from '../lib/media.js'
import { monthlyRecap } from '../lib/share.js'
import { CATEGORIES, DIFFICULTY_ORDER, categoryIcon } from '../data/quests/index.js'
import { Flame, PixelStar, Crown, Pips, RARITY, NavIcon } from '../components/Pixel.jsx'
import { Modal, Panel, useTilt } from '../components/Fx.jsx'
import { CategoryChip, DifficultyChip, CompleteModal, ImageModal, RCLASS } from '../components/Quest.jsx'
import { playerTitle } from '../lib/game.js'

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

function PlayerCard({ stats, isOwner }) {
  const pct = Math.round((stats.into / stats.span) * 100)
  return (
    <Panel tone="gold" className="player-card">
      <div className="pc-emblem">
        <NavIcon name="trophy" size={6} />
        <div className="pc-lv"><small>LV</small>{stats.level}</div>
      </div>
      <div className="pc-main">
        <div className="pc-name">EMA <span className="pc-title grad-text">{playerTitle(stats.level)}</span></div>
        <div className="pc-xp"><div className="pc-xpfill" style={{ width: `${pct}%` }} /><span>{stats.xp} XP</span></div>
        <div className="pc-stats">
          <div><b>{stats.completed}</b><small>quests cleared</small></div>
          <div><b className="inline-flame"><Flame size={2} lit={stats.current > 0} />{stats.current}</b><small>day streak</small></div>
          <div><b>{stats.longest}</b><small>best streak</small></div>
          <div className="fave"><b>{stats.favouriteCategory === '—' ? '—' : categoryIcon(stats.favouriteCategory)}</b><small>{stats.favouriteCategory === '—' ? 'fave category' : stats.favouriteCategory}</small></div>
        </div>
      </div>
      {!isOwner && <div className="pc-visitor">VIEWING AS GUEST ✦</div>}
    </Panel>
  )
}

function TrophyCard({ r, no, isOwner, onOpen, onFav }) {
  const tilt = useTilt(14)
  const media = (r.media || []).filter(m => m.kind !== 'link')
  return (
    <article ref={tilt} className={`tcard ${RCLASS[r.difficulty]} ${r.favourite ? 'fav' : ''}`} tabIndex={0}
      onClick={onOpen} onKeyDown={e => e.key === 'Enter' && onOpen()}>
      <div className="tcard-aura" />
      <div className="tcard-body">
        <div className="tcard-head">
          <span className="tc-no">#{String(no).padStart(3, '0')}</span>
          <span className="tc-cat">{categoryIcon(r.category)}</span>
          <span className="tc-date">{prettyDate(r.reveal_date)}</span>
        </div>
        <div className="tcard-art">
          <Cover row={r} />
          {media.length > 1 && <span className="count-badge">+{media.length - 1}</span>}
        </div>
        <h3 className="tcard-title">{r.title}</h3>
        <div className="tcard-foot">
          <Pips difficulty={r.difficulty} size={2} />
          <span className="tc-rarity">{RARITY[r.difficulty].label}</span>
          <span className="tc-xp">{r.xp} XP</span>
        </div>
      </div>
      <div className="holo" />
      {r.favourite && <div className="fav-ribbon"><Crown size={2} /> PINNED</div>}
      {(isOwner || r.favourite) && (
        <button className={`fav-btn ${r.favourite ? 'on' : ''}`} onClick={onFav} disabled={!isOwner}
          aria-label={r.favourite ? 'Unpin favourite' : 'Mark as favourite'}>
          <PixelStar size={3} on={r.favourite} />
        </button>
      )}
    </article>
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

  const cardNo = useMemo(() => new Map([...completed].sort((a, b) => (a.reveal_date < b.reveal_date ? -1 : 1)).map((r, i) => [r.id, i + 1])), [completed])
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
      <h1 className="page-title"><span className="grad-text">{isOwner ? 'MY COLLECTION' : "EMA'S COLLECTION"}</span></h1>
      <p className="subline">{isOwner ? 'Your trophy hall. Every card is something you made.' : 'A trophy hall of daily design side quests. Every card is a finished project.'}</p>
      <PlayerCard stats={stats} isOwner={isOwner} />

      <Panel tone="violet" className="toolbar">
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
      </Panel>

      {loading && !rows.length ? <div className="loading-block big">LOADING<span className="dots" /></div>
        : list.length === 0 ? (
          <Panel tone="violet" className="empty">
            <p>{completed.length ? 'No quests match those filters.' : 'The trophy room is empty… for now.'}</p>
            {isOwner && !completed.length && <a className="btn gold" href="#/">START TODAY'S QUEST</a>}
          </Panel>
        ) : (
          <div className="grid">
            {list.map(r => (
              <TrophyCard key={r.id} r={r} no={cardNo.get(r.id)} isOwner={isOwner}
                onOpen={() => { sfx.click(); go(`/collection/${r.id}`) }} onFav={e => toggleFav(r, e)} />
            ))}
          </div>
        )}

      <Modal open={!!open} onClose={close} title={open ? `TROPHY #${String(cardNo.get(open.id)).padStart(3, '0')} · ${prettyDate(open.reveal_date)}` : ''} wide>
        {open && (
          <div className="detail">
            <div className="detail-head">
              <h3>{open.title}</h3>
              {isOwner && <button className={`fav-btn inline ${open.favourite ? 'on' : ''}`} onClick={e => toggleFav(open, e)} aria-label="Toggle favourite"><PixelStar size={4} on={open.favourite} /></button>}
            </div>
            <div className="chips"><CategoryChip category={open.category} /><DifficultyChip difficulty={open.difficulty} /><span className="chip xp">+{open.xp} XP</span></div>
            {open.notes && <Panel tone="violet" className="detail-notes"><div className="hook-label">✎ NOTES</div><p>{open.notes}</p></Panel>}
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
            {isOwner && <div className="modal-actions"><button className="btn gold" onClick={() => { sfx.click(); setAddMore(true) }}>＋ ADD MORE WORK / EDIT NOTES</button></div>}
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
