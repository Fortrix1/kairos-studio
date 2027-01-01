# Kairos Studio — Requirements

## User request (from pasted briefs)
- Agency name is **Kairos Studio** (spelled "karios" by user; brand presented as Kairos Studio).
- Make it **universal**: not roofing-only. Works for services and e-commerce.
- Build: (1) pitch page, (2) roofing service demo, (3) e-commerce demo.
- Demo mechanics v2 (click-based personalization, Klaviyo browse-abandonment style):
  - Silent click tracking with session_id in localStorage, no login/cookies.
  - Slide-in capture after 2nd product click, tied to the clicked item.
  - Capture joins the click trail to the email.
  - Email #1 (~45s) references primary + similar product; #2 (~4 min) alternative
    angle; #3 soft close. Templates with variables + similarity map defined first.
  - Pitch-page dashboard shows recovered lead: email, viewed count, last item,
    response time, and a clickable personalized recovery-email preview.
  - Pricing section and contact area link "Book a call" to the owner's Google Calendar booking page.
- Don't over-claim: reference browsing lightly, once per email.

## Decisions
- Single deploy (Manus web-db-user) instead of Netlify x2 + Oracle VPS + n8n for the
  demo: server + MySQL play the `/track` webhook + join + sequence roles so the wow
  moment works end-to-end today. Production n8n version documented in architecture.md.
- Emails are shown as an in-page preview after capture (demo mode) rather than sent;
  structure mirrors the real timed sequence.
- Contact/audit requests use `getkariosstudio@gmail.com` as the public inbox and are stored in
  the live lead/contact system; booking CTAs use the owner's Google Calendar appointment page
  so prospects choose a time instead of calling unexpectedly.
- After a contact request is saved, send an owner notification to `getkariosstudio@gmail.com`
  through a Google Apps Script HTTPS relay because Render Free blocks outbound SMTP ports; never
  expose the relay secret in the browser.
- Use the supplied Kairos Studio wordmark in the website header, footer, and project branding.
- Dashboard seeded with 4 sample recovered leads so the feed is alive on first load;
  real captures appear at the top tagged with their real response time.
- Product photos AI-generated (10 used; watch/sunglasses cut after hitting the daily
  image limit — store runs 5 products).

## Acceptance
- [ ] Pitch page explains browse-abandonment recovery for services + e-commerce.
- [ ] Both demos track clicks silently; slide-in fires after 2nd distinct click.
- [ ] Capture creates a lead visible on the dashboard within 5s polling, with
      viewed count, last item, responded-in seconds.
- [ ] Email preview references the visitor's actual primary + similar items.
- [ ] Works on mobile; no login required anywhere.
