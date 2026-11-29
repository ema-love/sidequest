import { useEffect, useRef, useState } from 'react'
import { useApp, go } from '../App.jsx'
import { store, DuplicateError } from '../lib/store.js'
import { sfx } from '../lib/sound.js'
import { dateKey, greeting, prettyDate } from '../lib/dates.js'
import { pickQuest, BASE_XP } from '../lib/game.js'
import { questCard } from '../lib/share.js'
import { PixelArt, CHEST_LID, CHEST_BASE, PixelKey } from '../components/Pixel.jsx'
import { Confetti, Typewriter } from '../components/Fx.jsx'
import { CategoryChip, DifficultyChip, Hud, CompleteModal, ImageModal } from '../components/Quest.jsx'

const SEEN_KEY = 'esq-seen-reveal'
const seenToday = () => { try { return sessionStorage.getItem(SEEN_KEY) === dateKey() } catch { return false } }
const markSeen = () => { try { sessionStorage.setItem(SEEN_KEY, dateKey()) } catch { /* */ } }

function useClock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  return now
}

export function Chest({ phase, onClick, disabled }) {
  return (
    <button className={`chest ${phase}`} onClick={onClick} disabled={disabled} aria-label="Open the treasure chest">
      <span className="chest-glow" />
      <span className="chest-beam" />
      <PixelArt className="chest-lid" map={CHEST_LID} size={11} />
      <PixelArt className="chest-base" map={CHEST_BASE} size={11} />
      <span className="sparkle s1">✦</span><span className="sparkle s2">✦</span><span className="sparkle s3">✦</span>
    </button>
  )
}

