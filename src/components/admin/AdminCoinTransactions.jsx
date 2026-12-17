"use client";

import { useEffect, useState } from "react";
import {
  Coins,
  RefreshCw,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  History,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  useCoinTransactions,
  useDebouncedValue,
} from "@/components/admin/hooks";
import { EmptyState } from "@/components/ui/States";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Form";
import {
  PAGE_SIZE,
  TablePagination,
} from "@/components/admin/TablePagination";
import { buttonClasses } from "@/components/ui/Button";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";

const TX_META = {
  credited: { label: "Added", tone: "success", direction: "in" },
  purchased: { label: "Purchased", tone: "brand", direction: "in" },
  refunded: { label: "Refunded", tone: "verified", direction: "in" },
  deducted: { label: "Spent", tone: "danger", direction: "out" },
};

// This page is intentionally scoped to admin top-ups ("credited") so the list
// answers "which coins did an admin give, and to whom?" without noise.

const metaFor = (type) =>
  TX_META[type] || { label: String(type || "Unknown"), tone: "neutral", direction: "in" };

const txUser = (tx) =>
  tx?.userId && typeof tx.userId === "object" ? tx.userId : null;

const txUserName = (tx) => {
  const user = txUser(tx);
  if (!user) return "Deleted user";
  return (
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Unnamed user"
  );
};

function Amount({ tx }) {
  const meta = metaFor(tx.transactionType);
  const positive = meta.direction === "in";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-bold tabular-nums",
        positive ? "text-green-700" : "text-red-600",
      )}
    >
      {positive ? (
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
      ) : (
        <ArrowDownLeft className="size-3.5" aria-hidden="true" />
      )}
      {positive ? "+" : "−"}
      {formatNumber(tx.coinsAmount)}
    </span>
  );
}

function TypeBadge({ type }) {
  const meta = metaFor(type);
  return (
    <Badge tone={meta.tone} size="sm">
      {meta.label}
    </Badge>
  );
}

/**
 * Admin-added-coin ledger.
 *
 * GET /api/v1/payment/admin/coin-transactions?type=credited
 *
 * Shows only manual admin top-ups: who received the coins, how many, when,
 * and which admin added them.
 */
