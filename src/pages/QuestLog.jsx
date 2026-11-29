import { useState } from 'react'
import { useApp, go } from '../App.jsx'
import { sfx } from '../lib/sound.js'
import { dateKey, prettyDate } from '../lib/dates.js'
import { effectiveStatus } from '../lib/game.js'
import { categoryIcon } from '../data/quests/index.js'
import { CategoryChip, DifficultyChip, StatusChip, CompleteModal } from '../components/Quest.jsx'

const TABS = [['all', 'All'], ['completed', 'Done'], ['in_progress', 'Active'], ['skipped', 'Skipped']]

export default function QuestLog() {
  const { isOwner, user, rows, loading } = useApp()
  const [tab, setTab] = useState('all')
  const [late, setLate] = useState(null)
  const today = dateKey()

  if (user === undefined || loading) return <section><div className="loading-block big">LOADING<span className="dots" /></div></section>
  if (!isOwner) {
    return (
      <section className="page">
        <h1 className="page-title">QUEST LOG</h1>
        <div className="pixel-box empty">
          <p>The quest log is Ema's private save file.</p>
          <a className="btn pink" href="#/collection">VIEW THE COLLECTION</a>
        </div>
      </section>
    )
  }

  const withStatus = rows.map(r => ({ ...r, eff: effectiveStatus(r, today) }))
  const counts = Object.fromEntries(TABS.map(([k]) => [k, k === 'all' ? withStatus.length : withStatus.filter(r => r.eff === k).length]))
  const list = tab === 'all' ? withStatus : withStatus.filter(r => r.eff === tab)

  return (
    <section className="page">
      <h1 className="page-title">QUEST LOG</h1>
      <p className="subline">Every chest you've ever opened.</p>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'active' : ''}`}
            onClick={() => { sfx.click(); setTab(k) }}>{label} <span className="count">{counts[k]}</span></button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="pixel-box empty">
          <p>No quests here yet.</p>
          <a className="btn yellow" href="#/">OPEN TODAY'S CHEST</a>
        </div>
      ) : (
        <ol className="log-list">
          {list.map(r => (
            <li key={r.id} className={`log-item pixel-box thin ${r.eff}`}>
              <div className="log-date">
                <span className="log-icon" aria-hidden="true">{categoryIcon(r.category)}</span>
                {prettyDate(r.reveal_date)}{r.reveal_date === today && <span className="today-tag">TODAY</span>}
              </div>
              <p className="log-title">{r.title}</p>
              <div className="chips">
                <StatusChip status={r.eff} />
                <CategoryChip category={r.category} />
                <DifficultyChip difficulty={r.difficulty} />
                {r.eff === 'completed' && <span className="chip xp">+{r.xp} XP</span>}
              </div>
              {r.notes && <p className="log-notes">✎ {r.notes}</p>}
              <div className="log-actions">
                {r.eff === 'completed' && <button className="btn tiny blue" onClick={() => { sfx.click(); go(`/collection/${r.id}`) }}>VIEW CARD</button>}
                {r.eff === 'in_progress' && <button className="btn tiny yellow" onClick={() => { sfx.click(); go('/') }}>GO TO QUEST</button>}
                {r.eff === 'skipped' && <button className="btn tiny ghost" onClick={() => { sfx.click(); setLate(r) }}>COMPLETE LATE</button>}
              </div>
            </li>
          ))}
        </ol>
      )}
      <CompleteModal row={late} open={!!late} onClose={() => setLate(null)} />
    </section>
  )
}
