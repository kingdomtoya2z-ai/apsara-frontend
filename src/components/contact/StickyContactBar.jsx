"use client";

import { useEffect, useState } from "react";
import { ContactActions } from "@/components/contact/ContactActions";
import { allowsContact } from "@/lib/adRules";

/**
 * Sticky bottom contact bar.
 * The primary conversion action stays reachable while the user scrolls the
 * description on a phone — the single biggest UX gain over the React layout.
 *
 * This bar belongs to the ad's own profile, so it appears for every type that
 * collects contact details — Golden and Premium. A Free ad has none, and
 * ContactActions already returns null for it; the bar itself is not rendered
 * either, because this is a fixed element pinned over the bottom of the page
 * and an empty one would sit there intercepting taps.
 */
export function StickyContactBar({ product }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!product) return null;
  if (!allowsContact(product.adType)) return null;

  return (
    <div
      data-sticky-contact=""
      className={[
        "fixed inset-x-0 bottom-[calc(62px+env(safe-area-inset-bottom))] z-40 border-t border-hairline bg-white/97 backdrop-blur",
        "shadow-[var(--shadow-bottomnav)] lg:hidden",
        "transition-transform duration-200",
        visible ? "translate-y-0" : "translate-y-full",
      ].join(" ")}
    >
      <div className="px-3 py-2.5">
        <ContactActions product={product} size="md" showLabels />
      </div>
    </div>
  );
}
