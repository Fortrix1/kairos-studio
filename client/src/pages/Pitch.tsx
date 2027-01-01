import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  Eye,
  Inbox,
  Mail,
  MousePointerClick,
  Send,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { CATALOGS, type DemoKind } from "@shared/catalog";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const CALENDLY_URL = "https://calendly.com/"; // TODO: replace with your Calendly link

function itemName(demo: DemoKind, id: string | null): string {
  if (!id) return "—";
  return CATALOGS[demo].find((i) => i.id === id)?.name ?? id;
}

function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

/** Mask an email for public display: ka***@gmail.com — first 2 chars + domain only. */
function maskEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const at = email.indexOf("@");
  if (at < 1) return "***";
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

function recoveryEmail(lead: {
  demo: DemoKind;
  name: string | null;
  primaryItemId: string | null;
  similarItemId: string | null;
}) {
  const firstName = lead.name?.split(" ")[0] || "there";
  const primary = itemName(lead.demo, lead.primaryItemId);
  const similar = itemName(lead.demo, lead.similarItemId);
  const isStore = lead.demo === "ecommerce";
  return {
    sender: isStore ? "Sam from Northwind Supply" : "Dana from Apex Roofing",
    subject: isStore
      ? `Still considering the ${primary}?`
      : `A quick question about your ${primary}`,
    body: isStore
      ? `Hi ${firstName},\n\nYou were looking at the ${primary} on our site earlier. A quick note: it is one of our most popular options for everyday use, and the ${similar} is worth comparing if you want a different fit.\n\nYour 15% welcome offer is still available with code WELCOME15.\n\nAre you mainly comparing comfort, price, or delivery time?\n\nSam\nNorthwind Supply`
      : `Hi ${firstName},\n\nYou were looking at our ${primary} options earlier. The right choice usually depends on the roof's age, your home's design, and whether you want a repair, coating, or full replacement.\n\nIf you are still comparing options, the ${similar} may be worth a look too.\n\nWould a free inspection and written quote help you compare the next step?\n\nDana\nApex Roofing`,
  };
}

