// Validates the quest bank: 100 per category, unique text, ~30% Boss Level.
import { readdirSync } from 'node:fs'
const dir = new URL('../src/data/quests/', import.meta.url)
const files = readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'index.js')
const seen = new Map(); let total = 0, boss = 0, bad = 0
for (const f of files) {
  const list = (await import(new URL(f, dir))).default
  const c = { E: 0, M: 0, B: 0 }
  for (const line of list) {
    const parts = line.split('|')
    if (parts.length !== 3 || !(parts[0] in c) || parts[1].length < 20) { console.log('BAD', f, line); bad++; continue }
    c[parts[0]]++
    const key = parts[1].toLowerCase().replace(/[^a-z0-9]/g, '')
    if (seen.has(key)) { console.log('DUP', f, seen.get(key), parts[1]); bad++ }
    seen.set(key, f)
  }
  total += list.length; boss += c.B
  console.log(f.padEnd(14), list.length, c)
}
console.log('TOTAL', total, 'boss %', (100 * boss / total).toFixed(1))
if (bad) process.exit(1)
