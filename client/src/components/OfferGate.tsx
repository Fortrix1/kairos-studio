import { useEffect, useRef, useState } from "react";
import { BadgePercent, CheckCircle2, Mail, ShieldCheck, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import type { DemoKind } from "@shared/catalog";
import { DEMO_META } from "@shared/catalog";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  demo: DemoKind;
  sessionId: string;
  open: boolean;
  onUnlocked: () => void;
  onClose: () => void;
}

/**
 * Upfront offer gate. The visitor must leave name + email before
 * the demo site unlocks — the incentive differs by business type:
 *  - E-commerce: 15% off first order (code WELCOME15)
 *  - Roofing:    free roof inspection + quote
 * Submissions create a real lead (same capture endpoint) so the
 * pitch-page dashboard shows them immediately.
 */
export default function OfferGate({ demo, sessionId, open, onUnlocked, onClose }: Props) {
  const meta = DEMO_META[demo];
  const isRoofing = demo === "roofing";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const capture = trpc.leads.capture.useMutation({
    onSuccess: () => {
      setUnlocked(true);
      toast.success(
        isRoofing ? "Inspection requested — check your inbox!" : "15% off unlocked — check your inbox!",
      );
    },
    onError: () => setError("Something went wrong — please check your email and try again."),
  });

  useEffect(() => {
    if (open && !unlocked) {
      const t = setTimeout(() => emailRef.current?.focus(), 400);
      return () => clearTimeout(t);
    }
  }, [open, unlocked]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Please add your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError("Please enter a valid email address.");
    capture.mutate({
      sessionId,
      demo,
      name: name.trim(),
      email: email.trim(),
      // Gate leads start from the flagship item; their real click
      // trail joins the follow-ups as they browse after unlocking.
      primaryItemId: isRoofing ? "metal-roof" : "velocity-runner",
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-full p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          aria-label="Close and preview anyway"
        >
          <X className="h-5 w-5" />
        </button>

        {!unlocked ? (
          <form onSubmit={submit}>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-bold tracking-wide text-orange-800 uppercase">
              {isRoofing ? <Sparkles className="h-3.5 w-3.5" /> : <BadgePercent className="h-3.5 w-3.5" />}
              {isRoofing ? "Limited offer" : "New here? 15% off"}
            </span>
            <h2 className="mt-3 text-2xl leading-tight font-black sm:text-3xl">
              {isRoofing ? (
                <>
                  Get a <span className="text-orange-600">free roof inspection</span> + quote
                </>
              ) : (
                <>
                  Unlock <span className="text-orange-600">15% off</span> your first order
                </>
              )}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {isRoofing
                ? `Drop your details to unlock ${meta.brand} — we'll send your free inspection booking and exact quote. Takes 10 seconds.`
                : `Drop your details to unlock ${meta.brand} — we'll send your 15% code (WELCOME15) and early access to new drops. Takes 10 seconds.`}
            </p>

            <label className="mt-5 block">
              <span className="mb-1.5 block text-xs font-bold tracking-wide text-zinc-600 uppercase">
                Your name
              </span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Miller"
                className="py-2.5"
              />
            </label>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-xs font-bold tracking-wide text-zinc-600 uppercase">
                Email
              </span>
              <Input
                ref={emailRef}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="py-2.5"
              />
            </label>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <Button
              type="submit"
              disabled={capture.isPending}
              className="mt-5 w-full bg-orange-600 py-3 text-base font-semibold hover:bg-orange-500"
            >
              {capture.isPending
                ? "Unlocking…"
                : isRoofing
                  ? "Unlock + book my free inspection →"
                  : "Unlock my 15% off →"}
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              {isRoofing
                ? "No obligation. One confirmation email + your quote."
                : "No spam. Unsubscribe anytime. Free returns for 60 days."}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full text-center text-xs text-zinc-400 underline underline-offset-2 hover:text-zinc-600"
            >
              Preview the site anyway →
            </button>
          </form>
        ) : (
          <div className="py-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h2 className="mt-3 text-2xl font-black">
              {isRoofing ? "You're in — check your inbox!" : "15% off unlocked!"}
            </h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-zinc-600">
              {isRoofing
                ? `We sent your free-inspection confirmation to ${email}. Now browse the services — we'll tailor your quote to what you click.`
                : `Code WELCOME15 is on its way to ${email}. Now browse the drop — we'll follow up with picks based on what you click.`}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-800">
              <Mail className="h-4 w-4" /> {email}
            </div>
            <Button
              onClick={onUnlocked}
              className="mt-5 w-full bg-zinc-950 py-3 font-semibold text-white hover:bg-zinc-800"
            >
              Enter the site →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
