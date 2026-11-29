const pad = n => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (quests change at local midnight). */
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const toUTC = key => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d) }
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000)
export const addDays = (key, n) => { const t = new Date(toUTC(key) + n * 86400000); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}` }

export const GOAL_DATE = '2027-12-31'
export const daysUntilGoal = () => Math.max(0, daysBetween(dateKey(), GOAL_DATE))

export function greeting(d = new Date()) {
  const h = d.getHours()
  if (h >= 5 && h < 12) return 'Good morning, Ema!'
  if (h >= 12 && h < 17) return 'Good afternoon, Ema!'
  return 'Good evening, Ema!'
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const prettyDate = key => { const [y, m, d] = key.split('-'); return `${Number(d)} ${MONTHS[m - 1]} ${y}` }
export const monthKey = key => key.slice(0, 7)
export const prettyMonth = mk => { const [y, m] = mk.split('-'); return `${MONTHS_LONG[m - 1]} ${y}` }
