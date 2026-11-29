// Data layer. Uses Supabase (Postgres + Storage + Auth) when configured,
// otherwise a local demo store (IndexedDB) so the app can be tried instantly.
import { createClient } from '@supabase/supabase-js'
import { prepareFile, mediaKind } from './media.js'

const URL_ = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const BUCKET = 'quest-media'

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))
const ext = f => (f.name.match(/\.(\w+)$/)?.[1] || f.type.split('/')[1] || 'bin').toLowerCase()
const sortMedia = row => ({ ...row, media: [...(row.media || [])].sort((a, b) => a.position - b.position) })

export class DuplicateError extends Error {}

/* ------------------------------ Supabase ------------------------------ */
function supabaseStore() {
  const sb = createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true } })
  const fromDb = r => sortMedia({ ...r, media: r.quest_media || [] })
  const SELECT = '*, quest_media(*)'
  return {
    mode: 'supabase',
    async getUser() { const { data } = await sb.auth.getSession(); return data.session?.user ?? null },
    onAuthChange(cb) { const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user ?? null)); return () => data.subscription.unsubscribe() },
    async signIn(email, password) { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error },
    async signOut() { await sb.auth.signOut() },
    async checkOwner() { const { data, error } = await sb.rpc('is_owner'); return !error && !!data },
    async listAll() {
      const { data, error } = await sb.from('quest_log').select(SELECT).order('reveal_date', { ascending: false })
      if (error) throw error
      return data.map(fromDb)
    },
    async insertReveal(row) {
      const { data, error } = await sb.from('quest_log').insert(row).select(SELECT).single()
      if (error) { if (error.code === '23505') throw new DuplicateError(error.message); throw error }
      return fromDb(data)
    },
    async updateEntry(id, patch) {
      const { data, error } = await sb.from('quest_log').update(patch).eq('id', id).select(SELECT).single()
      if (error) throw error
      return fromDb(data)
    },
    async addMedia(logId, item, position = 0) {
      let rec = { log_id: logId, position, label: item.label || null }
      if (item.file) {
        const file = await prepareFile(item.file)
        const path = `${logId}/${Date.now()}-${uid().slice(0, 8)}.${ext(file)}`
        const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false })
        if (error) throw error
        const { data } = sb.storage.from(BUCKET).getPublicUrl(path)
        rec = { ...rec, kind: mediaKind(file), url: data.publicUrl, storage_path: path }
      } else {
        rec = { ...rec, kind: 'link', url: item.url }
      }
      const { data, error } = await sb.from('quest_media').insert(rec).select().single()
      if (error) throw error
      return data
    },
    async deleteMedia(m) {
      if (m.storage_path) await sb.storage.from(BUCKET).remove([m.storage_path])
      const { error } = await sb.from('quest_media').delete().eq('id', m.id)
      if (error) throw error
    },
  }
}

/* ------------------------- Local demo (IndexedDB) ------------------------- */
function demoStore() {
  let dbp
  const db = () => (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open('emas-side-quests-demo', 1)
    r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id' }); r.result.createObjectStore('files') }
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error)
  }))
  const tx = async (store, mode, fn) => {
    const d = await db()
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode); const s = t.objectStore(store)
      const req = fn(s)
      t.oncomplete = () => res(req?.result); t.onerror = () => rej(t.error)
    })
  }
  const urls = new Map()
  const hydrate = async row => {
    const media = await Promise.all((row.media || []).map(async m => {
      if (!m.fileId) return m
      if (!urls.has(m.fileId)) {
        const blob = await tx('files', 'readonly', s => s.get(m.fileId))
        urls.set(m.fileId, blob ? URL.createObjectURL(blob) : '')
      }
      return { ...m, url: urls.get(m.fileId) }
    }))
    return sortMedia({ ...row, media })
  }
  const getRaw = id => tx('entries', 'readonly', s => s.get(id))
  const put = row => tx('entries', 'readwrite', s => s.put(row))
  const authKey = 'esq-demo-signed-in'
  const signedIn = () => { try { return localStorage.getItem(authKey) !== '0' } catch { return true } }
  const authCbs = new Set()
  const setSigned = v => { try { localStorage.setItem(authKey, v ? '1' : '0') } catch { /* */ } authCbs.forEach(cb => cb(v ? { email: 'demo' } : null)) }
  return {
    mode: 'demo',
    async getUser() { return signedIn() ? { email: 'demo' } : null },
    onAuthChange(cb) { authCbs.add(cb); return () => authCbs.delete(cb) },
    async signIn() { setSigned(true) },
    async signOut() { setSigned(false) },
    async checkOwner() { return signedIn() },
    async listAll() {
      const all = await tx('entries', 'readonly', s => s.getAll())
      const visible = signedIn() ? all : all.filter(r => r.status === 'completed')
      const rows = await Promise.all(visible.map(hydrate))
      return rows.sort((a, b) => (a.reveal_date < b.reveal_date ? 1 : -1))
    },
    async insertReveal(row) {
      const all = await tx('entries', 'readonly', s => s.getAll())
      if (all.some(r => r.reveal_date === row.reveal_date)) throw new DuplicateError('already revealed today')
      const full = { id: uid(), status: 'in_progress', notes: '', xp: 0, favourite: false, completed_at: null, created_at: new Date().toISOString(), media: [], ...row }
      await put(full)
      return hydrate(full)
    },
    async updateEntry(id, patch) {
      const row = { ...(await getRaw(id)), ...patch }
      await put(row)
      return hydrate(row)
    },
    async addMedia(logId, item, position = 0) {
      const row = await getRaw(logId)
      let m = { id: uid(), log_id: logId, position, label: item.label || null, created_at: new Date().toISOString() }
      if (item.file) {
        const file = await prepareFile(item.file)
        const fileId = uid()
        await tx('files', 'readwrite', s => s.put(file, fileId))
        m = { ...m, kind: mediaKind(file), fileId }
      } else m = { ...m, kind: 'link', url: item.url }
      row.media = [...(row.media || []), m]
      await put(row)
      return (await hydrate({ media: [m] })).media[0]
    },
    async deleteMedia(m) {
      const row = await getRaw(m.log_id)
      row.media = row.media.filter(x => x.id !== m.id)
      await put(row)
      if (m.fileId) await tx('files', 'readwrite', s => s.delete(m.fileId))
    },
  }
}

export const store = URL_ && KEY ? supabaseStore() : demoStore()
