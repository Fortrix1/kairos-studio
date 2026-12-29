import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock3,
  Mail,
  MousePointerClick,
  ShieldCheck,
  Star,
  Truck,
  X,
} from "lucide-react";
import type { CatalogItem, DemoKind } from "@shared/catalog";
import { CATALOGS, DEMO_META, getItem } from "@shared/catalog";
import { getSessionId, useDemoSession } from "@/lib/session";
import LeadCapture from "./LeadCapture";
import OfferGate from "./OfferGate";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PERKS: Record<DemoKind, { icon: typeof ShieldCheck; text: string }[]> = {
  roofing: [
    { icon: ShieldCheck, text: "Licensed & insured" },
    { icon: BadgeCheck, text: "A+ BBB rating" },
    { icon: Clock3, text: "Free inspections this week" },
  ],
  ecommerce: [
    { icon: Truck, text: "Free shipping over $75" },
    { icon: ShieldCheck, text: "60-day free returns" },
    { icon: BadgeCheck, text: "Carbon-neutral delivery" },
  ],
};

/**
 * One storefront component, two skins. Every product click fires a
 * silent tracking event; after the 2nd distinct click the contextual
 * slide-in appears, tied to whatever they just clicked.
 */
export default function DemoStorefront({ demo }: { demo: DemoKind }) {
  const meta = DEMO_META[demo];
  const items = CATALOGS[demo];
  const { viewed, recordClick } = useDemoSession(demo);
  const [selected, setSelected] = useState<CatalogItem | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureItem, setCaptureItem] = useState<CatalogItem | null>(null);
  const [captured, setCaptured] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try { return localStorage.getItem(`kairos_unlocked:${demo}`) === "1"; } catch { return false; }
  });
  const shownFor = useRef<Set<string>>(new Set());

  const viewedItems = useMemo(
    () => viewed.map((id) => getItem(demo, id)).filter(Boolean) as CatalogItem[],
    [viewed, demo],
  );

  const openItem = (item: CatalogItem) => {
    recordClick(item.id);
    setSelected(item);
  };


  // Upfront gate: first-time visitors unlock the site with the offer form.
  useEffect(() => {
    if (!unlocked) {
      const t = setTimeout(() => setGateOpen(true), 600);
      return () => clearTimeout(t);
    }
  }, [unlocked]);

  const closeCapture = () => {
    setCaptureOpen(false);
    if (captureItem) setCaptured(true);
  };

  const content = (
    <div className="min-h-screen bg-[#f7f5f0] text-zinc-900">
      {/* Demo banner */}
      <div className="bg-zinc-950 px-4 py-2 text-center text-xs text-zinc-300">
        Live demo for <span className="font-semibold text-white">Kairos Studio</span> — every
        click below is tracked silently.{" "}
        <Link href="/" className="font-semibold text-orange-400 underline underline-offset-2">
          ← Back to the pitch page
        </Link>
      </div>

      {/* Store header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href={demo === "roofing" ? "/demo/roofing" : "/demo/store"} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 font-black text-white">
              {meta.brand.charAt(0)}
            </span>
            <span className="leading-tight">
              <span className="block font-bold">{meta.brand}</span>
              <span className="block text-[11px] tracking-wide text-zinc-500 uppercase">
                {meta.tagline}
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex">
            <span className="cursor-pointer hover:text-zinc-900">Services</span>
            <span className="cursor-pointer hover:text-zinc-900">About</span>
            <span className="cursor-pointer hover:text-zinc-900">Reviews</span>
            <span className="cursor-pointer hover:text-zinc-900">Contact</span>
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 sm:flex">
              <MousePointerClick className="h-3.5 w-3.5" />
              {viewed.length} viewed
            </span>
            <Button
              size="sm"
              className="bg-orange-600 font-semibold hover:bg-orange-500"
              onClick={() => {
                if (!unlocked) { setGateOpen(true); return; }
                const fallbackId = viewed[viewed.length - 1] ?? items[0]!.id;
                setCaptureItem(getItem(demo, fallbackId) ?? items[0]!);
                setCaptureOpen(true);
              }}
            >
              <Mail className="mr-1.5 h-4 w-4" />
              {unlocked ? (demo === "roofing" ? "Get free quote" : "Get 15% off") : (demo === "roofing" ? "Free inspection" : "Unlock 15% off")}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-4 sm:px-6">
        <p className="text-xs font-bold tracking-[0.2em] text-orange-600 uppercase">
          {demo === "roofing" ? "Residential & commercial" : "New season drop"}
        </p>
        <h1 className="mt-2 max-w-2xl text-4xl font-black tracking-tight sm:text-5xl">
          {demo === "roofing"
            ? "Roofs done right, warrantied for decades."
            : "Gear built for the way you actually move."}
        </h1>
        <p className="mt-3 max-w-xl text-zinc-600">
          {demo === "roofing"
            ? "Tap any service to see details and pricing. When you're ready, we'll put exact numbers on your roof in about a minute."
            : "Tap any product for the full breakdown. Free shipping over $75 and 60-day returns, always."}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {PERKS[demo].map(({ icon: Icon, text }) => (
            <span
              key={text}
              className="flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium"
            >
              <Icon className="h-3.5 w-3.5 text-orange-600" /> {text}
            </span>
          ))}
        </div>
      </section>

      {/* Product grid */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const isViewed = viewed.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openItem(item)}
                className={cn(
                  "group overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg",
                  isViewed ? "border-orange-400 ring-1 ring-orange-300" : "border-zinc-200",
                )}
              >
                <span className="relative block">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold tracking-wide text-zinc-700 uppercase backdrop-blur">
                    {item.category}
                  </span>
                  {isViewed && (
                    <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      <Check className="h-3 w-3" /> Viewed
                    </span>
                  )}
                </span>
                <span className="block p-4">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-lg font-bold">{item.name}</span>
                    <span className="text-sm font-semibold whitespace-nowrap text-orange-700">
                      {item.priceLabel}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-zinc-600">{item.blurb}</span>
                  <span className="mt-3 flex items-center gap-1 text-sm font-semibold text-zinc-900">
                    View details
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {viewedItems.length > 0 && (
          <p className="mt-8 rounded-xl border border-dashed border-orange-300 bg-orange-50 px-4 py-3 text-center text-sm text-orange-900">
            <MousePointerClick className="mr-1.5 inline h-4 w-4 align-[-2px]" />
            You've viewed {viewedItems.length}{" "}
            {viewedItems.length === 1 ? "item" : "items"}:{" "}
            <strong>{viewedItems.map((i) => i.name).join(" · ")}</strong>
            {viewed.length < 2
              ? " — click one more and watch what happens."
              : " — that's the click trail the follow-up emails are built from."}
          </p>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-sm text-zinc-500 sm:px-6">
          <span>
            © {new Date().getFullYear()} {meta.brand} — demo storefront by Kairos Studio
          </span>
          <span className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> 4.9 · 800+ reviews
          </span>
        </div>
      </footer>

      {/* Product detail overlay */}
      {selected && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
            <div className="relative">
              <img src={selected.image} alt={selected.name} className="h-64 w-full object-cover sm:h-80" />
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="absolute top-4 right-4 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/80"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">
                {selected.category}
              </p>
              <h2 className="mt-1 text-3xl font-black">{selected.name}</h2>
              <p className="mt-1 text-lg font-semibold text-orange-700">{selected.priceLabel}</p>
              <p className="mt-4 leading-relaxed text-zinc-700">{selected.detail}</p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {selected.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-zinc-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {b}
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6 w-full bg-orange-600 py-3 font-semibold hover:bg-orange-500"
                onClick={() => {
                  setSelected(null);
                  setCaptureItem(selected);
                  setCaptureOpen(true);
                }}
              >
                {demo === "roofing" ? "Get my free quote →" : "Use my 15% off →"}
              </Button>
              <p className="mt-2 text-center text-xs text-zinc-500">
                Personalized to the item you just clicked.
              </p>
            </div>
          </div>
        </div>
      )}

      <LeadCapture
        demo={demo}
        sessionId={getSessionId()}
        item={captureItem}
        open={captureOpen}
        onClose={closeCapture}
      />

      {/* Back affordance while captured */}
      {captured && !captureOpen && (
        <Link
          href="/"
          className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-zinc-950 px-4 py-3 text-sm font-semibold text-white shadow-xl transition hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" /> See your lead on the dashboard
        </Link>
      )}
    </div>
  );

  if (unlocked) return content;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none blur-md saturate-50" aria-hidden="true">
        {content}
      </div>
      <div className="fixed inset-0 z-50 bg-zinc-950/40" />
      <OfferGate
        demo={demo}
        sessionId={getSessionId()}
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onUnlocked={() => {
          try { localStorage.setItem(`kairos_unlocked:${demo}`, "1"); } catch { /* ignore */ }
          setUnlocked(true);
          setGateOpen(false);
          setCaptured(true);
        }}
      />
      {!gateOpen && (
        <button
          type="button"
          onClick={() => setGateOpen(true)}
          className="fixed bottom-5 left-1/2 z-[55] -translate-x-1/2 rounded-full bg-orange-600 px-6 py-3.5 text-sm font-bold text-white shadow-2xl transition hover:bg-orange-500"
        >
          {demo === "roofing" ? "Unlock free inspection →" : "Unlock 15% off →"}
        </button>
      )}
    </div>
  );
}