/** Live recovered-leads feed — polls the server every 5 seconds. */
function LiveDashboard() {
  const { data } = trpc.leads.list.useQuery(undefined, {
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const leads = data ?? [];
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const weekCount = leads.length;
  const selectedLead = leads.find((lead) => lead.id === selectedLeadId) ?? null;
  const selectedEmail = selectedLead ? recoveryEmail(selectedLead) : null;

  return (
    <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 text-white shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <span className="font-bold tracking-tight">Recovered leads — live</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-zinc-400">
            This week: <strong className="text-white">{weekCount}</strong>
          </span>
          <span className="hidden items-center gap-1.5 text-zinc-500 sm:flex">
            <Timer className="h-4 w-4" /> polls every 5s
          </span>
        </div>
      </div>

      <div className="max-h-[420px] divide-y divide-white/5 overflow-y-auto">
        {leads.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-zinc-500">
            Waiting for the first visitor to try a demo…
          </p>
        )}
        {leads.map((lead, idx) => (
          <button
            key={lead.id}
            type="button"
            onClick={() => setSelectedLeadId(lead.id)}
            className={cn(
              "flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 text-left transition hover:bg-white/10",
              idx === 0 && "bg-orange-500/10",
            )}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold">
              {(lead.emailMasked || lead.email || "?").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {lead.emailMasked ?? maskEmail(lead.email)}
                {lead.name && <span className="ml-2 font-normal text-zinc-400">{lead.name}</span>}
              </p>
              <p className="truncate text-xs text-zinc-400">
                viewed {lead.viewedItemIds.length}{" "}
                {lead.viewedItemIds.length === 1 ? "product" : "products"} · last:{" "}
                {itemName(lead.demo, lead.primaryItemId)}
                {lead.similarItemId && (
                  <>
                    {" "}· also compared: {itemName(lead.demo, lead.similarItemId)}
                  </>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold",
                  lead.demo === "roofing"
                    ? "bg-sky-500/15 text-sky-300"
                    : "bg-violet-500/15 text-violet-300",
                )}
              >
                {lead.demo === "roofing" ? "Apex Roofing" : "Northwind"}
              </span>
              {lead.respondedInSec != null && (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                  Responded in {lead.respondedInSec}s
                </span>
              )}
              <span className="hidden text-[11px] text-zinc-500 sm:inline">
                {timeAgo(lead.createdAt)}
              </span>
            </div>
          </button>
        ))}
      </div>

      {selectedLead && selectedEmail && (
        <div className="border-t border-orange-400/30 bg-orange-500/10 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold tracking-[0.2em] text-orange-300 uppercase">Recovery email preview</p>
              <h3 className="mt-1 text-lg font-bold">What this visitor would receive next</h3>
              <p className="mt-1 text-xs text-zinc-400">Personalized from the service or product they viewed.</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLeadId(null)}
              className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              aria-label="Close email preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[0.75fr_1.25fr]">
            <div className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 text-sm">
              <p className="text-xs font-bold tracking-wider text-zinc-500 uppercase">Lead details</p>
              <p className="mt-3 font-semibold text-white">{selectedLead.emailMasked ?? maskEmail(selectedLead.email)}</p>
              {selectedLead.name && <p className="mt-1 text-zinc-400">{selectedLead.name}</p>}
              <div className="mt-4 space-y-2 text-xs text-zinc-400">
                <p>Viewed: <span className="text-zinc-200">{itemName(selectedLead.demo, selectedLead.primaryItemId)}</span></p>
                <p>Compared with: <span className="text-zinc-200">{itemName(selectedLead.demo, selectedLead.similarItemId)}</span></p>
                <p>Sequence: <span className="text-emerald-300">3 follow-ups prepared</span></p>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white text-zinc-900 shadow-xl">
              <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3">
                <p className="text-xs font-semibold text-zinc-500">From: {selectedEmail.sender}</p>
                <p className="mt-1 text-sm font-bold">{selectedEmail.subject}</p>
                <p className="mt-1 text-xs text-zinc-400">To: {selectedLead.emailMasked ?? maskEmail(selectedLead.email)}</p>
              </div>
              <p className="whitespace-pre-line px-4 py-4 text-sm leading-relaxed text-zinc-700">{selectedEmail.body}</p>
              <div className="border-t border-zinc-100 px-4 py-3 text-[11px] text-zinc-400">Example recovery email — preview only</div>
            </div>
          </div>
        </div>
      )}

      <div className="border-t border-white/10 px-5 py-3 text-xs text-zinc-500">
        Click any lead to open its personalized recovery email preview. Your demo captures appear here at the top, tagged with how fast they converted —{" "}
        <span className="text-zinc-300">that's the click trail, made visible.</span>
        <span className="sr-only">{now}</span>
      </div>
    </div>
  );
}

const FLOW = [
  { icon: MousePointerClick, title: "1 · They browse, silently", text: "Every product click fires an anonymous session event. No login, no cookies, no form — the system just… notices." },
  { icon: Sparkles, title: "2 · The slide-in feels personal", text: "After their 2nd click, a slide-in appears tied to that exact product: “Like the Standing Seam Metal Roof? Get a quote in 60 seconds.”" },
  { icon: Mail, title: "3 · Emails that reference what they did", text: "Email #1 in ~45s names their primary product and one similar alternative. Follow-ups lean on the comparison — lightly, never creepy." },
  { icon: Inbox, title: "4 · You watch it happen live", text: "The recovered lead lands on your dashboard with the full click trail: email, products viewed, last click, response time." },
];

const SIMILARITY: { from: string; to: string; why: string }[] = [
  { from: "Standing Seam Metal Roof", to: "Architectural Shingles", why: "~20% cheaper, similar durability" },
  { from: "Flat Roof Membrane", to: "Metal Roof Coating", why: "Restoration at half the replacement cost" },
  { from: "Velocity Runner", to: "Court Classic", why: "Everyday counterpart, same comfort" },
  { from: "Everyday Backpack 25L", to: "Aurora Headphones", why: "Completes the commute kit" },
];

const PLANS = [
  {
    name: "Launch",
    price: "$497",
    period: "/mo",
    blurb: "For one store or service business getting its first recovery flow live.",
    features: ["Browse-abandonment capture slide-in", "3-email personalized sequence", "Live leads dashboard", "Similarity map for up to 25 products"],
    cta: "Start with Launch",
  },
  {
    name: "Growth",
    price: "$997",
    period: "/mo",
    blurb: "For businesses ready to recover every look-and-leave visitor, everywhere.",
    features: ["Everything in Launch", "Unlimited products & similarity mapping", "LLM-written email phrasing, your structure", "Multi-location / multi-store support", "Weekly recovery report"],
    cta: "Scale with Growth",
    featured: true,
  },
  {
    name: "Studio",
    price: "Custom",
    period: "",
    blurb: "For agencies running recovery across many client sites at once.",
    features: ["Everything in Growth", "White-label client dashboards", "n8n workflow you can inspect & own", "Priority support & onboarding"],
    cta: "Talk to us",
  },
];

const FAQS = [
  {
    q: "Isn't this just email marketing?",
    a: "No — email marketing starts with a list you already have. Browse-abandonment recovery starts with the people who look and leave without ever identifying themselves. We capture them at the moment of intent, then personalize from their actual clicks. That's the part most stores miss entirely.",
  },
  {
    q: "Won't tracking clicks feel creepy?",
    a: "It flips from impressive to creepy only when you over-claim — saying “you spent 20 minutes comparing” instead of referencing one product, lightly, once. Our templates are written to reference what they did, once per email, with an easy opt-out. And clicks alone never trigger email: there's always a consent step first.",
  },
  {
    q: "What do you need from me to launch?",
    a: "A product list (names, prices, photos if you have them) and your sending domain. We build the similarity map, the three email templates, and the tracking snippet — about 15 lines of JS on your site. Most launches are live in under a week.",
  },
  {
    q: "How is this different from a popup plugin?",
    a: "Popups ask. This system notices. A generic popup can't say “saw you were looking at the Standing Seam Metal Roof — the Architectural Shingles run 20% cheaper” because it never watched the clicks. The join between anonymous browsing and the captured email is the whole product.",
  },
];


const CONTACT_EMAIL = "hello@kairosstudio.com"; // TODO: replace with your real inbox

function ContactForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    businessType: "Service business",
    website: "",
    message: "",
  });
  const [error, setError] = useState("");
  const submit = trpc.contact.submit.useMutation({
    onError: () => setError("Something went wrong — please check your details and try again, or email us directly."),
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handle = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Please add your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setError("Please enter a valid email address.");
    submit.mutate({
      name: form.name.trim(),
      email: form.email.trim(),
      businessType: form.businessType,
      website: form.website.trim() || undefined,
      message: form.message.trim() || undefined,
    });
  };

  if (submit.isSuccess) {
    return (
      <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-8 text-center">
        <Check className="mx-auto h-10 w-10 text-emerald-600" />
        <h3 className="mt-3 text-2xl font-black">Request received — check your inbox soon</h3>
        <p className="mt-2 text-zinc-600">
          Thanks, {form.name.split(" ")[0]}. We'll reply to <strong>{form.email}</strong> within
          one business day with your free browse-abandonment audit.
        </p>
        <Button
          variant="outline"
          className="mt-5 border-zinc-950/20"
          onClick={() => {
            submit.reset();
            setForm({ name: "", email: "", businessType: "Service business", website: "", message: "" });
          }}
        >
          Send another message
        </Button>
      </div>
    );
  }

  const field =
    "mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none";

  return (
    <form onSubmit={handle} className="rounded-3xl border border-zinc-950/10 bg-white p-6 shadow-sm sm:p-8">
      <h3 className="text-2xl font-black">Get your free audit</h3>
      <p className="mt-1 text-sm text-zinc-600">
        Tell us where to send it. We'll map your first similarity pairs and show you exactly
        how many look-and-leave visitors you could recover.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-bold tracking-wide text-zinc-600 uppercase">Your name *</span>
          <Input value={form.name} onChange={set("name")} placeholder="Jordan Miller" className={field} />
        </label>
        <label className="block">
          <span className="text-xs font-bold tracking-wide text-zinc-600 uppercase">Email *</span>
          <Input type="email" value={form.email} onChange={set("email")} placeholder="you@yourbusiness.com" className={field} />
        </label>
        <label className="block">
          <span className="text-xs font-bold tracking-wide text-zinc-600 uppercase">Business type</span>
          <select value={form.businessType} onChange={set("businessType")} className={field}>
            <option>Service business</option>
            <option>E-commerce store</option>
            <option>Agency / other</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold tracking-wide text-zinc-600 uppercase">Website (optional)</span>
          <Input value={form.website} onChange={set("website")} placeholder="yourbusiness.com" className={field} />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-bold tracking-wide text-zinc-600 uppercase">
            What's leaking? (optional)
          </span>
          <Textarea
            value={form.message}
            onChange={set("message")}
            rows={4}
            placeholder="e.g. We get 2,000 visitors a month but almost nobody asks for a quote…"
            className={field}
          />
        </label>
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <Button
        type="submit"
        disabled={submit.isPending}
        className="mt-5 w-full bg-orange-600 py-3 text-base font-semibold hover:bg-orange-500"
      >
        <Send className="mr-2 h-4 w-4" />
        {submit.isPending ? "Sending…" : "Send my free audit request →"}
      </Button>
      <p className="mt-3 text-center text-[11px] text-zinc-500">
        One reply with your audit. No spam, no obligation, unsubscribe anytime.
      </p>
    </form>
  );
}

