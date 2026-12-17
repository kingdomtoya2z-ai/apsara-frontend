"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Keeps a loading state visible for a minimum time.
 *
 * The search request usually returns in well under 200 ms, so without this the
 * skeleton flashes for one frame and the page appears to flicker. Holding the
 * skeleton for a beat makes the transition deliberate and readable.
 *
 * The request itself is never delayed - only the removal of the placeholder.
 *
 * @param {boolean} active  true while a request is in flight
 * @param {number}  min     minimum time to show the skeleton, in ms
 * @returns {boolean}       whether the skeleton should still be showing
 */
export function useMinimumLoading(active, min = 2000) {
  const [visible, setVisible] = useState(active);
  const shownAt = useRef(0);

  useEffect(() => {
    if (active) {
      shownAt.current = Date.now();
      setVisible(true);
      return undefined;
    }

    // Not loading (any more): wait out the remainder of the minimum window.
    const elapsed = Date.now() - shownAt.current;
    if (elapsed >= min) {
      setVisible(false);
      return undefined;
    }

    const t = setTimeout(() => setVisible(false), min - elapsed);
    return () => clearTimeout(t);
  }, [active, min]);

  return visible;
}
