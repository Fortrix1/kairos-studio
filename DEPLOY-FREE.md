# Kairos Studio — Free Deployment Guide (GitHub + Render + Render n8n)

Everything below is free-tier friendly. Total monthly cost: **$0** (within free quotas).

## The stack, and why

| Piece | Service | Why |
|---|---|---|
| Code | **GitHub** (private repo) | Single source of truth; Render deploys from it |
| Website + backend + database API | **Render** (Docker web service, free) | This app has a server + database, so Netlify/Vercel (static-only) can't run it alone. Render runs the included `Dockerfile` as-is. |
| Database | **TiDB Cloud Serverless** (free tier) | Free MySQL-compatible database that Render can reach. Stores sessions, clicks, leads, contacts. (Aiven retired its free MySQL tier in Nov 2026 — do not use Aiven.) |
| Email engine | **n8n on Render** (official template) — no Oracle needed | Same Render account you already use for the site. No VM signup, no tunnel URL changing. Free tier sleeps when idle and its free Postgres expires after 30 days — fine for demos/testing, upgrade later for clients. |
| AI writing | Anthropic API (`claude-haiku-4-5`) | Only paid item, pennies per demo. Set `ANTHROPIC_API_KEY` on the n8n server. |
| Sending | Gmail SMTP + app password | Free with any Gmail account. |

Netlify/Vercel are not needed. If you ever want them, they could host a static
landing page only — the demos, tracking and dashboard need this server.

---

## Part 1 — Put the code on GitHub

1. Download `kairos-studio-code.zip` (latest version) and unzip it.
2. Go to github.com → **New repository** → name it `kairos-studio` → **Private** → Create.
3. On your computer, inside the unzipped folder, run:

```bash
git init
git add .
git commit -m "Kairos Studio"
git branch -M main
git remote add origin https://github.com/YOURNAME/kairos-studio.git
git push -u origin main
```

> **Fix if push says `Repository not found` / `remote origin already exists`:**
> You ran `git remote add origin ...YOURNAME...` first, so a second
> `git remote add` will always fail. Replace the URL instead, and make
> sure the repo actually exists on GitHub first (step 2, same name/owner):
>
> ```bash
> git remote set-url origin https://github.com/Fortrix1/kairos-studio.git
> git push -u origin main
> ```
>
> `Repository not found` on push almost always means: the repo
> `Fortrix1/kairos-studio` does not exist yet on GitHub, or you're signed
> in as a different GitHub user in the browser/token prompt. Create it
> in step 2, then push again.

(Or use GitHub Desktop: "Add local repository" → "Publish repository".)

Never commit `.env` — it's already git-ignored. Double-check no `.env` file is in the zip you push.

## Part 2 — Create the free database (TiDB Cloud Serverless)

1. Sign up at tidbcloud.com (sign in with GitHub or Google; no card needed
   for the free tier).
2. **Create a cluster** → **Serverless** tier (free) → pick a region close
   to you and to your Render region (Part 3) → Create. Wait until it is ready.
3. Open the cluster → **Connect** → choose **Public endpoint** (Render
   connects over the public internet) and copy the connection details.
4. Build your `DATABASE_URL` like this:
   `mysql://USER:PASSWORD@HOST:4000/DATABASE`
   - `USER` is shown by TiDB (it may look like `xxxx.root`)
   - `DATABASE` — create one named `kairos` in the TiDB SQL editor / web
     console if the default database name doesn't work; our migrations
     create the tables inside whatever database the URL points to.
   - If your password has special characters (`@ # %` etc.), TiDB's
     "connect with connection string" view gives a ready-made URL — copy
     that instead of typing your own.
   This is your `DATABASE_URL`. Keep it secret — never share it or commit it.
5. Free quota (per TiDB pricing page): first 5 Starter instances per
   organization get a monthly free quota (5 GiB row storage + 50M request
   units each). Our demo volume uses a tiny fraction of that.

## Part 3 — Deploy the site on Render

1. Sign up at render.com with GitHub.
2. **New + → Web Service** → connect the `kairos-studio` repo.
3. Settings:
   - **Runtime:** Docker (Render auto-detects the `Dockerfile`)
   - **Region:** same as your database if possible
   - **Instance type:** Free
   - **Health check path:** `/api/health`
4. **Environment variables** (Render → Environment):
   - `DATABASE_URL` = the TiDB connection URL from Part 2
   - `NODE_ENV` = `production` (already in Dockerfile, set anyway)
   - `N8N_WEBHOOK_BASE` = leave unset for now (preview-only mode); add in Part 5.
5. **Create Web Service.** First build takes ~5 minutes.
6. Run the database migrations once:
   - Render → your service → **Shell** → run `pnpm db:migrate`
   - (Alternative: run it locally with the same `DATABASE_URL` in a `.env`.)
7. Open your Render URL (`https://kairos-studio.onrender.com`). You should see the
   pitch page. Try a demo: unlock with your email, click products, submit — your
   lead should appear on the dashboard.

Free-tier note: Render free services sleep after ~15 min idle and wake in ~50s on
the next visit. Fine for demos; upgrade later if clients complain.

## Part 4 — Run the email engine (n8n on Render — no Oracle)

Render has an official n8n template. This uses your existing Render
account — no new signup, no card, no VM.

1. Open github.com/render-examples/n8n → **Use this template →
   Create a new repository** → name it `kairos-n8n` → Create.
