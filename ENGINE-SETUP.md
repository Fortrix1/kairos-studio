# LeadLoop Engine Setup (real emails via n8n)

The site already saves every click and capture locally and shows the email preview
on-page. This guide turns on the **real inbox moment**: ~45s after someone submits
their email in a demo, a personalized email about what they clicked lands in their
real inbox, followed by 2 follow-ups.

## How it connects

```
Kairos site (this repo)                Your n8n engine
─────────────────────                  ───────────────
product click ──► POST /webhook/track ──► Save Click (data store)
email submit  ──► POST /webhook/capture ─► join clicks → LLM → Wait → Gmail ×3
```

The messenger lives in `server/routers.ts` (`forwardToEngine`). It is **off** until
you set `N8N_WEBHOOK_BASE`. When unset, the site behaves exactly as before.

## Step 1 — Run the engine

1. In n8n: **Workflows → Import from File** → choose `n8n-workflow-leadloop.json`.
2. Open the **Config** node and set:
   - `BRAND_EMAIL` — the Gmail address that sends (e.g. your demo mailbox)
   - `BOOKING_LINK` — your Calendly link
   - Waits (defaults: 45s / 4min / 10min — keep these for demos)
3. Set the `Send E1/E2/E3` nodes' Gmail/SMTP credential (app password).
4. Set env var `ANTHROPIC_API_KEY` where n8n runs (the LLM nodes read it).
5. Create the data store named `leaddemo` if n8n asks (Save Click / Get Clicks / Save Lead use it).
6. **Activate** the workflow, then expose it with your tunnel, e.g.:
   `cloudflared tunnel --url http://localhost:5678`
   You'll get an address like `https://xyz.trycloudflare.com`.

## Step 2 — Point the site at the engine

Set **one** variable on the site's server:

```
N8N_WEBHOOK_BASE=https://xyz.trycloudflare.com
```

- Locally: put it in a `.env` file next to `package.json` (dotenv is already loaded).
- Hosted: use your host's environment-variables panel (Netlify/Vercel/your VPS).

Restart the site after setting it. That's it — clicks and captures now forward
automatically. No code changes needed.

## Step 3 — Test before showing anyone

1. Open your demo (roofing or store).
2. Unlock with **your own** email, click 2–3 products.
3. Wait ~45s: Email #1 should arrive referencing your primary product + a similar one.
4. Follow-ups arrive at ~4min and ~10min after.

If emails don't arrive, check in order: workflow **active**? tunnel URL current
(Cloudflare quick tunnels change each run)? `ANTHROPIC_API_KEY` set? Gmail credential valid?

## Notes

- The engine knows all 10 products (5 roofing + 5 shop) with similarity pairings
  and per-product questions — mirrored in `shared/catalog.ts` for the on-page preview.
- For production, lengthen the waits (e.g. Day 2 / Day 5 spacing in the Config node)
  so follow-ups don't feel instant.
- Never demo with a stranger's email. Always test with your own inbox first.
