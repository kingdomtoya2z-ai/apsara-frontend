"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * FAQ accordion.
 * The answer text is present in the DOM on first paint (CSS-hidden, not
 * JS-conditional) so crawlers see it — the React app rendered answers only
 * after the first click, which made the FAQ page invisible to search engines.
 */
export function FaqAccordion({ faqs }) {
  const [open, setOpen] = useState(0);

  return (
    <div className="surface divide-y divide-hairline overflow-hidden">
      {faqs.map((faq, i) => {
        const isOpen = open === i;
        return (
          <div key={faq.question}>
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? -1 : i)}
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-ink-50"
              >
                <span
                  className={cn(
                    "text-[14.5px] font-semibold",
                    isOpen ? "text-brand-700" : "text-ink-900",
                  )}
                >
                  {faq.question}
                </span>
                <ChevronDown
                  className={cn(
                    "size-4.5 shrink-0 text-ink-400 transition-transform",
                    isOpen && "rotate-180",
                  )}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <div
              id={`faq-panel-${i}`}
              hidden={!isOpen}
              className="px-5 pb-4 text-[14px] leading-[1.7] text-ink-600"
            >
              {faq.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
