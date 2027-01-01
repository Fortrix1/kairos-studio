# Kairos Studio — Architecture

## Product
Universal agency pitch site for **Kairos Studio** selling browse-abandonment recovery
("we turn people who look and leave into quoted leads") for service businesses and
e-commerce brands. One codebase, three experiences:

- `/` — Kairos pitch page with live recovered-leads dashboard, interactive email-sequence
  preview, similarity map, pricing, FAQ.
- `/demo/roofing` — Apex Roofing service-business demo (5 services).
- `/demo/store` — Northwind Supply e-commerce demo (5 products).

## Core loop (the demo trick)
1. Every product/service click in either demo silently fires `leads.trackClick`
   with a `session_id` (random ID in localStorage — no login, no cookies) and is
   appended to the `clicks` table.
2. After the 2nd distinct click, a slide-in appears tied to the last clicked item
   and captures name + email (`leads.capture`).
3. Capture joins the session's full click trail, picks primary (last/most recent)
   + similar item from the hardcoded similarity map (`shared/catalog.ts`), and
   builds a 3-email sequence from fixed templates filled with product facts.
4. The lead row (email, viewed count, last item, responded-in-seconds) appears on the
   pitch-page dashboard, polled every 5s. Clicking a row opens a masked lead
   summary and a product-specific recovery-email preview.
5. The free-audit contact form saves the request first, then sends an owner notification through
   a Google Apps Script HTTPS relay when `EMAIL_RELAY_URL` and `EMAIL_RELAY_SECRET` are configured.
   SMTP remains an optional fallback for local or paid hosting because Render Free blocks SMTP
   ports. Email failure is logged but does not discard the saved lead.

In production the same events go to an n8n webhook chain (`/track` + `/capture`)
with an LLM filling phrasing and Gmail sending on timers — the site is just an
input device for that system. Here the server + DB play the n8n role so the demo
runs end-to-end in one deploy.

## Design
- **Movement:** Editorial dark agency — near-black ink, warm paper, one burnt-orange accent.
- **Principles:** confident, sparse, evidence-first. The live dashboard is the hero proof, not decoration.
- **Color:** ink `#0b0e13`, paper `#f7f5f0`, signature burnt orange `#e8590c` ("the Kairos moment").
- **Layout:** asymmetric hero with flow diagram, full-bleed demo cards, dashboard as a "terminal" panel.
- **Typography:** Space Grotesk display + Inter body.
- **Brand essence:** "Kairos — we turn lookers into leads." Precise, calm, a little smug.
- **Wordmark:** bold K in an orange square + KAIROS STUDIO letterspaced.
- **Current logo asset:** the supplied cropped Kairos Studio wordmark is used in the pitch-page
  header/footer and project branding. Booking CTAs point to the Google Calendar appointment page
  (`https://calendar.app.google/d5aGh9QLvdXfjy4m7`); audit/contact mail is shown as
  `getkariosstudio@gmail.com`.

## Stack
React 19 + Vite + Tailwind 4 + wouter (client/src), Express + tRPC + Drizzle/MySQL (server),
shared catalog/email logic in `shared/catalog.ts` (used by both client previews and server).
