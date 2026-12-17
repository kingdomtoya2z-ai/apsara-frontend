import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional class names, last-wins on conflicting Tailwind utilities. */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/** Trim a string, return "" for nullish. */
export function str(v) {
  return v == null ? "" : String(v);
}

/** Coerce the "undefined" string that the backend sometimes stores. */
export function safeStr(v) {
  const s = str(v).trim();
  return s === "undefined" || s === "null" ? "" : s;
}

export function formatDate(value, opts) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", opts || { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function relativeTime(value) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mo ago`;
  return `${Math.floor(months / 12)} yr ago`;
}

/** "1,240" */
export function formatNumber(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-IN");
}

/** 999999+ coins render as the infinity glyph, matching the React app. */
export function formatCoins(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return "0";
  if (num >= 999999) return "∞";
  return num.toLocaleString("en-IN");
}

export function initials(name) {
  return str(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

/**
 * Page-number window with ellipses: 1 … 4 [5] 6 … 20
 * Identical pattern to the React app's pagination.
 */
export function pageWindow(current, total, span = 1) {
  if (total <= 1) return [1];
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = new Set([1, total, current]);
  for (let i = 1; i <= span; i += 1) {
    if (current - i > 1) pages.add(current - i);
    if (current + i < total) pages.add(current + i);
  }
  const sorted = [...pages].sort((a, b) => a - b);

  const out = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push("gap");
    out.push(p);
    prev = p;
  }
  return out;
}
