# Pixels Club - NIT Agartala | Ranger of the Month Leaderboard

Live, real-time leaderboard and password-protected Admin Portal for **Pixels Club, NIT Agartala**.

## Features

- **Live Public Leaderboard (`/`)**: Asymmetric split hero spotlighting the current #1 Ranger, Top 3 Podium, searchable and wing-filterable standings, Ranger contribution history modal, light/dark mode toggle, and automatic background sync.
- **Password-Protected Admin Portal (`/admin`)**: Secured with `ADMIN_PASSWORD` verification and signed `HttpOnly` session cookies (`HMAC-SHA256`). Unauthenticated users cannot view admin controls or call `/api/admin/*` endpoints.
- **Instant Updates**: Adding Rangers, awarding/deducting points, editing profiles, or updating the active month cycle immediately updates the live leaderboard.
- **Vercel & GitHub Ready**: Supports **Neon Postgres** (`DATABASE_URL`) and **Upstash Redis** (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) on Vercel, with zero-config local JSON persistence (`data/leaderboard.json`) during local development.

## Local Development

1. Copy `.env.example` to `.env.local` and set your admin password:

```bash
ADMIN_PASSWORD=your-strong-password
```

2. Install dependencies and start the server:

```bash
npm install
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) for the leaderboard and [http://localhost:3000/admin](http://localhost:3000/admin) for the Admin Portal.

## Hosting on GitHub & Vercel

1. Push this repository to GitHub and import it in Vercel.
2. In Vercel Project Settings -> **Environment Variables**, add:
   - `ADMIN_PASSWORD` (required - your chosen Admin Portal password)
   - `ADMIN_SESSION_SECRET` (optional - random 32+ char string for cookie signing)
3. In Vercel Dashboard -> **Storage / Marketplace**, connect ONE database to your project:
   - **Neon Postgres** (recommended - auto-provisions `DATABASE_URL` and auto-creates tables on first run), **or**
   - **Upstash Redis** (auto-provisions `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`)
4. Redeploy once so the new environment variables take effect.
