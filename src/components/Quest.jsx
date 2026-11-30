import { useEffect, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { store } from '../lib/store.js'
import { sfx } from '../lib/sound.js'
import { BASE_XP, levelInfo, questXp, streaks, playerTitle } from '../lib/game.js'
import { daysUntilGoal } from '../lib/dates.js'
import { linkInfo, normaliseUrl } from '../lib/media.js'
import { shareOrDownload } from '../lib/share.js'
import { categoryIcon } from '../data/quests/index.js'
import { Flame, PixelHeart, Pips } from './Pixel.jsx'
import { Modal } from './Fx.jsx'

export const RCLASS = { Easy: 'r-easy', Medium: 'r-medium', 'Boss Level': 'r-boss' }

export const CategoryChip = ({ category }) => <span className="chip cat">{categoryIcon(category)} {category}</span>
export const DifficultyChip = ({ difficulty }) => (
  <span className={`chip diff ${RCLASS[difficulty]}`}><Pips difficulty={difficulty} size={2} /> {difficulty}</span>
)
export const StatusChip = ({ status }) => {
  const map = { completed: ['done', 'CLEARED'], skipped: ['skip', 'SKIPPED'], in_progress: ['prog', 'ACTIVE'] }
  const [cls, text] = map[status] || map.in_progress
  return <span className={`stamp ${cls}`}>{text}</span>
}

export function Hud() {
  const { stats } = useApp()
  const pct = Math.round((stats.into / stats.span) * 100)
  const segs = 20, filled = Math.round((pct / 100) * segs)
  return (
    <div className="hud">
      <div className="hud-lv" title={`Level ${stats.level}`}>
        <span className="lv-label">LV</span><span className="lv-num">{stats.level}</span>
      </div>
      <div className="hud-main">
        <div className="hud-title"><span className="grad-text">{playerTitle(stats.level)}</span><span className="hud-xp">{stats.xp} XP · {stats.toNext} to next</span></div>
        <div className="xpbar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Experience to next level">
          {Array.from({ length: segs }, (_, i) => <i key={i} className={i < filled ? 'on' : ''} style={{ '--i': i }} />)}
        </div>
      </div>
      <div className="hud-stat streak" title="Day streak">
        <Flame lit={stats.current > 0} size={3} />
        <div><b>{stats.current}</b><small>streak</small></div>
      </div>
      <div className="hud-stat countdown" title="Days left until 31 December 2027">
        <PixelHeart size={3} />
        <div><b>{daysUntilGoal()}</b><small>days to 2028</small></div>
      </div>
    </div>
  )
}

/** Upload work + claim XP. With `editOnly`, just adds more work to an already-complete quest. */
export function CompleteModal({ row, open, onClose, editOnly = false, onSaved }) {
  const { rows, upsertRow, notify, celebrateLevel, stats } = useApp()
  const [notes, setNotes] = useState(row?.notes || '')
  const [files, setFiles] = useState([])
  const [links, setLinks] = useState([])
  const [linkUrl, setLinkUrl] = useState('')
  const [linkLabel, setLinkLabel] = useState('')
  const [busy, setBusy] = useState('')
  const fileRef = useRef(null)

  useEffect(() => { if (open) { setNotes(row?.notes || ''); setFiles([]); setLinks([]); setLinkUrl(''); setLinkLabel(''); setBusy('') } }, [open, row?.id])
  useEffect(() => () => files.forEach(f => URL.revokeObjectURL(f.preview)), [files])

  if (!row) return null

  const addFiles = list => {
    const next = [...list].filter(f => f.type.startsWith('image/') || f.type.startsWith('video/'))
      .map(f => ({ file: f, preview: URL.createObjectURL(f), id: Math.random().toString(36).slice(2) }))
    const tooBig = next.filter(f => f.file.size > 50 * 1024 * 1024)
    if (tooBig.length) notify('Videos over 50 MB may fail to upload — try trimming them.', 'warn')
    setFiles(fs => [...fs, ...next])
  }
  const addLink = () => {
    const url = normaliseUrl(linkUrl)
    if (!url) { sfx.error(); notify('That link doesn\'t look right.', 'warn'); return }
    sfx.click()
    setLinks(ls => [...ls, { url, label: linkLabel.trim() || linkInfo(url).type, id: Math.random().toString(36).slice(2) }])
    setLinkUrl(''); setLinkLabel('')
  }

  const save = async () => {
    sfx.click()
    try {
      const startPos = (row.media || []).length
      const total = files.length + links.length
      let done = 0
      for (const f of files) { setBusy(`Uploading ${++done}/${total}…`); await store.addMedia(row.id, { file: f.file }, startPos + done - 1) }
      for (const l of links) { setBusy(`Saving ${++done}/${total}…`); await store.addMedia(row.id, { url: l.url, label: l.label }, startPos + done - 1) }
      setBusy('Saving quest…')
      let patch = { notes }
      let gained = 0
      if (!editOnly) {
        const after = rows.map(r => (r.id === row.id ? { ...r, status: 'completed' } : r))
        const s = streaks(after)
        gained = questXp(row.difficulty, s.current)
        patch = { ...patch, status: 'completed', xp: gained, completed_at: new Date().toISOString() }
      }
      const updated = await store.updateEntry(row.id, patch)
      upsertRow(updated)
      if (!editOnly) {
        sfx.coin()
        notify(`QUEST COMPLETE! +${gained} XP`, 'xp')
        const newLevel = levelInfo(stats.xp + gained).level
        if (newLevel > stats.level) setTimeout(() => celebrateLevel(newLevel), 600)
      } else { sfx.save(); notify('Saved to your collection ✦') }
      onSaved?.(updated)
      onClose()
    } catch (e) {
      console.error(e); sfx.error()
      notify(`Something went wrong: ${e.message || e}`, 'warn')
      setBusy('')
    }
  }

  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title={editOnly ? 'ADD MORE WORK' : 'QUEST COMPLETE!'}>
      <p className="modal-quest">{row.title}</p>
      {!editOnly && <p className="reward">Reward: <b>+{BASE_XP[row.difficulty]} XP</b> + streak bonus</p>}

      <label className="field-label" htmlFor="cm-notes">What did you make?</label>
      <textarea id="cm-notes" className="pixel-input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes, process, what you learned…" />

      <div className="field-label">Photos, screenshots & videos</div>
      <div className="dropzone" onClick={() => fileRef.current?.click()}
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}>
        <span>＋ Tap to add files</span>
        <small>or drop them here</small>
        <input ref={fileRef} type="file" accept="image/*,video/*" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
      </div>
      {files.length > 0 && (
        <div className="thumbs">
          {files.map(f => (
            <div className="thumb" key={f.id}>
              {f.file.type.startsWith('video/') ? <video src={f.preview} muted playsInline /> : <img src={f.preview} alt="" />}
              <button className="thumb-x" aria-label="Remove" onClick={() => setFiles(fs => fs.filter(x => x.id !== f.id))}>✕</button>
            </div>
          ))}
        </div>
      )}

      <div className="field-label">Links (website, Figma, Instagram…)</div>
      <div className="link-row">
        <input className="pixel-input" type="url" inputMode="url" placeholder="https://…" value={linkUrl}
          onChange={e => setLinkUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && addLink()} />
        <input className="pixel-input" placeholder="Label (optional)" value={linkLabel} onChange={e => setLinkLabel(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addLink()} />
        <button className="btn small blue" onClick={addLink} type="button">ADD</button>
      </div>
      {links.length > 0 && (
        <ul className="link-list">
          {links.map(l => (
            <li key={l.id}>{linkInfo(l.url).icon} {l.label} <small>{linkInfo(l.url).host}</small>
              <button className="btn tiny ghost" onClick={() => setLinks(ls => ls.filter(x => x.id !== l.id))} aria-label="Remove link">✕</button></li>
          ))}
        </ul>
      )}

      <div className="modal-actions">
        <button className="btn ghost" onClick={onClose} disabled={!!busy}>Cancel</button>
        <button className="btn gold" onClick={save} disabled={!!busy}>{busy || (editOnly ? 'SAVE' : '★ CLAIM XP')}</button>
      </div>
    </Modal>
  )
}

/** Shows a generated graphic with Share / Download buttons. */
export function ImageModal({ open, onClose, title, make, filename, shareText }) {
  const [blob, setBlob] = useState(null)
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!open) return
    let alive = true, made = ''
    setBlob(null); setUrl(''); setErr('')
    make().then(b => { if (!alive) return; made = URL.createObjectURL(b); setBlob(b); setUrl(made) })
      .catch(e => { console.error(e); alive && setErr('Could not draw the graphic.') })
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="share-preview">
        {url ? <img src={url} alt={title} /> : <div className="loading-block">{err || 'Drawing pixels…'}</div>}
      </div>
      <div className="modal-actions">
        <button className="btn pink" disabled={!blob} onClick={async () => {
          sfx.click()
          const r = await shareOrDownload(blob, filename, shareText)
          if (r === 'downloaded') sfx.save()
        }}>SHARE / SAVE</button>
      </div>
      <p className="hint">On your phone this opens the share sheet — pick Instagram. On a computer it downloads a PNG.</p>
    </Modal>
  )
}
