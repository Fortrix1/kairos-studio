import { COOKIE_NAME } from "@shared/const";
import { buildEmailSequence, getItem, getSimilar, type DemoKind } from "@shared/catalog";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { notifyOwnerOfContactRequest } from "./emailNotifications";
import {
  getSessionClicks,
  getSessionCreatedAt,
  insertContactRequest,
  insertLead,
  listLeads,
  trackClick,
} from "./db";

// ---------------------------------------------------------------------------
// LeadLoop engine hookup
// Forwards demo events to the n8n email engine so the visitor ALSO receives
// the real timed emails in their real inbox (the "check your inbox" moment).
// Turn it on by setting N8N_WEBHOOK_BASE (e.g. https://xyz.trycloudflare.com).
// Leave it unset and the site behaves exactly as before (preview only).
// ---------------------------------------------------------------------------
const N8N_BASE = (process.env.N8N_WEBHOOK_BASE ?? "").replace(/\/+$/, "");

function forwardToEngine(path: string, body: unknown) {
  if (!N8N_BASE) return;
  fetch(`${N8N_BASE}/webhook/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch((err) => console.error(`[engine] ${path} failed:`, err));
}


const demoKind = z.enum(["roofing", "ecommerce"]);

/** Mask an email for the public dashboard feed: ka***@gmail.com (first 2 chars + domain). */
function maskEmail(email: string): string {
  const at = email.indexOf("@");
  if (at < 1) return "***";
  return `${email.slice(0, 2)}***@${email.slice(at + 1)}`;
}

async function seedIfEmpty() {
  const existing = await listLeads(25);
  if (existing.some((r) => r.sessionId.startsWith("seed-"))) return;
  const samples: {
    demo: DemoKind;
    name: string;
    email: string;
    viewed: string[];
    respondedInSec: number;
    minutesAgo: number;
  }[] = [
    { demo: "roofing", name: "Dana W.", email: "dana.w@example.com", viewed: ["metal-roof", "shingles-premium", "metal-coating"], respondedInSec: 48, minutesAgo: 6 },
    { demo: "ecommerce", name: "Priya S.", email: "priya.s@example.com", viewed: ["velocity-runner", "trail-blazer"], respondedInSec: 61, minutesAgo: 19 },
    { demo: "roofing", name: "Marcus T.", email: "marcus.t@example.com", viewed: ["flat-membrane", "metal-coating"], respondedInSec: 39, minutesAgo: 42 },
    { demo: "ecommerce", name: "Lena K.", email: "lena.k@example.com", viewed: ["backpack-25l", "headphones-aurora", "court-classic"], respondedInSec: 54, minutesAgo: 78 },
  ];
  for (const s of samples) {
    const primary = getItem(s.demo, s.viewed[s.viewed.length - 1]!)!;
    const similar = getSimilar(s.demo, primary);
    await insertLead({
      sessionId: `seed-${s.email}`,
      demo: s.demo,
      name: s.name,
      email: s.email,
      primaryItemId: primary.id,
      similarItemId: similar.id,
      viewedItemIds: s.viewed,
      respondedInSec: s.respondedInSec,
      emails: buildEmailSequence({ demo: s.demo, name: s.name, primary, similar }),
    });
  }
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),

  contact: router({
    /** Pitch-page contact / free-audit form submission. */
    submit: publicProcedure
      .input(
        z.object({
          name: z.string().min(1).max(120),
          email: z.string().email().max(320),
          businessType: z.string().max(64).optional(),
          website: z.string().max(320).optional(),
          message: z.string().max(2000).optional(),
        }),
      )
      .mutation(async ({ input }) => {
        const { id } = await insertContactRequest(input);
        // Confirm the form immediately; a slow SMTP provider must not make the visitor wait.
        void notifyOwnerOfContactRequest(input).catch((error) => {
          // Never lose a lead because an email provider is temporarily unavailable.
          console.error("[email] owner notification failed:", error);
        });
        return { id, ok: true as const };
      }),
  }),

  leads: router({
    /** Silent click event from a demo page (the /track webhook equivalent). */
    trackClick: publicProcedure
      .input(
        z.object({
          sessionId: z.string().min(8).max(64),
          demo: demoKind,
          itemId: z.string().min(1).max(64),
        }),
      )
      .mutation(async ({ input }) => {
        await trackClick(input);
        forwardToEngine("track", {
          session_id: input.sessionId,
          event: "click",
          product_id: input.itemId,
          ts: Date.now(),
        });
        return { ok: true as const };
      }),

    /** Email capture: joins the session click trail and builds the sequence. */
    capture: publicProcedure
      .input(
        z.object({
          sessionId: z.string().min(8).max(64),
          demo: demoKind,
          name: z.string().max(120).optional(),
          email: z.string().email().max(320),
          primaryItemId: z.string().max(64).optional(),
        }),
      )
      .mutation(async ({ input }) => {
        const viewed = await getSessionClicks(input.sessionId);
        const primaryId =
          input.primaryItemId ??
          viewed[viewed.length - 1] ??
          "metal-roof";
        const primary = getItem(input.demo, primaryId) ?? getItem(input.demo, "metal-roof")!;
        const similar = getSimilar(input.demo, primary);
        const started = await getSessionCreatedAt(input.sessionId);
        const respondedInSec = started
          ? Math.max(1, Math.round((Date.now() - new Date(started).getTime()) / 1000))
          : null;
        const emails = buildEmailSequence({
          demo: input.demo,
          name: input.name ?? null,
          primary,
          similar,
        });
        const { id } = await insertLead({
          sessionId: input.sessionId,
          demo: input.demo,
          name: input.name ?? null,
          email: input.email,
          primaryItemId: primary.id,
          similarItemId: similar.id,
          viewedItemIds: viewed.length ? viewed : [primary.id],
          respondedInSec,
          emails,
        });
        forwardToEngine("capture", {
          session_id: input.sessionId,
          email: input.email,
          name: input.name ?? "",
          last_product: primary.id,
          demo: input.demo,
          ts: Date.now(),
        });
        return { id, primary, similar, emails, viewedItemIds: viewed };
      }),

    /** Live feed for the pitch-page dashboard. Seeds demo rows on first call. */
    list: publicProcedure.query(async () => {
      await seedIfEmpty();
      const rows = await listLeads(25);
      return rows.map((r) => ({
        id: r.id,
        demo: r.demo as DemoKind,
        name: r.name,
        // Never send the full email to the browser — public dashboard only.
        // Full addresses stay in the database for the owner / n8n engine.
        email: maskEmail(r.email),
        emailMasked: maskEmail(r.email),
        primaryItemId: r.primaryItemId,
        similarItemId: r.similarItemId,
        viewedItemIds: (r.viewedItemIds as string[] | null) ?? [],
        respondedInSec: r.respondedInSec,
        status: r.status,
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
      }));
    }),
  }),
});

export type AppRouter = typeof appRouter;
