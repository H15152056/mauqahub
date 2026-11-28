# MauqaHub — jobs, internships & scholarships portal

React + Vite frontend with an optional Node/Express backend. It now runs in **two modes** automatically:

| Mode | Where | What works |
|---|---|---|
| **Static** | Netlify, Vercel, Cloudflare Pages, GitHub Pages | Whole public site, admin panel (via Supabase), AI chat (keyword matcher) |
| **Node server** | Render, Railway, VPS (`npm start`) | Everything above + Gemini AI, auto Pakistan job sync, link verifier, URL import, sitemap/robots |

The "Request failed with status 404" error happened because a static host has no `/api` server. The app now detects that and falls back to Supabase / bundled sample data.

## 1. Supabase setup (needed for the admin panel on static hosting)
1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql`.
3. Authentication → Users → **Add user** (your email + password, tick "Auto confirm").
4. SQL Editor: `insert into public.admin_users (email) values ('you@example.com') on conflict do nothing;`
5. Project Settings → API → copy **Project URL** and **anon public key**.

## 2. Deploy
### Static host (Netlify / Vercel / Cloudflare Pages)
- Build command: `npm run build` — Output: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Redeploy after adding variables. SPA redirects are included (`_redirects`, `vercel.json`, `netlify.toml`).

### Node server (Render etc.)
- Build: `npm install && npm run build` — Start: `NODE_ENV=production npm start` (see `render.yaml`)
- Variables: see `.env.example` (`GEMINI_API_KEY`, `ADMIN_EMAIL`/`ADMIN_PASSWORD` or Supabase keys, `SESSION_SECRET`).

## 3. Admin panel
Open `/admin` and log in.
- Static mode: the Supabase admin account from step 1 (add/edit/delete, publish toggle, approve/flag/reject/expire, de-duplicate, review tabs).
- Server mode: first visit lets you create the admin (or use `ADMIN_EMAIL`/`ADMIN_PASSWORD`).
- Sync, link verification and "import from URL" are server-mode only (they read other websites).

## Run locally
```
npm install
npm run dev
```
