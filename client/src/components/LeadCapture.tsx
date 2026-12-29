import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Mail, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import type { CatalogItem, DemoKind, LeadEmail } from "@shared/catalog";
import { DEMO_META } from "@shared/catalog";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CaptureResult {
  emails: LeadEmail[];
  primary: CatalogItem;
  similar: CatalogItem;
}

interface Props {
  demo: DemoKind;
  sessionId: string;
  /** Item the slide-in is tied to (their most recent click). */
  item: CatalogItem | null;
  open: boolean;
  onClose: () => void;
}

/**
 * Contextual slide-in that appears after the visitor's 2nd distinct
 * click. The pitch is their own click history — which is exactly
 * what makes the capture feel natural instead of annoying.
 */
export default function LeadCapture({ demo, sessionId, item, open, onClose }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<CaptureResult | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const capture = trpc.leads.capture.useMutation({
    onSuccess: (data) => {
      setResult({
        emails: data.emails as LeadEmail[],
        primary: data.primary as CatalogItem,
        similar: data.similar as CatalogItem,
      });
      toast.success("Request received — check your inbox!");
    },
    onError: () => setError("Something went wrong — please check your email and try again."),
  });

  useEffect(() => {
    if (open && !result) {
      const t = setTimeout(() => emailRef.current?.focus(), 450);
      return () => clearTimeout(t);
    }
  }, [open, result]);

  if (!item) return null;
  const meta = DEMO_META[demo];
  const isRoofing = demo === "roofing";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    capture.mutate({
      sessionId,
      demo,
      name: name.trim() || undefined,
      email: email.trim(),
      primaryItemId: item.id,
    });
  };

  return (
    <div
      className={cn(
        "fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-zinc-950 text-white shadow-2xl transition-transform duration-500 ease-out",
        open ? "translate-x-0" : "translate-x-full",
      )}
      aria-hidden={!open}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <span className="flex items-center gap-2 text-xs font-semibold tracking-widest text-orange-400 uppercase">
          <Sparkles className="h-4 w-4" /> {meta.brand}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!result ? (
        <form onSubmit={submit} className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-6">
          <div>
            <h3 className="text-2xl leading-snug font-bold">
              Like the {item.name}?{" "}
              <span className="text-orange-400">
                {isRoofing ? "Get a quote in 60 seconds" : "Get 15% off your first order"}
              </span>
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              {isRoofing
                ? "Tell us where to send the numbers. No spam, no obligation — just the quote and one helpful follow-up."
                : "Tell us where to send your welcome code. No spam — just the discount and one helpful follow-up."}
            </p>
          </div>

          <img
            src={item.image}
            alt={item.name}
            className="h-36 w-full rounded-xl object-cover"
          />

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-300 uppercase">
              Your name
            </span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Miller"
              className="border-white/15 bg-white/5 text-white placeholder:text-zinc-500"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold tracking-wide text-zinc-300 uppercase">
              Email
            </span>
            <Input
              ref={emailRef}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="border-white/15 bg-white/5 text-white placeholder:text-zinc-500"
            />
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}

          <Button
            type="submit"
            disabled={capture.isPending}
            className="mt-auto w-full bg-orange-600 py-3 text-base font-semibold hover:bg-orange-500"
          >
            {capture.isPending
              ? "Sending…"
              : isRoofing
                ? "Get my quote →"
                : "Claim 15% off →"}
          </Button>
          <p className="text-center text-[11px] text-zinc-500">
            Demo — your details are only used to show the recovery flow live.
          </p>
        </form>
      ) : (
        <div className="flex flex-1 flex-col overflow-y-auto px-5 py-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-1 h-8 w-8 shrink-0 text-emerald-400" />
            <div>
              <h3 className="text-xl font-bold">Request received — check your inbox!</h3>
              <p className="mt-1 text-sm text-zinc-400">
                In the live system, Email #1 lands in ~45 seconds. Here's exactly what
                would arrive, built from your clicks:
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {result.emails.map((em, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-orange-400 uppercase">
                    <Mail className="h-3.5 w-3.5" /> {em.label}
                  </span>
                  <span className="text-[11px] text-zinc-500">{em.delay}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">Subject: {em.subject}</p>
                <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-zinc-300">
                  {em.body}
                </p>
              </div>
            ))}
          </div>

          <Button
            onClick={onClose}
            className="mt-6 w-full bg-orange-600 py-3 font-semibold hover:bg-orange-500"
          >
            See it on the Kairos dashboard →
          </Button>
        </div>
      )}
    </div>
  );
}
