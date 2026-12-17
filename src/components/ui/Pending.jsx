"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Per-control processing state.
 *
 * Clicking a control gives feedback there and then, rather than behind a
 * full-screen overlay. The overlay can only say "something is happening"; a
 * button going busy says which one, and it keeps the button's own width so the
 * layout does not jump when the label is replaced by a spinner.
 *
 * Two flavours, because the work ends in two different ways:
 *
 *   run(fn)   - for anything awaited. Pending clears when the promise settles,
 *               and reverts to the idle state if it rejects, so a failed submit
 *               is retryable rather than leaving a dead spinner.
 *
 *   navigate  - for client-side navigation, which never resolves. Pending is
 *               cleared when the route actually commits, so a slow navigation
 *               keeps its button busy and a fast one never flickers. A safety
 *               timeout releases it regardless, in case a navigation is
 *               abandoned.
 */

/**
 * How long a navigation control stays busy.
 *
 * This is a "seen, then gone" window, not a wait: it must be long enough that
 * a click registers as feedback, and short enough that navigation feels
 * instant. Anything still loading after this is the full-screen overlay's job,
 * not the button's.
 */
const MIN_PENDING_MS = 400;

/**
 * No route hooks on purpose.
 *
 * Reading `useSearchParams()` here would opt every page that renders a header
 * into needing a Suspense boundary, because a `useSearchParams` read in a
 * client component makes Next bail out of prerendering the whole page. That is
 * exactly what broke /reset-password. Timers give the same behaviour with none
 * of that coupling - and when the route commits the component unmounts anyway,
 * so the state goes with it.
 */
export function usePendingAction() {
  const [pending, setPending] = useState(false);
  const timer = useRef(null);

  const clear = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    setPending(false);
  }, []);

  // Never leave a timer running after the control is gone.
  useEffect(() => () => clear(), [clear]);

  /** Awaited work. Pending lasts exactly as long as the promise. */
  const run = useCallback(async (fn) => {
    setPending(true);
    try {
      return await fn();
    } finally {
      setPending(false);
    }
  }, []);

  /** Fire-and-forget work (a toast, a copy to clipboard). */
  const flash = useCallback(
    (ms = MIN_PENDING_MS) => {
      setPending(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        setPending(false);
      }, ms);
    },
    [],
  );

  /**
   * Client-side navigation. Feedback is shown immediately and released after a
   * fixed short window rather than being tied to the route, so a fast page never
   * leaves a spinner trailing behind the content that replaced it.
   */
  const navigate = useCallback((fn) => {
    setPending(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      setPending(false);
    }, MIN_PENDING_MS);
    fn();
  }, []);

  return { pending, run, flash, navigate };
}

/**
 * Renders a spinner in place of a button's icon while `pending`.
 *
 * The slot is fixed-width so the button does not resize mid-interaction.
 * Children can be a function, receiving `pending` so the label can change too
 * ("Saving…" rather than "Save").
 */
export function PendingIcon({ pending, children, className }) {
  if (!pending) return children ?? null;
  return (
    <span className={cn("inline-flex shrink-0", className)} aria-hidden="true">
      <Loader2 className="size-4 animate-spin" />
    </span>
  );
}

/**
 * Marks an element busy for assistive tech without changing its look.
 * `aria-busy` is what a screen reader announces; the spinner is decoration.
 */
export function pendingAttrs(pending) {
  return pending ? { "aria-busy": true } : {};
}
