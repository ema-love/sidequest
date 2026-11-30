import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp, go } from '../App.jsx'
import { store, DuplicateError } from '../lib/store.js'
import { sfx } from '../lib/sound.js'
import { setSceneMood } from '../lib/scene.js'
import { dateKey, greeting, prettyDate } from '../lib/dates.js'
import { pickQuest, BASE_XP } from '../lib/game.js'
import { questCard } from '../lib/share.js'
import { categoryIcon } from '../data/quests/index.js'
import { PixelArt, CHEST, ISLAND, PixelKey, Pips, RARITY } from '../components/Pixel.jsx'
import { Confetti, Typewriter, Panel, cinema, flash, quake, useTilt } from '../components/Fx.jsx'
import { Hud, CompleteModal, ImageModal, RCLASS } from '../components/Quest.jsx'

const SEEN_KEY = 'esq-seen-reveal'
const seenToday = () => { try { return sessionStorage.getItem(SEEN_KEY) === dateKey() } catch { return false } }
const markSeen = () => { try { sessionStorage.setItem(SEEN_KEY, dateKey()) } catch { /* */ } }
const wait = ms => new Promise(r => setTimeout(r, ms))
const RARITY_FLASH = { Easy: '#c8fff0', Medium: '#bcd8ff', 'Boss Level': '#fff3b0' }

function useClock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t) }, [])
  return now
}

export function Altar({ phase, onClick, disabled, small }) {
  return (
    <div className={`altar ${phase} ${small ? 'small' : ''}`}>
      <div className="altar-pillar" />
      <div className="altar-rays" />
      <button className="chest" onClick={onClick} disabled={disabled} aria-label="Open the treasure chest">
        <PixelArt className="chest-lid" map={CHEST.lid} size={7} />
        <PixelArt className="chest-base" map={CHEST.base} size={7} />
        <span className="sparkle s1">✦</span><span className="sparkle s2">✦</span><span className="sparkle s3">✧</span><span className="sparkle s4">✦</span>
      </button>
      <PixelArt className="island" map={ISLAND} size={6} />
      <div className="motes">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
    </div>
  )
}

function QuestCard({ row, phase, instant, onTyped }) {
  const tilt = useTilt(10)
  return (
    <article ref={tilt} className={`qcard ${RCLASS[row.difficulty]} ${phase === 'reveal' ? 'flying' : ''}`}>
      <div className="qcard-aura" />
      <div className="qcard-body">
        <div className="qcard-top">
          <span className="qc-icon">{categoryIcon(row.category)}</span>
          <span className="qc-cat">{row.category}</span>
          <span className="qc-no">#{String(row.quest_id).padStart(4, '0')}</span>
        </div>
        <div className="qc-banner"><span>QUEST GET!</span><span>{prettyDate(row.reveal_date)}</span></div>
        <div className="qc-text">
          <Typewriter text={row.title} instant={instant} start={phase === 'open'} onDone={onTyped} />
        </div>
        <div className="qc-foot">
          <Pips difficulty={row.difficulty} size={3} />
          <span className="qc-rarity">{RARITY[row.difficulty].label}</span>
          <span className="qc-xp">+{BASE_XP[row.difficulty]} XP</span>
        </div>
      </div>
      <div className="holo" />
    </article>
  )
}