export default function Today() {
  const { isOwner, user, rows, loading, upsertRow, notify, reload } = useApp()
  const now = useClock()
  const today = dateKey(now)
  const row = rows.find(r => r.reveal_date === today)
  const [phase, setPhase] = useState('closed') // closed | shaking | open
  const [burst, setBurst] = useState(0)
  const [typed, setTyped] = useState(false)
  const [instant, setInstant] = useState(false)
  const [completeOpen, setCompleteOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const busy = useRef(false)

  // Already revealed today? Show it open (skip the typewriter if seen this session).
  useEffect(() => {
    if (row && phase === 'closed') { setPhase('open'); const s = seenToday(); setInstant(s); setTyped(s) }
    if (!row && phase === 'open') { setPhase('closed'); setTyped(false) }
  }, [row, phase])

  const reveal = async () => {
    if (busy.current || row) return
    busy.current = true
    setPhase('shaking')
    sfx.shake()
    const wait = new Promise(r => setTimeout(r, 1100))
    try {
      const { quest, cycle } = pickQuest(rows)
      const insert = store.insertReveal({
        quest_id: quest.id, cycle, reveal_date: today, status: 'in_progress',
        title: quest.text, category: quest.category, difficulty: quest.difficulty, hook: quest.hook,
      })
      const [created] = await Promise.all([insert, wait])
      markSeen()
      setInstant(false); setTyped(false)
      setPhase('open'); setBurst(Date.now()); sfx.reveal()
      upsertRow(created)
    } catch (e) {
      await wait
      if (e instanceof DuplicateError) { markSeen(); await reload(); return }
      console.error(e); sfx.error(); setPhase('closed')
      notify(`Couldn't open the chest: ${e.message || e}`, 'warn')
    } finally { busy.current = false }
  }

  const notesRef = useRef(null)
  const [notes, setNotes] = useState('')
  const [saved, setSaved] = useState('')
  useEffect(() => { setNotes(row?.notes || '') }, [row?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const onNotes = v => {
    setNotes(v); setSaved('…')
    clearTimeout(notesRef.current)
    notesRef.current = setTimeout(async () => {
      try { const u = await store.updateEntry(row.id, { notes: v }); upsertRow(u); setSaved('Saved ✓') } catch { setSaved('Not saved — retry') }
    }, 800)
  }

  const copyHook = async () => {
    sfx.click()
    try { await navigator.clipboard.writeText(row.hook); notify('Caption hook copied ✦') } catch { notify('Copy failed — long-press to copy instead', 'warn') }
  }

  if (user === undefined || (loading && !rows.length && user)) {
    return <section className="today"><div className="loading-block big">LOADING<span className="dots" /></div></section>
  }

  return (
    <section className="today">
      <h1 className="greeting">{greeting(now)}</h1>
      <p className="subline">Ready for today's side quest?</p>
      {isOwner && <Hud />}

      {!isOwner ? (
        <div className="visitor pixel-box">
          <Chest phase="closed" disabled />
          <p className="dialogue-line">This chest is locked. Only Ema holds the key <PixelKey size={2} /></p>
          <p className="muted">You can still browse everything she's made.</p>
          <div className="row-center">
            <a className="btn pink" href="#/collection" onClick={() => sfx.click()}>VIEW THE COLLECTION</a>
            {!user && <a className="btn ghost" href="#/login" onClick={() => sfx.click()}>I'm Ema</a>}
          </div>
        </div>
      ) : (
        <>
          <p className="kicker">Today's side quest is<span className="dots" /></p>
          <div className="stage">
            <Confetti fire={burst} />
            {phase !== 'open' && <Chest phase={phase} onClick={reveal} disabled={phase === 'shaking'} />}
            {phase !== 'open' && (
              <button className="btn yellow huge" onClick={reveal} disabled={phase === 'shaking'}>
                {phase === 'shaking' ? 'OPENING…' : 'SURPRISE ME'}
              </button>
            )}

            {phase === 'open' && row && (
              <div className="quest-pop">
                <Chest phase="open" disabled />
                <div className="dialogue pixel-box">
                  <div className="dialogue-tag">QUEST GET! · {prettyDate(row.reveal_date)}</div>
                  <Typewriter text={row.title} instant={instant} onDone={() => setTyped(true)} />
                </div>

                <div className={`quest-meta ${typed ? 'show' : ''}`}>
                  <div className="chips">
                    <CategoryChip category={row.category} />
                    <DifficultyChip difficulty={row.difficulty} />
                    <span className="chip xp">+{BASE_XP[row.difficulty]} XP</span>
                  </div>

                  <div className="hook pixel-box thin">
                    <div className="hook-label">📣 Caption hook</div>
                    <p>“{row.hook}”</p>
                    <button className="btn tiny blue" onClick={copyHook}>COPY</button>
                  </div>

                  <label className="field-label" htmlFor="today-notes">Notes <small className="saved">{saved}</small></label>
                  <textarea id="today-notes" className="pixel-input" rows={3} value={notes} onChange={e => onNotes(e.target.value)}
                    placeholder="Jot down ideas, what you made, links to come back to…" />

                  <div className="quest-actions">
                    {row.status === 'completed' ? (
                      <>
                        <div className="done-badge">✔ QUEST COMPLETE · +{row.xp} XP</div>
                        <button className="btn blue" onClick={() => { sfx.click(); go(`/collection/${row.id}`) }}>VIEW CARD</button>
                      </>
                    ) : (
                      <button className="btn yellow big" onClick={() => { sfx.click(); setCompleteOpen(true) }}>★ QUEST COMPLETE</button>
                    )}
                    <button className="btn pink" onClick={() => { sfx.click(); setShareOpen(true) }}>SHARE</button>
                  </div>
                  <p className="muted small center">A new chest appears at midnight. One quest per day — no rerolls!</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {row && <CompleteModal row={{ ...row, notes }} open={completeOpen} onClose={() => setCompleteOpen(false)} />}
      {row && (
        <ImageModal open={shareOpen} onClose={() => setShareOpen(false)} title="SHARE TODAY'S QUEST"
          make={() => questCard(row)} filename={`side-quest-${row.reveal_date}.png`} shareText={row.hook} />
      )}
    </section>
  )
}
