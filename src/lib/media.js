// Prepare uploads: shrink big photos for fast loading on phones (max 2048px).
const MAX = 2048

export async function prepareFile(file) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 1.5e6) return file
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88))
    if (!blob) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file // e.g. HEIC the browser can't decode — upload the original
  }
}

export const mediaKind = file => (file.type.startsWith('video/') ? 'video' : 'image')

export function linkInfo(url) {
  let host = ''
  try { host = new URL(url).hostname.replace(/^www\./, '') } catch { /* keep blank */ }
  if (/figma\.com$/.test(host)) return { icon: '📐', type: 'Figma file', host }
  if (/instagram\.com$/.test(host)) return { icon: '📸', type: 'Instagram post', host }
  if (/tiktok\.com$/.test(host)) return { icon: '🎵', type: 'TikTok', host }
  if (/youtube\.com$|youtu\.be$/.test(host)) return { icon: '▶️', type: 'Video', host }
  if (/github\.com$/.test(host)) return { icon: '💾', type: 'Code', host }
  return { icon: '🌐', type: 'Website', host }
}

export function normaliseUrl(raw) {
  const s = raw.trim()
  if (!s) return ''
  const url = /^https?:\/\//i.test(s) ? s : `https://${s}`
  try { return new URL(url).href } catch { return '' }
}

export const coverOf = row => {
  const media = row.media || []
  return media.find(m => m.kind === 'image') || media.find(m => m.kind === 'video') || null
}
