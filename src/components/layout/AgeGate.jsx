import Link from "next/link";
import { AgeGateActions } from "./AgeGateActions";

/**
 * 18+ age gate.
 *
 * Rendered on the server so it is present in the HTML - crawlers, no-JS
 * visitors and anyone auditing the site all see it, and the page content stays
 * indexable underneath.
 *
 * Visibility is CSS-driven: the element is `display:none` by default and only
 * shown when an inline script in <head> adds `gate-on` to <html>. The script
 * runs before first paint, so returning visitors never see a flash, and because
 * nothing reads cookies on the server the public pages stay statically
 * cacheable.
 *
 * The React app only checked sessionStorage in a useEffect, so the gate never
 * appeared in server-rendered HTML at all.
 */
export function AgeGate() {
  return (
    <div
      data-age-gate=""
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-ink-900/75 px-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-[18px] border border-brand-200/70 bg-[#fdfbf7] p-7 text-center shadow-[var(--shadow-pop)]">
        <p
          className="font-display text-[15px] font-bold italic tracking-[0.08em] text-brand-700"
          aria-hidden="true"
        >
          18+
        </p>
        <h2
          id="age-gate-title"
          className="mt-2 text-2xl font-extrabold text-ink-900"
        >
          Are you 18 or older?
        </h2>
        <div className="mx-auto mt-3 h-1 w-12 rounded-full bg-brand-500" />
        <p className="mt-5 text-[14.5px] leading-relaxed text-ink-600">
          This website contains adult content. You must be{" "}
          <strong className="font-bold text-brand-700">18 years or older</strong>{" "}
          to access it.
        </p>

        <AgeGateActions />

        <p className="mt-5 text-[11.5px] leading-relaxed text-ink-400">
          By continuing you agree to our{" "}
          <Link href="/terms" className="underline hover:text-ink-600">
            Terms &amp; Conditions
          </Link>{" "}
          and{" "}
          <Link href="/privacy-policy" className="underline hover:text-ink-600">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

/**
 * Inline script injected into <head>, runs before first paint.
 *
 * Adds `gate-on` to <html> only when the visitor has not answered yet, so the
 * gate shows on the very first paint and never flashes for someone who already
 * answered earlier in this session.
 *
 * sessionStorage (not a cookie) is what limits the gate to once per SESSION,
 * matching the React app, which stored `ageVerified` in sessionStorage. Reading
 * sessionStorage from <head> is safe: it is origin-scoped and synchronous.
 */
export const AGE_GATE_SCRIPT = `(function(){try{if(sessionStorage.getItem("ageVerified")!=="true"){document.documentElement.className+=" gate-on";}}catch(e){document.documentElement.className+=" gate-on";}})();`;
