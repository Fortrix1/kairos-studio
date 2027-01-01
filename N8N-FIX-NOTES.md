# n8n Render fix — verified research (Dec 2026)

## User situation
- Site live: https://kairos-studio-txnu.onrender.com (Render free Docker, TiDB Cloud MySQL, DATABASE_URL ends /test, username 4Aj63PqanNMLcRi.root works after explicit URL parse + TLS fix in server/db.ts pushed by user themselves)
- Emails masked on dashboard (ka***@gmail.com) — done, verified live.
- n8n: user created GitHub repo kairos-n8n from render-examples/n8n template, deployed Blueprint on Render (free web service + free Postgres n8n-db). Gets 502 Bad Gateway.
- Logs show: `n8n ready on ::, port 5678` then `FATAL ERROR: JavaScript heap out of memory` (heap ~250MB), restart loop. Also Python task runner warnings (n8n 2.x/3.x internal mode).
- Assistant previously told user to change render.yaml image `docker.io/n8nio/n8n:latest` -> `docker.io/n8nio/n8n:1.82.3`. User logs at 03:13 still show new-version warnings (N8N_RUNNERS_MODE deprecation, Python runner) => edit did NOT apply on Render yet (Blueprint auto-sync may be off / needs Manual sync, or edit not committed to correct branch/repo, or Render cached latest).

## Workflow compatibility (CRITICAL correction)
File: n8n-workflow-leadloop.json (21 nodes, name "LeadLoop Engine (Kairos)")
Node typeVersions:
- Config: n8n-nodes-base.set v3.4
- Webhook Track/Capture: webhook v2
- Save Click / Get Clicks / Save Lead: n8n-nodes-base.dataStore v1 (storeId name "leaddemo", operations create/getMany)
- Join Context, Prompt E1/E2/E3, Compute Lead Record: code v2
- Respond OK: respondToWebhook v1.1
- LLM E1/E2/E3: httpRequest v4.2
- Wait E1/E2/E3: wait v1.1
- Send E1/E2/E3: emailSend v2.1
CONCLUSION: 1.82.3 is TOO OLD — Data Store node + Set v3.4 + HTTP v4.2 likely unavailable/broken there. Do NOT use 1.82.3. Need a middle 1.x late version (e.g. 1.120.4 confirmed exists on Docker Hub) that has Data Store and runs in 512MB. Data Store appears to be the newer "Data Table" feature (docs: n8n-nodes-base.datatable). Verify minimum version before final instruction; candidate 1.120.4.

## Render free limits
- Free web service: 512MB RAM, sleeps after 15 min idle. Latest n8n (2.x/3.x, stable 3.7.6 Dec 2026 per n8ncommunity tracker) OOMs on 512MB. Render docs recommend 1c-2g paid for n8n.
- Free Postgres expires after 30 days.
- Blueprint changes: push to linked branch triggers sync IF auto-sync on; otherwise click "Manual sync" on Blueprint page (Render docs infrastructure-as-code). User must verify render.yaml actually says new tag on GitHub main, then Manual sync, wait for redeploy, check Logs no longer show Python runner warnings.

## Sources
- https://render.com/docs/deploy-n8n (official template, Postgres recommended, free limits)
- https://raw.githubusercontent.com/render-examples/n8n/main/render.yaml (image latest, env vars)
- https://docs.n8n.io/deploy/host-n8n/configure-n8n/scaling/fix-memory-issues (heap OOM, NODE_OPTIONS)
- https://docs.n8n.io/integrations/builtin/node-versions + datatable.md (node versioning)
- https://hub.docker.com/layers/n8nio/n8n/1.120.4 (image exists)
- https://render.com/docs/infrastructure-as-code (Manual sync)

## Next correct instruction to user (simple words)
1. Correction: ignore 1.82.3 (too old for workflow).
2. In kairos-n8n repo render.yaml set image to docker.io/n8nio/n8n:1.120.4 (verify), commit.
3. In Render: open Blueprint kairos-n8n -> Manual sync (or wait auto-sync), wait Live.
4. Open n8n URL, create owner account.
5. Add env on n8n service: WEBHOOK_URL=<n8n url>/ , ANTHROPIC_API_KEY=... ; Save/deploy.
6. Import n8n-workflow-leadloop.json, Config node: BRAND_EMAIL (user's karosagency@gmail.com seen earlier), BOOKING_LINK placeholder calendly.com/REPLACE — user must supply real.
7. Create data store "leaddemo" if prompted. Set Gmail SMTP credential on Send E1/E2/E3 (app password).
8. Activate workflow.
9. On Kairos SITE service (not n8n) add env N8N_WEBHOOK_BASE=<n8n url>, redeploy.
10. Test with user's own email only.
Fallback if 1.120.4 still OOMs: reduce memory (disable runners if supported, NODE_OPTIONS=--max-old-space-size=384, execution pruning) or paid 1c-2g, or local n8n + Cloudflare tunnel test.
