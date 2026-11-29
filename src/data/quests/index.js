// The 1,000-quest bank. IDs are stable (category order × 100 + position) —
// never reorder these files, only append new categories, or saved quests will point at the wrong text.
import web from './web.js'
import uiux from './uiux.js'
import branding from './branding.js'
import fashion from './fashion.js'
import photo from './photo.js'
import art from './art.js'
import writing from './writing.js'
import adventure from './adventure.js'
import skill from './skill.js'
import wildcard from './wildcard.js'

export const CATEGORIES = [
  { key: 'web', name: 'Web & App Building', icon: '💻', list: web },
  { key: 'uiux', name: 'UI/UX & Figma', icon: '📐', list: uiux },
  { key: 'branding', name: 'Branding & Ad Campaigns', icon: '🌸', list: branding },
  { key: 'fashion', name: 'Fashion & Styling', icon: '👗', list: fashion },
  { key: 'photo', name: 'Photography & Video', icon: '📸', list: photo },
  { key: 'art', name: 'Art & Illustration', icon: '🎨', list: art },
  { key: 'writing', name: 'Writing & Storytelling', icon: '✍️', list: writing },
  { key: 'adventure', name: 'Real-World Adventures', icon: '🗺️', list: adventure },
  { key: 'skill', name: 'Learn a New Skill', icon: '🧠', list: skill },
  { key: 'wildcard', name: 'Wildcard & Chaos', icon: '🎲', list: wildcard },
]

export const DIFFICULTIES = { E: 'Easy', M: 'Medium', B: 'Boss Level' }
export const DIFFICULTY_ORDER = ['Easy', 'Medium', 'Boss Level']

export const QUESTS = CATEGORIES.flatMap((cat, ci) =>
  cat.list.map((line, i) => {
    const [d, text, hook] = line.split('|')
    return { id: ci * 100 + i + 1, category: cat.name, categoryKey: cat.key, icon: cat.icon, difficulty: DIFFICULTIES[d], text, hook }
  })
)

const byId = new Map(QUESTS.map(q => [q.id, q]))
export const getQuest = id => byId.get(id)
export const categoryIcon = name => CATEGORIES.find(c => c.name === name)?.icon ?? '⭐'
