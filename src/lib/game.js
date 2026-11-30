import { QUESTS } from '../data/quests/index.js'
import { dateKey, addDays } from './dates.js'

export const BASE_XP = { Easy: 50, Medium: 100, 'Boss Level': 250 }

/** Total XP needed to reach a level: L2 = 100, L3 = 300, L4 = 600, L5 = 1000 … */
export const xpForLevel = level => 50 * level * (level - 1)
export function levelInfo(xp) {
  let level = 1
  while (xp >= xpForLevel(level + 1)) level++
  const floor = xpForLevel(level), next = xpForLevel(level + 1)
  return { level, xp, into: xp - floor, span: next - floor, toNext: next - xp }
}

/** A past quest left in progress counts as skipped. */
export const effectiveStatus = (row, today = dateKey()) =>
  row.status === 'in_progress' && row.reveal_date < today ? 'skipped' : row.status

export function streaks(rows, today = dateKey()) {
  const done = new Set(rows.filter(r => r.status === 'completed').map(r => r.reveal_date))
  // Current streak counts back from today, or from yesterday if today isn't done yet.
  let cursor = done.has(today) ? today : addDays(today, -1)
  let current = 0
  while (done.has(cursor)) { current++; cursor = addDays(cursor, -1) }
  let longest = 0, run = 0, prev = null
  for (const d of [...done].sort()) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    longest = Math.max(longest, run); prev = d
  }
  return { current, longest }
}

export function questXp(difficulty, streakAfter) {
  return BASE_XP[difficulty] + Math.min(streakAfter, 10) * 5 // streak bonus, capped at +50
}

export function stats(rows) {
  const completed = rows.filter(r => r.status === 'completed')
  const xp = completed.reduce((s, r) => s + (r.xp || 0), 0)
  const counts = {}
  for (const r of completed) counts[r.category] = (counts[r.category] || 0) + 1
  const favouriteCategory = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'
  return { completed: completed.length, xp, ...levelInfo(xp), ...streaks(rows), favouriteCategory }
}

/**
 * Pick today's quest: never repeat within a cycle of 1,000, and avoid the
 * categories of the last three days so consecutive days feel different.
 */
export function pickQuest(rows, rand = Math.random) {
  const cycle = rows.reduce((m, r) => Math.max(m, r.cycle || 1), 1)
  const used = new Set(rows.filter(r => (r.cycle || 1) === cycle).map(r => r.quest_id))
  let pool = QUESTS.filter(q => !used.has(q.id))
  let nextCycle = cycle
  if (pool.length === 0) { pool = QUESTS; nextCycle = cycle + 1 }
  const recent = [...rows].sort((a, b) => (a.reveal_date < b.reveal_date ? 1 : -1)).slice(0, 3).map(r => r.category)
  const fresh = pool.filter(q => !recent.includes(q.category))
  const choices = fresh.length ? fresh : pool
  return { quest: choices[Math.floor(rand() * choices.length)], cycle: nextCycle }
}

const TITLES = [[1, 'Rookie Dreamer'], [3, 'Pixel Wanderer'], [6, 'Figma Sorceress'], [10, 'Chaos Artisan'], [15, 'Quest Virtuoso'], [20, 'Legend in Pink'], [30, 'Main Character']]
export const playerTitle = level => TITLES.filter(([l]) => level >= l).pop()[1]
export const nextTitleLevel = level => (TITLES.find(([l]) => l > level) || [null])[0]
