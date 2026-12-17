"use client";

import { useState } from "react";
import { ChevronDown, AlertTriangle, ShieldAlert } from "lucide-react";
import { CONTACT } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Expandable scam-prevention panel. Collapsed by default to keep the page short. */
export function ScamAlert({ warnings }) {
  const [open, setOpen] = useState(false);

  return (
    <section
      className="overflow-hidden rounded-[18px] border border-rose-200 bg-surface shadow-[var(--shadow-card)]"
      aria-label="Safety alert"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors sm:px-6 sm:py-5",
          "bg-gradient-to-r from-[#3a1d26] via-[#5a2b35] to-ink-900 hover:from-[#47232e] hover:via-[#6b3440]",
        )}
      >
        <span className="flex min-w-0 items-center gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full border border-rose-300/30 bg-white/10 text-rose-100">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-[14.5px] font-bold leading-snug text-white sm:text-[15.5px]">
              Safety Alert — important scam prevention information
            </span>
            <span className="mt-0.5 block text-[12px] text-rose-100/80">
              {open ? "Click to collapse" : "Click to expand"}
            </span>
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-5 shrink-0 text-rose-100 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div className="border-t border-rose-200/70 bg-[#fbf6f4] px-4 py-5 sm:px-6 sm:py-6">
          <div className="grid gap-3 md:grid-cols-2">
            {warnings.map((w) => (
              <div
                key={w.category}
                className="rounded-[14px] border border-rose-100 border-l-[3px] border-l-danger bg-white p-4 shadow-sm"
              >
                <h3 className="flex items-center gap-2 text-[14px] font-bold text-ink-900">
                  <ShieldAlert className="size-4 shrink-0 text-danger" aria-hidden="true" />
                  {w.category}
                </h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-600">
                  {w.description}
                </p>
              </div>
            ))}
          </div>

          <p className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-[14px] border border-rose-200 bg-white p-4 text-[13.5px] leading-relaxed text-ink-700">
            <strong className="font-semibold text-ink-900">
              Report suspicious activity:
            </strong>
            <span>
              if you meet a suspected scam or suspicious user, report them from
              the profile page or email{" "}
              <a
                href={`mailto:${CONTACT.infoEmail}`}
                className="font-semibold text-brand-700 underline decoration-brand-400 underline-offset-2 hover:text-brand-800"
              >
                {CONTACT.infoEmail}
              </a>
              .
            </span>
          </p>
        </div>
      ) : null}
    </section>
  );
}
