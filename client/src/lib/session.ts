import { useCallback, useEffect, useRef, useState } from "react";
import type { DemoKind } from "@shared/catalog";
import { trpc } from "./trpc";

const KEY = "kairos_session_id";
const VIEWED_KEY = "kairos_viewed";

export function getSessionId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID().replace(/-/g, "")
          : `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "anon-session";
  }
}

function readViewed(demo: DemoKind): string[] {
  try {
    const raw = localStorage.getItem(`${VIEWED_KEY}:${demo}`);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * Silent click tracking for a demo page. Every product click is
 * appended server-side against the anonymous session_id; the local
 * viewed-list drives the slide-in trigger (fires after the 2nd
 * distinct click) and works even before the server responds.
 */
export function useDemoSession(demo: DemoKind) {
  const utils = trpc.useUtils();
  const track = trpc.leads.trackClick.useMutation();
  const [viewed, setViewed] = useState<string[]>(() => readViewed(demo));
  const [lastClicked, setLastClicked] = useState<string | null>(null);
  const sessionIdRef = useRef<string>("");

  useEffect(() => {
    sessionIdRef.current = getSessionId();
  }, []);

  const recordClick = useCallback(
    (itemId: string) => {
      const sessionId = sessionIdRef.current || getSessionId();
      sessionIdRef.current = sessionId;
      track.mutate(
        { sessionId, demo, itemId },
        { onSettled: () => void utils.leads.list.invalidate() },
      );
      setViewed((prev) => {
        if (prev.includes(itemId)) return prev;
        const next = [...prev, itemId];
        try {
          localStorage.setItem(`${VIEWED_KEY}:${demo}`, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
        return next;
      });
      setLastClicked(itemId);
    },
    [demo, track, utils],
  );

  return { sessionId: sessionIdRef, viewed, lastClicked, recordClick };
}