2. In Render → **New + → Blueprint** → connect the `kairos-n8n` repo →
   **Deploy Blueprint**. This creates two free resources:
   - the n8n web service (`n8nio/n8n` Docker image)
   - a Render Postgres database to store n8n workflows (persistent
     disks on Render require a paid plan, so Postgres is the free path)
3. When both are ready, open the n8n web service — its URL at the top
   looks like `https://kairos-n8n-xxxx.onrender.com`. Visit it and
   create your n8n owner account.
4. On that n8n service → **Environment**, add:
   - `WEBHOOK_URL` = `https://kairos-n8n-xxxx.onrender.com/` (your n8n URL above)
   - `ANTHROPIC_API_KEY` = `sk-ant-...`
   Then **Save and deploy**.

> Free-tier honesty: the free n8n service sleeps after ~15 min idle
> (first webhook after idle takes ~50s to wake — usually still fine),
> and free Render Postgres **expires after 30 days**. For a live demo
> today that's $0 and fine. Before real clients, upgrade n8n to the
> `1c-2g` plan and its database to the smallest paid Postgres
> (Render's own guide recommends this). See Troubleshooting for a
> $0 keep-alive trick.

**No-signup alternative (test today on your own PC):** run n8n locally
(`npx n8n` or Docker Desktop), expose it with
`cloudflared tunnel --url http://localhost:5678`, and use that
`trycloudflare.com` address as `N8N_WEBHOOK_BASE`. Works perfectly
while your PC is on — great for your first test. The Render option
above is better when you show clients without your PC running.

## Part 5 — Connect engine to site

1. In n8n (open your n8n Render URL from Part 4): **Workflows → Import from File** →
   `n8n-workflow-leadloop.json` (in this repo).
2. Open the **Config** node:
   - `BRAND_EMAIL` = your sending Gmail
   - `BOOKING_LINK` = your Calendly link
   - Waits: keep `45s / 4min / 10min` for demos.
3. On `Send E1/E2/E3`, set the Gmail SMTP credential (Gmail → app password:
   myaccount.google.com/apppasswords, needs 2-Step Verification on).
4. **Activate** the workflow (top-right toggle).
5. On Render → your **Kairos site** service → Environment: add
   `N8N_WEBHOOK_BASE=https://kairos-n8n-xxxx.onrender.com`
   (use your n8n Render URL from Part 4 — note: this goes on the
   *site* service, not the n8n service)
   then **Manual Deploy → Deploy latest commit** (or just save — Render restarts).

## Part 6 — Test the whole loop (your own email only!)

1. Open your live site → try the store demo.
2. Unlock with **your own** email, click 2–3 products.
3. Submit the popup. Within ~45s, Email #1 should land in your inbox referencing
   the product you clicked + a similar one. Follow-ups at ~4 min and ~10 min.
4. Return to the pitch page — your lead is at the top of the dashboard.

If Email #1 doesn't arrive, check in order: workflow **Active**?
`WEBHOOK_URL` set on the n8n service? `ANTHROPIC_API_KEY` set?
Gmail credential valid? `N8N_WEBHOOK_BASE` saved on the *site*
service + redeployed? (First call after idle may just be the free
service waking up — wait ~1 minute and retry once.)

## Costs & limits (all $0 within free tiers)

- GitHub private repo: free
- Render free web service: sleeps when idle; 750 build hours/month
- TiDB Cloud Serverless free quota: 5 GiB storage per instance — plenty
  for demo leads
- Render free n8n service + free Postgres: $0, but the free Postgres
  expires after 30 days and the service sleeps when idle
- Anthropic: pay-per-use, ~fractions of a cent per email

## Later upgrades (optional)

- $0 keep-alive: ping your n8n URL every few minutes with a free
  uptime checker (e.g. UptimeRobot free tier) so Render doesn't put
  it to sleep — eats into the 750 free instance-hours/month, fine
  for demo volume.
- Permanent always-on: upgrade n8n to Render `1c-2g` (~$25/mo) +
  smallest paid Postgres, or revisit a cheap VPS later.
- Render paid instance ($7/mo) to stop sleeping.
- Custom domain on Render: Settings → Custom Domains (free SSL included).
- Production email timing: change Config waits to e.g. 2 min / 1 day / 3 days.

## Troubleshooting

- **Site loads but dashboard empty / leads don't save:** `DATABASE_URL` wrong or
  migrations not run (Part 3 step 6). Check Render → Logs.
- **Emails never arrive but site works:** engine not connected — see Part 6 checklist.
- **n8n URL changed (local tunnel only):** update `N8N_WEBHOOK_BASE`
  on the site service and redeploy. (Render n8n URL is stable.)
- **Push fails `Repository not found`:** create `Fortrix1/kairos-studio`
  on GitHub first, then `git remote set-url origin https://github.com/Fortrix1/kairos-studio.git`
  (don't use `git remote add` twice — origin already exists).
- **n8n free Postgres expired (day 30+):** recreate the Blueprint
  resources or upgrade the database plan in Render; re-import the
  workflow JSON (Part 5) afterwards.
- **Render build fails on `pnpm install`:** make sure `pnpm-lock.yaml` and
  `patches/` folder were committed (they're in the zip).
- **n8n data store `leaddemo` missing:** the imported nodes create/select it;
  if prompted, create a data store named exactly `leaddemo`.
