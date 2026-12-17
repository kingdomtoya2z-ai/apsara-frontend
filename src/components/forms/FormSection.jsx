"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Titled group inside a form. Gives the form its visual rhythm. */
export function FormSection({ title, description, children, className, step }) {
  const [open, setOpen] = useState(true);

  return (
    <section
      className={cn("surface overflow-hidden", className)}
      aria-labelledby={`fs-${slugifyId(title)}`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 border-b border-hairline bg-ink-50 px-5 py-3.5 text-left"
      >
        <span className="flex items-center gap-2.5">
          {step ? (
            <span
              className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-500 text-[12px] font-bold text-ink-900"
              aria-hidden="true"
            >
              {step}
            </span>
          ) : null}
          <span>
            <span
              id={`fs-${slugifyId(title)}`}
              className="block text-[15px] font-bold text-ink-900"
            >
              {title}
            </span>
            {description ? (
              <span className="block text-[12.5px] text-ink-500">
                {description}
              </span>
            ) : null}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-4.5 shrink-0 text-ink-400 transition-transform",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? <div className="space-y-4 p-5">{children}</div> : null}
    </section>
  );
}

function slugifyId(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Character counter with a recommended range. */
export function CharCount({ value, max, recommended }) {
  const n = String(value || "").length;
  const over = n > max;
  return (
    <p
      className={cn(
        "mt-1 text-right text-[11.5px]",
        over ? "font-semibold text-danger" : "text-ink-400",
      )}
    >
      {n}/{max}
      {recommended ? ` (recommended)` : ""}
    </p>
  );
}
