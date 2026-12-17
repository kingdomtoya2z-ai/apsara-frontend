"use client";

import Link from "next/link";
import {
  Users,
  ClipboardCheck,
  Megaphone,
  MapPin,
  Image as ImageIcon,
  Star,
  Search,
  ArrowRight,
  Activity,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  useAdminUsers,
  useAdminAds,
  useAdminAdCounts,
  useStates,
  useAdminBanners,
} from "@/components/admin/hooks";
import { formatNumber, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { isExpiredAd } from "@/lib/adRules";

const LINKS = [
  { href: "/dashboard/requests", label: "Ad requests", icon: ClipboardCheck },
  { href: "/dashboard/ads", label: "Manage ads", icon: Megaphone },
  { href: "/dashboard/users", label: "Users", icon: Users },
  { href: "/dashboard/top-cities", label: "Top cities", icon: Star },
  { href: "/dashboard/locations", label: "States & cities", icon: MapPin },
  { href: "/dashboard/seo", label: "SEO", icon: Search },
  { href: "/dashboard/banners", label: "Banners", icon: ImageIcon },
];

/** Admin landing: counts, queue health and quick jumps. */
export function AdminOverview() {
  const { users, loading: usersLoading } = useAdminUsers();
  const { counts: adCounts, loading: adsLoading } = useAdminAdCounts();
  const { ads: recent, loading: recentLoading } = useAdminAds({
    page: 1,
    pageSize: 8,
  });
  const { states, flatCities } = useStates();
  const { banners } = useAdminBanners();

  const counts = {
    users: users.length,
    total: adCounts.all,
    pending: adCounts.pending,
    approved: adCounts.approved,
    rejected: adCounts.rejected,
    expired: adCounts.expired,
    states: states.length,
    cities: flatCities.length,
    banners: banners.length,
  };

  return (
    <AdminShell
      title="Overview"
      description="Platform health at a glance."
    >
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Users" value={counts.users} loading={usersLoading} />
        <Metric
          label="Total ads"
          value={counts.total}
          loading={adsLoading}
          href="/dashboard/ads"
        />
        <Metric
          label="Pending review"
          value={counts.pending}
          tone="warning"
          loading={adsLoading}
          href="/dashboard/requests"
        />
        <Metric
          label="Live ads"
          value={counts.approved}
          tone="success"
          loading={adsLoading}
        />
      </ul>

      <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Metric label="Rejected" value={counts.rejected} tone="danger" loading={adsLoading} />
        <Metric label="Expired" value={counts.expired} loading={adsLoading} />
        <Metric label="States" value={counts.states} />
        <Metric label="Cities" value={counts.cities} />
        <Metric
          label="Banners"
          value={counts.banners}
          href="/dashboard/banners"
        />
      </ul>

      {/* Quick jumps */}
      <section className="mt-6" aria-labelledby="quick-h">
        <h2
          id="quick-h"
          className="text-[15px] font-bold text-ink-900"
        >
          Manage
        </h2>
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="group surface flex items-center gap-3 p-4 transition-shadow hover:shadow-[var(--shadow-card-hover)]"
              >
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-50 text-brand-700"
                  aria-hidden="true"
                >
                  <link.icon className="size-4.5" />
                </span>
                <span className="text-[13.5px] font-semibold text-ink-900">
                  {link.label}
                </span>
                <ArrowRight
                  className="ml-auto size-4 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Recent ads */}
      <section className="surface mt-6 overflow-hidden" aria-labelledby="recent-h">
        <div className="flex items-center justify-between gap-3 border-b border-hairline bg-ink-50 px-5 py-3.5">
          <h2
            id="recent-h"
            className="flex items-center gap-2 text-[15px] font-bold text-ink-900"
          >
            <Activity className="size-4 text-ink-400" aria-hidden="true" />
            Recently submitted
          </h2>
          <Link
            href="/dashboard/ads"
            className="text-[12.5px] font-semibold text-brand-700 hover:underline"
          >
            View all →
          </Link>
        </div>

        {recentLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : recent.length ? (
          <ul className="divide-y divide-hairline">
            {recent.map((ad) => (
              <li
                key={ad._id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3"
              >
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-900">
                  {ad.title}
                </span>
                <span className="text-[12px] text-ink-500">
                  {[ad.city, ad.state].filter(Boolean).join(", ")}
                </span>
                <span className="text-[12px] text-ink-400">
                  {formatDate(ad.createdAt)}
                </span>
                <StatusBadge
                  status={isExpiredAd(ad) ? "expired" : ad.status}
                  size="sm"
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-8 text-center text-[14px] text-ink-500">
            No ads submitted yet.
          </p>
        )}
      </section>
    </AdminShell>
  );
}

function Metric({ label, value, tone = "neutral", loading, href }) {
  const tones = {
    neutral: "text-ink-900",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
  };

  const body = (
    <>
      <span className="text-[12px] font-semibold text-ink-500">{label}</span>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-14" />
      ) : (
        <span
          className={`mt-1.5 block text-[26px] font-extrabold leading-none ${tones[tone]}`}
        >
          {formatNumber(value)}
        </span>
      )}
    </>
  );

  return (
    <li>
      {href ? (
        <Link
          href={href}
          className="surface block p-4 transition-shadow hover:shadow-[var(--shadow-card-hover)]"
        >
          {body}
        </Link>
      ) : (
        <div className="surface p-4">{body}</div>
      )}
    </li>
  );
}