export default function Today() {
  const { isOwner, user, rows, loading, upsertRow, notify, reload } = useApp()
  const now = useClock()
  const today = dateKey(now)
  const row = rows.find(r => r.reveal_date === today)
  const [phase, setPhase] = useState('idle') // idle | charge | burst | reveal | open
  const [burst, setBurst] = useState(0)
  const [banner, setBanner] = useState(null)
  const [typed, setTyped] = useState(false)
  const [instant, setInstant] = useState(false)
  const [completeOpen, setCompleteOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const busy = useRef(false)

  useEffect(() => {
    if (row && phase === 'idle') { const s = seenToday(); setInstant(s); setTyped(s); setPhase('open') }
    if (!row && phase === 'open') { setPhase('idle'); setTyped(false) }
  }, [row, phase])
  useEffect(() => () => { cinema(false); setSceneMood({ dim: 0, warp: 0 }) }, [])

  const reveal = async () => {
    if (busy.current || row) return
    busy.current = true
    sfx.riser(); cinema(true); setSceneMood({ dim: 0.55, warp: 1 })
    setPhase('charge')
    try {
      const { quest, cycle } = pickQuest(rows)
      const [created] = await Promise.all([store.insertReveal({
        quest_id: quest.id, cycle, reveal_date: today, status: 'in_progress',
        title: quest.text, category: quest.category, difficulty: quest.difficulty, hook: quest.hook,
      }), wait(1300)])
      markSeen()
      const boss = created.difficulty === 'Boss Level'
      // BOOM
      setPhase('burst'); setInstant(false); setTyped(false)
      flash(RARITY_FLASH[created.difficulty]); quake(boss ? 'big' : 'small'); sfx.boom()
      setSceneMood({ dim: 0.35, warp: 0 })
      setBurst(Date.now())
      setBanner({ difficulty: created.difficulty, category: created.category })
      upsertRow(created)
      await wait(1400)
      setBanner(null); setPhase('reveal'); sfx.whoosh()
      await wait(300)
      boss ? sfx.legendary() : sfx.reveal()
      await wait(900)
      cinema(false); setSceneMood({ dim: 0, warp: 0 }); setPhase('open')
    } catch (e) {
      cinema(false); setSceneMood({ dim: 0, warp: 0 })
      if (e instanceof DuplicateError) { markSeen(); setPhase('idle'); await reload(); return }
      console.error(e); sfx.error(); setPhase('idle')
      notify(`Couldn't open the chest: ${e.message || e}`, 'warn')
    } finally { busy.current = false }
  }

  const notesRef = useRef(null)
  const [notes, setNotes] = useState('')
  const [saved, setSaved] = useState('')
  useEffect(() => { setNotes(row?.notes || '') }, [row?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const onNotes = v => {
    setNotes(v); setSaved('saving…')
    clearTimeout(notesRef.current)
    notesRef.current = setTimeout(async () => {
      try { const u = await store.updateEntry(row.id, { notes: v }); upsertRow(u); setSaved('saved ✓') } catch { setSaved('not saved — retry') }
    }, 800)
  }
  const copyHook = async () => {
    sfx.click()
    try { await navigator.clipboard.writeText(row.hook); notify('Caption hook copied ✦') } catch { notify('Copy failed — long-press to copy instead', 'warn') }
  }

  if (user === undefined || (loading && !rows.length && user)) {
    return <section className="today"><div className="loading-block big">LOADING<span className="dots" /></div></section>
  }

  const showAltar = !row || phase === 'charge' || phase === 'burst'
  const showCard = row && (phase === 'reveal' || phase === 'open')

  return (
    <section className={`today phase-${phase}`}>
      <div className="hero-copy">
        <h1 className="greeting"><span className="grad-text shimmer">{greeting(now).replace('Ema!', '')}</span><span className="ema">Ema!</span></h1>
        <p className="subline">Ready for today's side quest?</p>
      </div>
      {isOwner && <Hud />}

      {!isOwner ? (
        <Panel tone="violet" className="visitor">
          <Altar phase="locked" disabled small />
          <p className="dialogue-line">This chest is sealed. Only Ema holds the key <PixelKey size={2} /></p>
          <p className="muted">But her trophy hall is open to everyone.</p>
          <div className="row-center">
            <a className="btn pink" href="#/collection" onClick={() => sfx.click()}>ENTER THE TROPHY HALL</a>
            {!user && <a className="btn ghost" href="#/login" onClick={() => sfx.click()}>I'm Ema</a>}
          </div>
        </Panel>
      ) : (
        <>
          {showAltar && (
            <div className="stage">
              <p className="kicker"><span>Today's side quest is</span><span className="dots" /></p>
              <Altar phase={phase} onClick={reveal} disabled={phase !== 'idle'} />
              {phase === 'idle' && (
                <button className="btn mega" onClick={reveal}>
                  <span className="mega-shine" />▶ SURPRISE ME
                </button>
              )}
            </div>
          )}
          <div className="burst-anchor"><Confetti fire={burst} count={110} /></div>

          {showCard && (
            <div className="quest-pop">
              <QuestCard row={row} phase={phase} instant={instant} onTyped={() => setTyped(true)} />

              <div className={`quest-meta ${typed ? 'show' : ''}`}>
                <Panel tone="pink" className="hook">
                  <div className="hook-label">📣 CAPTION HOOK</div>
                  <p>“{row.hook}”</p>
                  <button className="btn tiny blue" onClick={copyHook}>COPY</button>
                </Panel>

                <Panel tone="violet" className="notes-panel">
                  <label className="field-label" htmlFor="today-notes">✎ FIELD NOTES <small className="saved">{saved}</small></label>
                  <textarea id="today-notes" className="pixel-input" rows={3} value={notes} onChange={e => onNotes(e.target.value)}
                    placeholder="Ideas, links, what you made, what you'd change…" />
                </Panel>

                <div className="quest-actions">
                  {row.status === 'completed' ? (
                    <>
                      <div className="done-badge">✔ QUEST CLEARED · +{row.xp} XP</div>
                      <button className="btn blue" onClick={() => { sfx.click(); go(`/collection/${row.id}`) }}>VIEW TROPHY</button>
                    </>
                  ) : (
                    <button className="btn mega gold" onClick={() => { sfx.click(); setCompleteOpen(true) }}><span className="mega-shine" />★ QUEST COMPLETE</button>
                  )}
                  <button className="btn pink" onClick={() => { sfx.click(); setShareOpen(true) }}>SHARE ↗</button>
                </div>
                <p className="muted small center">A new chest materialises at midnight. One quest per day — no rerolls.</p>
              </div>
            </div>
          )}
        </>
      )}

      {banner && createPortal(
        <div className={`rarity-banner ${RCLASS[banner.difficulty]}`} role="status">
          <div className="rb-stripe" />
          <div className="rb-text" data-text={RARITY[banner.difficulty].label}>{RARITY[banner.difficulty].label}</div>
          <div className="rb-sub">{categoryIcon(banner.category)} {banner.category}</div>
        </div>, document.body
      )}

      {row && <CompleteModal row={{ ...row, notes }} open={completeOpen} onClose={() => setCompleteOpen(false)} />}
      {row && (
        <ImageModal open={shareOpen} onClose={() => setShareOpen(false)} title="SHARE TODAY'S QUEST"
          make={() => questCard(row)} filename={`side-quest-${row.reveal_date}.png`} shareText={row.hook} />
      )}
    </section>
  )
}
