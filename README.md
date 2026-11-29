# ✦ Ema's Side Quests ✦

A pixel-art daily creative challenge app with a built-in portfolio.
Open the treasure chest each morning, get one of **1,000 hand-written side quests**, make the thing, upload it, and collect XP. Everything you finish lands in a public trophy-room portfolio you can link from your Instagram bio.

## What's inside

| Page | What it does |
|---|---|
| **Today's Quest** | Time-of-day greeting, glowing chest → **SURPRISE ME** → shake, confetti, typewriter dialogue box. Shows category, difficulty (Easy / Medium / Boss Level), an Instagram caption hook, a notes field, **Quest Complete** and **Share**. HUD with level, XP bar, 🔥 day streak, and the days left until 31 Dec 2027. |
| **Quest Log** | Every quest you've revealed, with its date and status: completed, skipped, or in progress. You can still complete a skipped quest late. Only you can see it. |
| **My Collection** | Gallery grid of finished quests, newest first, with ⭐ favourites pinned to the top. Stats header, search, and filters by category, difficulty or month. Clicking a card opens every image, video, link and note. Also has a **Public link** button and a **Monthly Recap** collage. |

**Rules built in:** one quest per day, enforced by the database. Quests never repeat until all 1,000 are used, then a new cycle starts. The categories of the last three days are avoided, so consecutive days feel different.
**XP:** Easy 50, Medium 100, Boss Level 250, plus a streak bonus of +5 per streak day (up to +50). Levels need 100, 300, 600, 1000… total XP.
**Sound:** chiptune effects are synthesised live with WebAudio, so there are no audio files. Use the speaker button to mute.
**Share graphics:** 1080×1080 quest cards and 1080×1350 monthly recaps, drawn in pixel style. On a phone they open the share sheet, so you can pick Instagram. On a computer they download as PNGs.

## The quest bank

`src/data/quests/*.js` holds 10 categories × 100 quests: 35 Easy, 35 Medium and 30 Boss Level each, so 30% Boss overall. Every quest has its own caption hook. Run `npm run check:quests` to check the counts and catch duplicates.
⚠️ Quest IDs come from each quest's position in its file. Don't reorder or delete lines once you're live, or saved quests will point to the wrong text. You can edit wording, though: each saved quest keeps its own copy of the text.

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
  lib/             store.js (Supabase/demo), game.js (XP, streaks, picking), sound.js, share.js (canvas graphics), dates.js, media.js
  components/      pixel sprites, effects (stars, confetti, typewriter, modal, level-up), quest widgets
  pages/           Today, QuestLog, Collection, Login
supabase/schema.sql
```
