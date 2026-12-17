"use client";

/**
 * Age-gate decision.
 *
 * The overlay is rendered by the SERVER component (AgeGate) so it exists in the
 * HTML for crawlers, no-JS visitors and compliance audits. Visibility is
 * CSS-driven: hidden by default, shown only when an inline script in <head>
 * adds `gate-on` to <html>. That script runs before first paint, so a visitor
 * who already answered never sees a flash — and because nothing reads storage
 * on the server, the public pages stay statically cacheable.
 *
 * The answer is kept in sessionStorage, so the gate is asked **once per
 * session** and then stops appearing — the same behaviour as the React app,
 * which stored `ageVerified` in sessionStorage.
 */
export function AgeGateActions() {
  const hide = () => {
    const gate = document.querySelector("[data-age-gate]");
    if (gate) gate.style.display = "none";
    document.documentElement.classList.remove("gate-on");
  };

  return (
    /*
     * `flex-1` is `flex: 1 1 0%`. In a COLUMN flex container flex-basis applies to
     * the HEIGHT, so it overrode `h-12` and collapsed both buttons to text
     * height. `w-full sm:flex-1` keeps the 48px target and full-width stacking
     * on mobile, and still shares the row evenly from `sm` up.
     */
    <div className="mt-7 flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        onClick={() => {
          // "No" leaves the gate up: the visitor stays blocked and will be
          // asked again next time, because nothing is stored.
          hide();
        }}
        className="h-12 w-full rounded-[10px] bg-ink-100 text-[15px] font-semibold text-ink-600 transition-colors hover:bg-ink-200 sm:flex-1"
      >
        No, Exit
      </button>
      <button
        type="button"
        onClick={() => {
          try {
            sessionStorage.setItem("ageVerified", "true");
          } catch {
            /* storage blocked — the gate still closes for this page view */
          }
          hide();
        }}
        data-autofocus
        className="h-12 w-full rounded-[10px] bg-brand-500 text-[15px] font-semibold text-ink-900 transition-colors hover:bg-brand-400 sm:flex-1"
      >
        Yes, I am 18+
      </button>
    </div>
  );
}
