/**
 * Shared body scroll lock.
 *
 * Three separate overlays need to stop the page scrolling behind them: the
 * route-change loader, dialogs, and the mobile navigation drawer. Each used to
 * read `body.style.overflow`, set it to "hidden", and put back what it read.
 *
 * That is not safe when two of them overlap, and they do overlap constantly -
 * opening the filter sheet triggers a navigation, so the loader is live at the
 * moment the dialog locks:
 *
 *   loader locks, body = "hidden"
 *   dialog opens, reads prev = "hidden", body = "hidden"
 *   loader finishes, restores its own prev = ""   <- body now scrolls again,
 *                                                     with the dialog open
 *   dialog closes, restores its prev = "hidden"  <- page can never scroll again
 *
 * The second failure is the "scroll gets stuck at times" report: the restore is
 * a snapshot, so whoever restores last wins, and the winner is not necessarily
 * the last one to lock.
 *
 * This counts holders instead. The first `lockScroll()` captures the original
 * styles and applies the lock; every later one is a no-op. Only the final
 * release restores the captured values, so overlapping locks always unwind to
 * the true original state regardless of the order they finish in.
 */

let holders = 0;

/** Styles to put back, captured on the first lock of a group. */
let saved = { overflow: "", paddingRight: "" };

/**
 * Lock body scroll. Returns a release function.
 *
 * The returned function is idempotent, so a component can call it from a
 * cleanup path without tracking whether it already has.
 */
export function lockScroll() {
  if (typeof document === "undefined") return () => {};

  holders += 1;

  if (holders === 1) {
    const { body } = document;
    saved = {
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
    };

    // The scrollbar disappears once overflow is hidden, which shifts the page
    // sideways. Put the space back so nothing jumps.
    const gap = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
  }

  let released = false;
  return function releaseScroll() {
    if (released) return;
    released = true;
    holders -= 1;

    if (holders <= 0) {
      holders = 0;
      document.body.style.overflow = saved.overflow;
      document.body.style.paddingRight = saved.paddingRight;
    }
  };
}

/**
 * Force every lock off and restore the captured styles.
 *
 * A counted lock is only as good as its weakest release path: one component
 * that acquires and never releases would otherwise disable scrolling for the
 * whole session, with no way to recover short of a reload. That is a far worse
 * failure than the race this module exists to fix.
 *
 * `RouteProgress` calls this on every navigation, which is both the correct
 * semantic - a dialog or drawer belonging to the page you just left must not
 * keep the new page locked - and a guaranteed self-heal if any release path
 * ever leaks. Cost is one property write per navigation.
 */
export function resetScrollLock() {
  holders = 0;
  if (typeof document === "undefined") return;
  document.body.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
}

/**
 * Test/debug helper: how many overlays currently hold the lock.
 * Exported so the behaviour is assertable rather than folklore.
 */
export function scrollLockHolders() {
  return holders;
}