export default function Pitch() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [previewProduct, setPreviewProduct] = useState("metal-roof");

  const previewItem = useMemo(
    () => CATALOGS.roofing.find((i) => i.id === previewProduct) ?? CATALOGS.roofing[0]!,
    [previewProduct],
  );
  const previewSimilar = useMemo(
    () =>
      CATALOGS.roofing.find((i) => i.id === previewItem.similarIds[0]) ??
      CATALOGS.roofing[1]!,
    [previewItem],
  );

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-zinc-950 antialiased">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-zinc-950/10 bg-[#f7f5f0]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <span className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-lg font-black text-white">
              K
            </span>
            <span className="leading-none">
              <span className="block text-sm font-black tracking-[0.18em]">KAIROS</span>
              <span className="block text-[10px] tracking-[0.3em] text-zinc-500">STUDIO</span>
            </span>
          </span>
          <nav className="hidden items-center gap-7 text-sm font-medium text-zinc-600 md:flex">
            <a href="#how" className="hover:text-zinc-950">How it works</a>
            <a href="#dashboard" className="hover:text-zinc-950">Live dashboard</a>
            <a href="#pricing" className="hover:text-zinc-950">Pricing</a>
            <a href="#faq" className="hover:text-zinc-950">FAQ</a>
            <a href="#contact" className="hover:text-zinc-950">Contact</a>
          </nav>
          <a href={CALENDLY_URL} target="_blank" rel="noreferrer">
            <Button className="bg-zinc-950 text-white hover:bg-zinc-800">
              <CalendarClock className="mr-1.5 h-4 w-4" /> Book a call
            </Button>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-10 sm:px-6">
        <p className="inline-flex items-center gap-2 rounded-full border border-orange-300 bg-orange-50 px-3 py-1 text-xs font-bold tracking-wide text-orange-800 uppercase">
          <Sparkles className="h-3.5 w-3.5" /> Browse-abandonment recovery
        </p>
        <h1 className="mt-5 max-w-3xl text-5xl leading-[1.05] font-black tracking-tight sm:text-6xl">
          We turn people who{" "}
          <span className="text-orange-600">look and leave</span> into quoted leads.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
          Your visitors click products, compare options, then vanish — silently. Kairos watches
          those clicks (with consent at capture), then follows up personally: an email that
          references exactly what they were looking at, and the similar option they should
          compare it with. For roofers, stores, clinics, studios — anyone who sells online.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/demo/roofing">
            <Button size="lg" className="bg-orange-600 px-6 text-base font-semibold hover:bg-orange-500">
              Try the roofing demo <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </Link>
          <Link href="/demo/store">
            <Button size="lg" variant="outline" className="border-zinc-950/20 px-6 text-base font-semibold">
              Try the store demo
            </Button>
          </Link>
          <a href="#contact">
            <Button size="lg" variant="outline" className="border-zinc-950/20 px-6 text-base font-semibold">
              Get a free audit
            </Button>
          </a>
        </div>
        <p className="mt-3 text-sm text-zinc-500">
          Click 2 products in either demo. Then come back here and watch your lead appear below.
        </p>
      </section>

      {/* Demo chooser */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          <Link
            href="/demo/roofing"
            className="group overflow-hidden rounded-3xl border border-zinc-950/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <img
              src={CATALOGS.roofing[0]!.image}
              alt="Apex Roofing demo"
              className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
            <span className="block p-6">
              <span className="text-xs font-bold tracking-widest text-sky-700 uppercase">
                Service business demo
              </span>
              <span className="mt-1 block text-2xl font-black">Apex Roofing</span>
              <span className="mt-1 block text-zinc-600">
                Click a roof, get the quote slide-in, then emails referencing your actual
                comparison — metal vs. shingles vs. coating.
              </span>
              <span className="mt-4 flex items-center gap-1.5 font-semibold text-orange-700">
                Try the live demo <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </span>
          </Link>
          <Link
            href="/demo/store"
            className="group overflow-hidden rounded-3xl border border-zinc-950/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <img
              src={CATALOGS.ecommerce[0]!.image}
              alt="Northwind Supply demo"
              className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            />
            <span className="block p-6">
              <span className="text-xs font-bold tracking-widest text-violet-700 uppercase">
                E-commerce demo
              </span>
              <span className="mt-1 block text-2xl font-black">Northwind Supply</span>
              <span className="mt-1 block text-zinc-600">
                Same engine, store skin: browse shoes and bags, get a welcome-code email
                built from the exact pair you clicked.
              </span>
              <span className="mt-4 flex items-center gap-1.5 font-semibold text-orange-700">
                Try the live demo <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </span>
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-zinc-950 py-16 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold tracking-[0.25em] text-orange-400 uppercase">How it works</p>
          <h2 className="mt-2 max-w-2xl text-4xl font-black tracking-tight">
            Not a popup. A system that notices.
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {FLOW.map((s) => (
              <div key={s.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <s.icon className="h-7 w-7 text-orange-400" />
                <h3 className="mt-3 font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{s.text}</p>
              </div>
            ))}
          </div>

          {/* Similarity map */}
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-6">
            <h3 className="text-xl font-bold">The similarity map — designed by you, hardcoded</h3>
            <p className="mt-1 max-w-2xl text-sm text-zinc-400">
              Every product declares what it's compared against. Structure from a human, phrasing
              from the model — never the other way around.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {SIMILARITY.map((row) => (
                <div
                  key={row.from + row.to}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-zinc-900 px-4 py-3 text-sm"
                >
                  <span className="font-semibold">{row.from}</span>
                  <ArrowRight className="h-4 w-4 text-orange-400" />
                  <span className="font-semibold text-orange-300">{row.to}</span>
                  <span className="w-full text-xs text-zinc-500 sm:w-auto sm:flex-1 sm:text-right">
                    {row.why}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard */}
      <section id="dashboard" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-orange-600 uppercase">
              The second wow
            </p>
            <h2 className="mt-2 max-w-xl text-4xl font-black tracking-tight">
              Your click trail, visible on the dashboard
            </h2>
          </div>
          <p className="max-w-sm text-sm text-zinc-600">
            Try a demo, submit your email, return here — your row appears at the top within
            5 seconds, tagged with how fast you converted.
          </p>
        </div>
        <div className="mt-8">
          <LiveDashboard />
        </div>
      </section>

      {/* Email preview */}
      <section className="border-y border-zinc-950/10 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold tracking-[0.25em] text-orange-600 uppercase">
            Written before we build
          </p>
          <h2 className="mt-2 max-w-2xl text-4xl font-black tracking-tight">
            Three emails. One structure. Zero freestyling.
          </h2>
          <p className="mt-3 max-w-2xl text-zinc-600">
            Pick a product and see the exact sequence a visitor receives — primary product,
            similar alternative, one question. This is the skeleton we write first, for every
            client, before touching their site.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-zinc-500">Visitor clicked:</span>
            {CATALOGS.roofing.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => {
                  setPreviewProduct(i.id);
                  setShowEmailPreview(true);
                }}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-semibold transition",
                  previewProduct === i.id
                    ? "bg-orange-600 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
                )}
              >
                {i.name}
              </button>
            ))}
          </div>

          {showEmailPreview && (
            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {[
                {
                  label: "Email #1 · The quote touch",
                  delay: "~45s",
                  subject: `Your ${previewItem.name} quote — quick numbers inside`,
                  body: `Hi Jordan — saw you were looking at the ${previewItem.name} on our site. ${previewItem.sentence}\n\nIf you're comparing options, the ${previewSimilar.name} is worth a look — ${previewItem.similarWhy}.\n\nQuick question: ${previewItem.question}\n\nHappy to put exact numbers on your roof — no pressure either way.\n\n— Maya from Apex Roofing`,
                },
                {
                  label: "Email #2 · The alternative angle",
                  delay: "~4 min",
                  subject: `Worth a look too: ${previewSimilar.name}`,
                  body: `Hi Jordan, circling back on the ${previewSimilar.name} idea from my last note. ${previewSimilar.sentence}\n\n${previewSimilar.proof}\n\nWant me to hold a slot for a free inspection this week? It takes about 20 minutes and you keep the written quote either way.\n\n— Maya from Apex Roofing`,
                },
                {
                  label: "Email #3 · The soft close",
                  delay: "~10 min",
                  subject: "Should I check back next month?",
                  body: `Hi Jordan, no worries at all if the timing isn't right — roofs have a way of becoming urgent at the worst moments.\n\nWant me to check back next month, or is there a better time to reach you?\n\n— Maya from Apex Roofing`,
                },
              ].map((em) => (
                <div key={em.label} className="rounded-2xl border border-zinc-200 bg-[#f7f5f0] p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-orange-700 uppercase">
                      <Mail className="h-3.5 w-3.5" /> {em.label}
                    </span>
                    <span className="text-[11px] text-zinc-500">{em.delay}</span>
                  </div>
                  <p className="mt-2 text-sm font-bold">Subject: {em.subject}</p>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-zinc-700">
                    {em.body}
                  </p>
                </div>
              ))}
            </div>
          )}
          {!showEmailPreview && (
            <p className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
              <Eye className="h-4 w-4" /> Choose a product above to preview its personalized
              sequence.
            </p>
          )}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-xs font-bold tracking-[0.25em] text-orange-600 uppercase">Pricing</p>
        <h2 className="mt-2 text-4xl font-black tracking-tight">
          Priced like a revenue line, not a plugin.
        </h2>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                "relative flex flex-col rounded-3xl border p-6",
                plan.featured
                  ? "border-zinc-950 bg-zinc-950 text-white shadow-2xl"
                  : "border-zinc-950/10 bg-white",
              )}
            >
              {plan.featured && (
                <span className="absolute -top-3 right-5 rounded-full bg-orange-600 px-3 py-1 text-[11px] font-bold tracking-wide text-white uppercase">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <p className="mt-1 text-4xl font-black">
                {plan.price}
                <span className={cn("text-base font-medium", plan.featured ? "text-zinc-400" : "text-zinc-500")}>
                  {plan.period}
                </span>
              </p>
              <p className={cn("mt-2 text-sm", plan.featured ? "text-zinc-400" : "text-zinc-600")}>
                {plan.blurb}
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" /> {f}
                  </li>
                ))}
              </ul>
              <a href={CALENDLY_URL} target="_blank" rel="noreferrer" className="mt-6 block">
                <Button
                  className={cn(
                    "w-full py-3 font-semibold",
                    plan.featured
                      ? "bg-orange-600 text-white hover:bg-orange-500"
                      : "bg-zinc-950 text-white hover:bg-zinc-800",
                  )}
                >
                  {plan.cta}
                </Button>
              </a>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-zinc-500">
          Every plan starts with the same 20-minute walkthrough of your current traffic —{" "}
          <a href={CALENDLY_URL} target="_blank" rel="noreferrer" className="font-semibold text-orange-700 underline underline-offset-2">
            book a call
          </a>{" "}
          and we'll map your first similarity pairs live.
        </p>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <h2 className="text-4xl font-black tracking-tight">Honest questions, straight answers</h2>
        <div className="mt-8 divide-y divide-zinc-950/10 rounded-3xl border border-zinc-950/10 bg-white">
          {FAQS.map((f, i) => (
            <div key={f.q}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-bold"
              >
                {f.q}
                {openFaq === i ? (
                  <X className="h-5 w-5 shrink-0 text-orange-600" />
                ) : (
                  <ChevronDown className="h-5 w-5 shrink-0 text-zinc-400" />
                )}
              </button>
              {openFaq === i && (
                <p className="px-6 pb-6 leading-relaxed text-zinc-600">{f.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      
      {/* Contact */}
      <section id="contact" className="border-t border-zinc-950/10 bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-orange-600 uppercase">Contact Kairos Studio</p>
            <h2 className="mt-2 text-4xl font-black tracking-tight">
              Tell us where to send your audit
            </h2>
            <p className="mt-3 max-w-md leading-relaxed text-zinc-600">
              This is the same capture moment we build for clients — name, email, one question —
              except here it's collecting <em>your</em> next client. Prefer to talk first?
            </p>
            <div className="mt-6 space-y-3">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-[#f7f5f0] px-5 py-4 font-semibold transition hover:border-orange-400"
              >
                <Mail className="h-5 w-5 text-orange-600" />
                {CONTACT_EMAIL}
              </a>
              <a
                href={CALENDLY_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-[#f7f5f0] px-5 py-4 font-semibold transition hover:border-orange-400"
              >
                <CalendarClock className="h-5 w-5 text-orange-600" />
                Book a 20-minute call instead
              </a>
              <p className="flex items-center gap-2 px-1 text-sm text-zinc-500">
                <Timer className="h-4 w-4" /> We reply within one business day.
              </p>
            </div>
          </div>
          <ContactForm />
        </div>
      </section>

      <footer className="bg-zinc-950 py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-lg font-black">
              K
            </span>
            <span className="leading-none">
              <span className="block text-sm font-black tracking-[0.18em]">KAIROS</span>
              <span className="block text-[10px] tracking-[0.3em] text-zinc-500">STUDIO</span>
            </span>
          </span>
          <p className="text-sm text-zinc-400">
            Browse-abandonment recovery for services & e-commerce.{" "}
            <a href={CALENDLY_URL} target="_blank" rel="noreferrer" className="font-semibold text-orange-400 underline underline-offset-2">
              Book a call →
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