export function AdminCoinTransactions() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);

  const { transactions, total, summary, loading, error, reload } =
    useCoinTransactions({
      type: "credited",
      search: debouncedSearch,
      page,
      pageSize: PAGE_SIZE,
    });

  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  // If rows disappear (a deleted user, say), stay on a page that exists.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const rangeFrom = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const rangeTo = Math.min(page * PAGE_SIZE, total);

  const byType = summary?.byType || {};
  const added = byType.credited?.coins || 0;
  const addedCount = byType.credited?.count || 0;

  return (
    <AdminShell
      title="Coins added by admin"
      description="Which users received coins added by an admin, and when"
      actions={
        <button
          type="button"
          onClick={reload}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh coin transactions"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <SummaryTile
          icon={ArrowUpRight}
          label="Total coins added"
          value={added}
          tone="text-green-700 bg-success-soft"
        />
        <SummaryTile
          icon={Coins}
          label="Top-ups made"
          value={addedCount}
          tone="text-brand-700 bg-brand-50"
        />
      </div>

      <div className="surface mt-4 p-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name, email or phone…"
            type="search"
            className="pl-10"
            aria-label="Search coin transactions"
          />
        </div>
      </div>

      <div className="surface mt-4 overflow-hidden">
        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={8} cols={6} />
          </div>
        ) : error ? (
          <div className="p-6 text-center">
            <p className="text-[13.5px] text-ink-600">{error}</p>
            <button
              type="button"
              onClick={reload}
              className={buttonClasses("secondary", "sm", "mt-3")}
            >
              Try again
            </button>
          </div>
        ) : transactions.length ? (
          <>
            {/* Mobile: stacked cards, because a seven-column ledger is
                unreadable on a phone. */}
            <ul className="divide-y divide-hairline sm:hidden">
              {transactions.map((tx) => (
                <li key={tx._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink-900">
                        {txUserName(tx)}
                      </p>
                      <p className="mt-0.5 break-anywhere text-[12.5px] text-ink-500">
                        {txUser(tx)?.email || "No email"}
                      </p>
                    </div>
                    <Amount tx={tx} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <TypeBadge type={tx.transactionType} />
                    <span className="text-[11.5px] text-ink-400">
                      {formatDateTime(tx.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] text-ink-600">
                    {tx.reason || "—"}
                  </p>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]">
                    <div>
                      <dt className="text-ink-400">Balance after</dt>
                      <dd className="font-semibold text-ink-800">
                        {tx.balanceAfter == null
                          ? "—"
                          : formatNumber(tx.balanceAfter)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-400">Added by</dt>
                      <dd className="font-medium text-ink-700">
                        {tx.performedByName || "—"}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>

            <TablePagination
              page={page}
              totalPages={totalPages}
              total={total}
              rangeFrom={rangeFrom}
              rangeTo={rangeTo}
              pageSize={PAGE_SIZE}
              onChange={setPage}
              label="transactions"
              className="sm:border-t-0"
            />

            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-hairline bg-ink-50">
                    <Th>Date</Th>
                    <Th>User</Th>
                    <Th>Type</Th>
                    <Th>Coins</Th>
                    <Th>Balance after</Th>
                    <Th>Reason</Th>
                    <Th>Added by</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {transactions.map((tx) => (
                    <tr
                      key={tx._id}
                      className="transition-colors hover:bg-ink-50"
                    >
                      <Td>
                        <span className="whitespace-nowrap text-[12.5px] text-ink-500">
                          {formatDateTime(tx.createdAt)}
                        </span>
                      </Td>
                      <Td>
                        <p className="text-[13px] font-semibold text-ink-900">
                          {txUserName(tx)}
                        </p>
                        <p className="break-anywhere text-[11.5px] text-ink-500">
                          {txUser(tx)?.email || "—"}
                        </p>
                      </Td>
                      <Td>
                        <TypeBadge type={tx.transactionType} />
                      </Td>
                      <Td>
                        <Amount tx={tx} />
                      </Td>
                      <Td>
                        <span className="text-[13px] text-ink-700">
                          {tx.balanceAfter == null
                            ? "—"
                            : formatNumber(tx.balanceAfter)}
                        </span>
                      </Td>
                      <Td>
                        <span className="block max-w-[260px] text-[12.5px] text-ink-600">
                          {tx.reason || "—"}
                        </span>
                      </Td>
                      <Td>
                        <span className="text-[12.5px] text-ink-600">
                          {tx.performedByName || "—"}
                        </span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={History}
              title={
                debouncedSearch
                  ? "No matching transactions"
                  : "No coins added by admin yet"
              }
              description={
                debouncedSearch
                  ? "Try a different name, email or phone number."
                  : "When an admin adds coins to a user, it will appear here with the user and the amount."
              }
              compact
            />
          </div>
        )}
      </div>
    </AdminShell>
  );
}

/* ------------------------------------------------------------------ */

/** Compact history used on the user detail page. */
export function RecentCoinTransactions({ userId, limit = 10 }) {
  const { transactions, loading, error, reload } = useCoinTransactions({
    userId,
    page: 1,
    pageSize: limit,
  });

  return (
    <section className="surface mt-5 p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink-900">
          <Coins className="size-4 text-brand-500" aria-hidden="true" />
          Coin history
        </h3>
        <button
          type="button"
          onClick={reload}
          className={buttonClasses("ghost", "iconSm")}
          aria-label="Refresh coin history"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      </div>

      {loading ? (
        <div className="mt-3">
          <TableSkeleton rows={3} cols={4} />
        </div>
      ) : error ? (
        <p className="mt-3 text-[12.5px] text-ink-500">{error}</p>
      ) : transactions.length ? (
        <ul className="mt-3 divide-y divide-hairline">
          {transactions.map((tx) => (
            <li
              key={tx._id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5"
            >
              <TypeBadge type={tx.transactionType} />
              <Amount tx={tx} />
              <span className="text-[12.5px] text-ink-600">
                {tx.reason || "—"}
              </span>
              <span className="ml-auto whitespace-nowrap text-[11.5px] text-ink-400">
                {formatDateTime(tx.createdAt)}
              </span>
              {tx.performedByName ? (
                <span className="w-full text-[11.5px] text-ink-400 sm:w-auto">
                  by {tx.performedByName}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[12.5px] text-ink-400">
          No coin transactions for this user yet.
        </p>
      )}
    </section>
  );
}

function SummaryTile({ icon: Icon, label, value, tone }) {
  return (
    <div className="surface p-4">
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full",
            tone,
          )}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">
            {label}
          </p>
          <p className="text-[18px] font-extrabold text-ink-900">
            {formatNumber(value)}
          </p>
        </div>
      </div>
    </div>
  );
}

function Th({ children, className }) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 text-[11px] font-bold uppercase tracking-wide text-ink-500",
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }) {
  return <td className={cn("px-4 py-3", className)}>{children}</td>;
}
