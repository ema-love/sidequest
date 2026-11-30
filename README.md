# ✦ Ema's Side Quests ✦

A pixel-art daily creative challenge app with a built-in portfolio.
Open the treasure chest each morning, get one of **1,000 hand-written side quests**, make the thing, upload it, and collect XP. Everything you finish lands in a public trophy-room portfolio you can link from your Instagram bio.

## The look

- **A living pixel world** sits behind every page. It's painted live on a low-res canvas: a ringed planet, a dithered sky, floating islands with blossom trees and waterfalls, auroras, fireflies, and a mirror sea that reflects all of it. It changes with the time of day:
  - **Peach Soda** in the morning: a violet planet with gold rings over a peach sky
  - **Electric Candy** in the afternoon: a hot-pink planet with lime rings over electric blue
  - **Ultraviolet Hour** in the evening: a tangerine planet with mint rings, under chartreuse auroras
- **The chest reveal is a movie moment.** Black letterbox bars slide in, the camera pushes in on the chest while stars streak into warp speed, and a riser builds. Then a white flash, a screen quake and a boom, followed by a rarity banner. The quest flies out as a **holographic trading card**, and the type colours its rarity: mint for Easy, electric blue/ultraviolet for Medium, gold/pink for Boss Level.
- There's a **title screen** once per session (PRESS START), a floating **game hotbar** for navigation, glass panels with gem-studded frames, a sparkle cursor trail on desktop, and a cinematic **level-up** with new player titles.
- The **Trophy Hall** shows every finished quest as a numbered holo trading card that tilts toward your cursor. The **Quest Journal** is a glowing timeline with CLEARED / SKIPPED / ACTIVE stamps.
- Share graphics and the monthly recap are painted in the same world, so your Instagram matches the app.

| Page | What it does |
|---|---|
| **Today's Quest** | Greeting by time of day, HUD (level, player title, XP bar, 🔥 streak, days to 31 Dec 2027), the chest on its floating island, **SURPRISE ME**, the quest card with typewriter text, caption hook, field notes, **Quest Complete** and **Share**. |
| **Quest Log** | Every quest you've revealed with its date and status (cleared, skipped or active). You can still complete a skipped quest late. Only you can see it. |
| **My Collection** | Player card with stats, search, and filters by category, difficulty and month. ⭐ favourites are pinned to the top, and each card opens a full view. Also has a **Public link** and a **Monthly Recap**. |

**Rules built in:** one quest per day, enforced by the database. Quests never repeat until all 1,000 are used, and consecutive days avoid the same category.
**XP:** Easy 50, Medium 100, Boss Level 250, plus a streak bonus. Player titles go Rookie Dreamer → Pixel Wanderer → Figma Sorceress → Chaos Artisan → Quest Virtuoso → Legend in Pink → Main Character.
**Sound:** chiptune effects are synthesised live (risers, booms, fanfares), so there are no audio files. Use the speaker button to mute.

## The quest bank

1,000 hands-on **design projects**, never "learn X" exercises. Every one ends in a portfolio piece: a Figma file, a prototype, a build or a case study. There are 10 categories of 100 quests each (35 Easy, 35 Medium and 30 Boss Level, so 30% Boss), and each quest has its own caption hook:

Web & App Building · UI/UX & Figma · Branding & Ad Campaigns · Fashion × Design · Photo & Motion Design · Pixel Art & Illustration · UX Writing & Storytelling · Real-World UX (go outside, then design from what you find) · Client Briefs (realistic briefs with constraints) · Wildcard & Chaos

They live in `src/data/quests/*.js`. Run `npm run check:quests` to check the counts and catch duplicates. ⚠️ Quest IDs come from each quest's position in its file, so don't reorder or delete lines once you're live. Editing the wording is fine.

---

## Try it right now (demo mode)

```bash
npm install
```

```bash
npm run dev
```

With no Supabase keys, the app runs in **demo mode**. Everything is saved in your browser only, and you're automatically logged in as owner. This is good for poking around, but it isn't where you should keep your real portfolio.

## Go live (≈15 minutes, free)

### 1. Create the database (Supabase)
1. Make a free project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates the tables, the security rules, and the `quest-media` storage bucket for your photos and videos.
3. **Authentication → Users → Add user → Create new user**: enter your email and a password, and tick *Auto Confirm User*.
4. Back in the SQL Editor, make that account the owner (use your own email):
   ```sql
   insert into public.app_owner (user_id) select id from auth.users where email = 'you@example.com';
   ```
5. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up". Only you can log in, and everyone else stays view-only.
6. **Project Settings → API**: copy the **Project URL** and the **anon / publishable key**.

### 2. Point the app at it
For local use, copy `.env.example` to `.env.local` and paste in the two values.

### 3. Publish the website (pick one)
- **GitHub Pages** (already set up): in repo **Settings → Pages**, set Source to **GitHub Actions**. Under **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Every push to `main` then deploys to `https://<user>.github.io/<repo>/`.
- **Vercel / Netlify**: import the repo, set the build command to `npm run build` and the output to `dist`, and add the same two environment variables.

The anon key is designed to be public. The database's row-level security is what stops anyone except you from writing.

### Your public portfolio link
Use the **🔗 PUBLIC LINK** button on My Collection. It gives you `https://your-site/#/collection`, which is the link for your Instagram bio. Visitors can browse, search, filter and open cards, but can't change anything. Each card also has its own link (`#/collection/<id>`).

## How data is kept safe
- Postgres stores every quest, note, XP value and favourite. Supabase Storage keeps every photo and video, and photos are resized to a maximum of 2048 px so they load quickly on a phone. Nothing important lives in browser storage.
- Supabase free projects pause after a week with no activity, but you won't lose any data. Opening the site daily keeps the project awake anyway. Its free tier allows 50 MB per uploaded file, so trim long videos.
- To back up: Supabase → Database → Backups, or Table Editor → export CSV.

## Tech
Vite + React, Supabase (Postgres, Auth, Storage), the Press Start 2P font, and hand-drawn SVG pixel sprites. No other UI libraries.

```
src/
  data/quests/     the 1,000 quests (10 files) + index.js
  lib/             scene.js (the living pixel world), store.js (Supabase/demo), game.js (XP, streaks, picking), sound.js, share.js (Instagram graphics), dates.js, media.js
  components/      pixel sprites (chest, island, icons, gems), effects (world, cinema, intro, confetti, holo tilt, modal, level-up), quest widgets
  pages/           Today, QuestLog, Collection, Login
supabase/schema.sql
```
