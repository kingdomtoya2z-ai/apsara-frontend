"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Coins, CheckCircle2, Zap, Crown, MessageCircle } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { COIN_PACKAGES, CONTACT } from "@/lib/site";
import { authFetch } from "@/context/AuthContext";
import { formatCoins, formatNumber, cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Coin wallet.
 * GET /api/v1/payment/get-coins     -> { coins }
 * GET /api/v1/payment/get-used-coins -> { coinsUsed } | { usedCoins }
 *
 * Top-ups are handled over WhatsApp (the sales line in lib/site.js) because
 * the backend has no payment-gateway endpoint.
 */
export function CoinsManager({ onBalanceChange }) {
  const [coins, setCoins] = useState(0);
  const [used, setUsed] = useState(0);
  const [loading, setLoading] = useState(true);

  // Kept in a ref so a fresh arrow from the parent does not rebuild `load` and
  // re-issue two authenticated requests on every parent render.
  const onBalanceRef = useRef(onBalanceChange);
  onBalanceRef.current = onBalanceChange;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [balance, usage] = await Promise.all([
        authFetch(API_ENDPOINTS.GET_COINS).catch(() => null),
        authFetch(API_ENDPOINTS.GET_USED_COINS).catch(() => null),
      ]);
      const c = Number(balance?.coins ?? 0);
      const u = Number(usage?.coinsUsed ?? usage?.usedCoins ?? 0);
      setCoins(Number.isFinite(c) ? c : 0);
      setUsed(Number.isFinite(u) ? u : 0);
      onBalanceRef.current?.(Number.isFinite(c) ? c : 0);
    } catch {
      /* wallet is optional context - never block the page */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const waLink = (pkg) =>
    `https://wa.me/${CONTACT.salesWhatsapp}?text=${encodeURIComponent(
      `Hi, I want to buy the ${pkg.name} coin package (₹${pkg.price} for ${pkg.coins} coins) on apsara of india.`,
    )}`;

  const tiers = [
    {
      title: "Free Ad",
      coins: "0 coins",
      body: "Post standard ads without spending coins.",
      icon: CheckCircle2,
      tone: "border-ink-200 bg-ink-50 text-ink-600",
    },
    {
      title: "Golden Ad",
      coins: "100 coins",
      body: "Gets boosted visibility in search results.",
      icon: Zap,
      tone: "border-warning/20 bg-warning-soft text-warning",
    },
    {
      title: "Premium Ad",
      coins: "200 coins",
      body: "Keeps your ad at the top of the list.",
      icon: Crown,
      tone: "border-rose-200 bg-rose-50 text-rose-600",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Balance */}
      <ul className="grid gap-3 sm:grid-cols-2">
        <li className="relative overflow-hidden rounded-[18px] bg-ink-900 p-5 text-white shadow-[var(--shadow-card)] sm:p-6">
          <div
            className="pointer-events-none absolute -right-14 -top-16 size-44 rounded-full bg-brand-500/25 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-16 -left-10 size-40 rounded-full bg-rose-500/20 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/50">
              Current balance
            </span>
            <span
              className="grid size-10 place-items-center rounded-[12px] border border-brand-400/30 bg-brand-500/15 text-brand-300"
              aria-hidden="true"
            >
              <Coins className="size-5" />
            </span>
          </div>
          {loading ? (
            <div className="relative mt-3 h-11 w-28 animate-pulse rounded-[10px] bg-white/10" />
          ) : (
            <p className="relative mt-3 font-display text-[38px] font-bold leading-none text-brand-100">
              {formatCoins(coins)}
            </p>
          )}
          <p className="relative mt-2 text-[12px] text-white/50">
            Spend coins to boost your ads
          </p>
        </li>

        <li className="surface rounded-[18px] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-500">
              Coins used
            </span>
            <span
              className="grid size-10 place-items-center rounded-[12px] border border-hairline bg-ink-50 text-ink-600"
              aria-hidden="true"
            >
              <Zap className="size-5" />
            </span>
          </div>
          {loading ? (
            <div className="skeleton mt-3 h-11 w-28 rounded-[10px]" />
          ) : (
            <p className="mt-3 font-display text-[38px] font-bold leading-none text-ink-900">
              {formatNumber(used)}
            </p>
          )}
          <p className="mt-2 text-[12px] text-ink-500">
            Total spent on Golden and Premium ads
          </p>
        </li>
      </ul>

      {/* How coins work */}
      <div className="surface rounded-[18px] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
          Coin tiers
        </p>
        <h2 className="mt-1 font-display text-[22px] font-bold text-ink-900">
          How coins work
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {tiers.map((tier) => (
            <li
              key={tier.title}
              className="rounded-[14px] border border-hairline bg-[#fcfaf6] p-4"
            >
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-[12px] border",
                  tier.tone,
                )}
                aria-hidden="true"
              >
                <tier.icon className="size-4.5" />
              </span>
              <h3 className="mt-3 font-display text-[17px] font-bold text-ink-900">
                {tier.title}
              </h3>
              <p className="mt-0.5 text-[12.5px] font-bold uppercase tracking-wide text-brand-700">
                {tier.coins}
              </p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-500">
                {tier.body}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Packages */}
      <div className="surface rounded-[18px] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
          Top up
        </p>
        <h2 className="mt-1 font-display text-[22px] font-bold text-ink-900">
          Coin packages
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
          Tap a package to order it on WhatsApp. We credit your account once
          payment is confirmed.
        </p>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {COIN_PACKAGES.map((pkg) => (
            <li
              key={pkg.name}
              className={cn(
                "relative flex flex-col rounded-[16px] border p-4",
                pkg.popular
                  ? "border-ink-900 bg-ink-900 text-white shadow-[var(--shadow-card-hover)]"
                  : "border-hairline bg-white",
              )}
            >
              {pkg.popular ? (
                <span className="absolute -top-2 left-4 rounded-full bg-brand-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-900">
                  Popular
                </span>
              ) : null}

              <h3
                className={cn(
                  "font-display text-[17px] font-bold",
                  pkg.popular ? "text-white" : "text-ink-900",
                )}
              >
                {pkg.name}
              </h3>
              <p
                className={cn(
                  "mt-2 font-display text-[30px] font-bold leading-none",
                  pkg.popular ? "text-brand-100" : "text-ink-900",
                )}
              >
                ₹{pkg.price}
              </p>
              <p
                className={cn(
                  "mt-2 text-[13px] font-semibold",
                  pkg.popular ? "text-brand-300" : "text-brand-700",
                )}
              >
                {formatNumber(pkg.coins)} coins
              </p>
              <p
                className={cn(
                  "mt-0.5 text-[12px]",
                  pkg.popular ? "text-white/60" : "text-ink-500",
                )}
              >
                Bonus {pkg.bonus}
              </p>

              <a
                href={waLink(pkg)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses(
                  pkg.popular ? "primary" : "whatsapp",
                  "sm",
                  "mt-4 w-full",
                )}
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                Buy on WhatsApp
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative overflow-hidden rounded-[18px] border border-hairline bg-surface p-5 shadow-[var(--shadow-card)] sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
        <div
          className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-brand-500/15 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
            Support
          </p>
          <h2 className="mt-1 font-display text-[20px] font-bold text-ink-900">
            Need help?
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-500">
            We reply on WhatsApp within a few hours.
          </p>
        </div>
        <a
          href={`https://wa.me/${CONTACT.salesWhatsapp}?text=${encodeURIComponent("Hi, I have a question about coin packages.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("whatsapp", "md", "relative mt-4 w-full sm:mt-0 sm:w-auto")}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <MessageCircle className="size-4" aria-hidden="true" />
          )}
          Chat on WhatsApp
        </a>
      </div>
    </div>
  );
}
