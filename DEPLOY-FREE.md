# Kairos Studio — Free Deployment Guide (GitHub + Render + Oracle n8n)

Everything below is free-tier friendly. Total monthly cost: **$0** (within free quotas).

## The stack, and why

| Piece | Service | Why |
|---|---|---|
| Code | **GitHub** (private repo) | Single source of truth; Render deploys from it |
| Website + backend + database API | **Render** (Docker web service, free) | This app has a server + database, so Netlify/Vercel (static-only) can't run it alone. Render runs the included `Dockerfile` as-is. |
| Database | **Aiven for MySQL** (free tier) | Free MySQL that Render can reach. Stores sessions, clicks, leads, contacts. |
| Email engine | **n8n on Oracle Cloud Free VM** + Cloudflare Tunnel | n8n needs a always-on server with Docker; Oracle's free VM is the classic $0 option. The tunnel gives it a public HTTPS address for free. |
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

(Or use GitHub Desktop: "Add local repository" → "Publish repository".)

Never commit `.env` — it's already git-ignored. Double-check no `.env` file is in the zip you push.

## Part 2 — Create the free database (Aiven MySQL)

1. Sign up at aiven.io (free plan, no card for the free tier).
2. **Create service → MySQL** → free "Hobbyist" plan → pick a region near you → Create.
3. Wait until status is **Running**, then open the service → copy the
   **connection URI** (looks like `mysql://user:pass@host:port/dbname`).
   This is your `DATABASE_URL`. Keep it secret.

## Part 3 — Deploy the site on Render

1. Sign up at render.com with GitHub.
2. **New + → Web Service** → connect the `kairos-studio` repo.
3. Settings:
   - **Runtime:** Docker (Render auto-detects the `Dockerfile`)
   - **Region:** same as your database if possible
   - **Instance type:** Free
   - **Health check path:** `/api/health`
4. **Environment variables** (Render → Environment):
   - `DATABASE_URL` = the Aiven URI from Part 2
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

## Part 4 — Run the email engine (n8n on Oracle Free VM)

1. Sign up at oracle.com/cloud/free → create a **VM instance** (Ampere ARM
   `VM.Standard.A1.Flex` 2 OCPU / 12 GB, or Micro x86 if A1 is full) with an SSH key.
2. SSH in and install Docker:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER   # then log out/in
```

3. Create `docker-compose.yml`:

```yaml
services:
  n8n:
    image: n8nio/n8n:latest
    restart: unless-stopped
    ports:
      - "127.0.0.1:5678:5678"
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - N8N_HOST=0.0.0.0
    volumes:
      - n8n_data:/home/node/.n8n
volumes:
  n8n_data:
```

4. `ANTHROPIC_API_KEY=sk-ant-... docker compose up -d`
5. Open a tunnel to it (no ports to open on Oracle, no domain needed):

```bash
cloudflared tunnel --url http://localhost:5678
```

   You'll get `https://something.trycloudflare.com` — this is your engine address.
   (Quick tunnels change address each restart; for a permanent one, attach a free
   Cloudflare domain later — see Troubleshooting.)

## Part 5 — Connect engine to site

1. In n8n (via the tunnel URL): **Workflows → Import from File** →
   `n8n-workflow-leadloop.json` (in this repo).
2. Open the **Config** node:
   - `BRAND_EMAIL` = your sending Gmail
   - `BOOKING_LINK` = your Calendly link
   - Waits: keep `45s / 4min / 10min` for demos.
3. On `Send E1/E2/E3`, set the Gmail SMTP credential (Gmail → app password:
   myaccount.google.com/apppasswords, needs 2-Step Verification on).
4. **Activate** the workflow (top-right toggle).
5. On Render → Environment: add
   `N8N_WEBHOOK_BASE=https://something.trycloudflare.com`
   then **Manual Deploy → Deploy latest commit** (or just save — Render restarts).

## Part 6 — Test the whole loop (your own email only!)

1. Open your live site → try the store demo.
2. Unlock with **your own** email, click 2–3 products.
3. Submit the popup. Within ~45s, Email #1 should land in your inbox referencing
   the product you clicked + a similar one. Follow-ups at ~4 min and ~10 min.
4. Return to the pitch page — your lead is at the top of the dashboard.

If Email #1 doesn't arrive, check in order: workflow **Active**? tunnel still
running with the same URL? `ANTHROPIC_API_KEY` set on the n8n server? Gmail
credential valid? Render env var saved + redeployed?

## Costs & limits (all $0 within free tiers)

- GitHub private repo: free
- Render free web service: sleeps when idle; 750 build hours/month
- Aiven free MySQL: 1 GB storage — plenty for demo leads
- Oracle Free VM: always-free tier (may need a card for verification, no charge)
- Cloudflare quick tunnel: free, URL changes on restart
- Anthropic: pay-per-use, ~fractions of a cent per email

## Later upgrades (optional)

- Permanent tunnel URL: Cloudflare Zero Trust tunnel + your own free domain
  (e.g. a free `.duckdns.org` or a $10/yr domain) → set `N8N_WEBHOOK_BASE` once.
- Render paid instance ($7/mo) to stop sleeping.
- Custom domain on Render: Settings → Custom Domains (free SSL included).
- Production email timing: change Config waits to e.g. 2 min / 1 day / 3 days.

## Troubleshooting

- **Site loads but dashboard empty / leads don't save:** `DATABASE_URL` wrong or
  migrations not run (Part 3 step 6). Check Render → Logs.
- **Emails never arrive but site works:** engine not connected — see Part 6 checklist.
- **Tunnel URL changed:** update `N8N_WEBHOOK_BASE` on Render and redeploy.
- **Render build fails on `pnpm install`:** make sure `pnpm-lock.yaml` and
  `patches/` folder were committed (they're in the zip).
- **n8n data store `leaddemo` missing:** the imported nodes create/select it;
  if prompted, create a data store named exactly `leaddemo`.
