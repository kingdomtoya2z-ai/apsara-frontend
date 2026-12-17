"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  Users,
  Search,
  RefreshCw,
  ArrowLeft,
  Trash2,
  Coins,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  useAdminUsers,
  useUserAds,
  useUserDetail,
  useCoinUsage,
} from "@/components/admin/hooks";
import { ApprovalActions } from "@/components/admin/ApprovalActions";
import { AdDetailModal } from "@/components/admin/AdDetailModal";
import { RecentCoinTransactions } from "@/components/admin/AdminCoinTransactions";
import { EmptyState } from "@/components/ui/States";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { AdTypeBadge, Badge } from "@/components/ui/Badge";
import { isExpiredAd } from "@/lib/adRules";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Input, Field } from "@/components/ui/Form";
import {
  PAGE_SIZE,
  useTablePagination,
  TablePagination,
} from "@/components/admin/TablePagination";
import { buttonClasses } from "@/components/ui/Button";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";
import { cn, formatDate, formatNumber, initials } from "@/lib/utils";
import { imageUrls } from "@/lib/slug";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "coins-desc", label: "Coins: highest first" },
  { value: "coins-asc", label: "Coins: lowest first" },
];

// Coins come back as numbers, but a legacy/missing value should sort as 0
// instead of producing NaN and scrambling the whole order.
const coinBalance = (user) => {
  const coins = Number(user?.coins);
  return Number.isFinite(coins) ? coins : 0;
};

/**
 * User management.
 * GET    /api/v1/user/latest-users
 * GET    /api/v1/user/get-user/{id}
 * DELETE /api/v1/user/delete-user/{id}
 * PUT    /api/v1/user/refund-coins/{id}  { coins }
 */
export function AdminUsers() {
  const { users, loading, reload } = useAdminUsers();
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedId, setSelectedId] = useState(null);
  // The row whose "Add coins" dialog is open, if any.
  const [coinsTarget, setCoinsTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? users.filter((u) => {
          const name = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
          return (
            name.includes(q) || String(u.email || "").toLowerCase().includes(q)
          );
        })
      : [...users];

    if (sortBy === "coins-desc" || sortBy === "coins-asc") {
      const dir = sortBy === "coins-desc" ? -1 : 1;
      return list.sort((a, b) => {
        const byCoins = (coinBalance(a) - coinBalance(b)) * dir;
        // Equal balances keep the newest accounts first, so the order is
        // predictable instead of depending on the original array.
        return (
          byCoins ||
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
      });
    }

    return list;
  }, [users, query, sortBy]);

  // A new search or sort resets to page 1, otherwise page 3 of the old order
  // would silently become page 3 of the new one.
  const paged = useTablePagination(filtered, PAGE_SIZE, `${query}|${sortBy}`);
  const visible = paged.visible;

  if (selectedId) {
    return (
      <UserDetail
        userId={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={reload}
      />
    );
  }

  return (
    <AdminShell
      title="Users"
      description={`${formatNumber(users.length)} registered accounts`}
      actions={
        <button
          type="button"
          onClick={reload}
          className={buttonClasses("secondary", "iconSm", "shrink-0")}
          aria-label="Refresh users"
          title="Refresh"
        >
          <RefreshCw className="size-4" />
        </button>
      }
    >
      <div className="surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email…"
              type="search"
              className="pl-10"
              aria-label="Search users"
            />
          </div>

          <div className="flex items-center gap-2 sm:w-64 sm:shrink-0">
            <label
              htmlFor="users-sort"
              className="shrink-0 text-[12.5px] font-semibold text-ink-600"
            >
              Sort by
            </label>
            <select
              id="users-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="select-control"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="surface mt-4 overflow-hidden">
        {loading ? (
          <div className="p-4">
            <TableSkeleton rows={8} cols={7} />
          </div>
        ) : visible.length ? (
          <>
            {/* Mobile: cards. A 760px table forces sideways scrolling on a
                phone, so the same rows render as a stacked card list instead. */}
            <ul className="divide-y divide-hairline sm:hidden">
              {visible.map((u) => (
                <li key={u._id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar user={u} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold text-ink-900">
                          {`${u.firstName || ""} ${u.lastName || ""}`.trim() ||
                            "Unnamed"}
                        </span>
                        {u.role === "admin" ? (
                          <Badge tone="brand" size="sm">
                            Admin
                          </Badge>
                        ) : null}
                      </div>
                      <a
                        href={`mailto:${u.email || ""}`}
                        className="mt-0.5 block break-anywhere text-[12.5px] text-ink-600"
                      >
                        {u.email || "—"}
                      </a>
                      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
                        <div>
                          <dt className="text-ink-400">Phone</dt>
                          <dd className="font-medium text-ink-700">
                            {u.phoneNo || "N/A"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-400">City</dt>
                          <dd className="font-medium text-ink-700">
                            {u.city || "N/A"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-400">Joined</dt>
                          <dd className="font-medium text-ink-700">
                            {formatDate(u.createdAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-ink-400">Coins</dt>
                          <dd className="flex items-center gap-1 font-semibold text-ink-900">
                            <Coins
                              className="size-3.5 text-brand-500"
                              aria-hidden="true"
                            />
                            {formatNumber(u.coins ?? 0)}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId(u._id)}
                          className={buttonClasses("secondary", "sm", "flex-1")}
                        >
                          View details
                        </button>
                        <button
                          type="button"
                          onClick={() => setCoinsTarget(u)}
                          className={buttonClasses("primary", "sm", "flex-1")}
                        >
                          <Plus className="size-4" aria-hidden="true" />
                          Add coins
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <TablePagination
              page={paged.page}
              totalPages={paged.totalPages}
              total={paged.total}
              rangeFrom={paged.rangeFrom}
              rangeTo={paged.rangeTo}
              pageSize={paged.pageSize}
              onChange={paged.setPage}
              label="users"
              className="sm:border-t-0"
            />

            {/* Tablet and up: the real table. */}
            <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-ink-50">
                  <Th>User</Th>
                  <Th>Email</Th>
                  <Th>Phone</Th>
                  <Th>Coins</Th>
                  <Th>City</Th>
                  <Th>Joined</Th>
                  <Th className="text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {visible.map((u) => (
                  <tr
                    key={u._id}
                    className="transition-colors hover:bg-ink-50"
                  >
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <Avatar user={u} />
                        <span className="text-[13.5px] font-semibold text-ink-900">
                          {`${u.firstName || ""} ${u.lastName || ""}`.trim() ||
                            "Unnamed"}
                        </span>
                        {u.role === "admin" ? (
                          <Badge tone="brand" size="sm">
                            Admin
                          </Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td>
                      <span className="break-anywhere text-[13px] text-ink-600">
                        {u.email || "—"}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[13px] text-ink-600">
                        {u.phoneNo || "N/A"}
                      </span>
                    </Td>
                    <Td>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
                        <Coins
                          className="size-3.5 text-brand-500"
                          aria-hidden="true"
                        />
                        {formatNumber(u.coins ?? 0)}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[13px] text-ink-600">
                        {u.city || "N/A"}
                      </span>
                    </Td>
                    <Td>
                      <span className="text-[13px] text-ink-500">
                        {formatDate(u.createdAt)}
                      </span>
                    </Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCoinsTarget(u)}
                          className={buttonClasses("primary", "sm")}
                          aria-label={`Add coins to ${u.firstName || "user"}`}
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          Add coins
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedId(u._id)}
                          className={buttonClasses("secondary", "sm")}
                        >
                          View details
                        </button>
                      </div>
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
              icon={Users}
              title={query ? "No users match" : "No users yet"}
              description={
                query ? "Try a different search term." : "Registered users will appear here."
              }
              compact
            />
          </div>
        )}
      </div>

      <AddCoinsModal
        user={coinsTarget}
        open={Boolean(coinsTarget)}
        onClose={() => setCoinsTarget(null)}
        onAdded={reload}
      />
    </AdminShell>
  );
}

/* ------------------------------------------------------------------ */

function UserDetail({ userId, onBack, onChanged }) {
  const { user, reload } = useUserDetail(userId);
  const { ads, reload: reloadAds } = useUserAds(userId);
  const { coinsUsed } = useCoinUsage(userId);

  const [detail, setDetail] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [coinsOpen, setCoinsOpen] = useState(false);
  const [coinRefreshKey, setCoinRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(null);

  const refreshAll = () => {
    reload();
    reloadAds();
    onChanged?.();
  };

  const removeUser = async () => {
    setBusy(true);
    try {
      await authFetch(API_ENDPOINTS.DELETE_USER(userId), { method: "DELETE" });
      toast.success("User deleted");
      onBack();
    } catch (err) {
      toast.error(err.message || "Could not delete this user");
      setBusy(false);
    }
  };

  const grouped = {
    pending: ads.filter((a) => a.status === "pending" && !isExpiredAd(a)),
    approved: ads.filter((a) => a.status === "approved" && !isExpiredAd(a)),
    rejected: ads.filter((a) => a.status === "rejected" && !isExpiredAd(a)),
    expired: ads.filter(isExpiredAd),
  };

  return (
    <AdminShell
      title="User profile"
      description={user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "Loading…"}
    >
      <button
        type="button"
        onClick={onBack}
        className={buttonClasses("secondary", "sm", "mb-4")}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        ← Back to users
      </button>

      <div className="surface p-5">
        <div className="flex flex-col gap-5 sm:flex-row">
          <button
            type="button"
            onClick={() => user?.profilePic && setZoom(user.profilePic)}
            className="shrink-0"
            aria-label="View profile picture"
          >
            <Avatar user={user} size="lg" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[20px] font-extrabold text-ink-900">
                {user
                  ? `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
                    "Unnamed"
                  : "…"}
              </h2>
              {user?.role === "admin" ? (
                <Badge tone="brand" size="sm">
                  Admin
                </Badge>
              ) : null}
              {user ? (
                <Badge
                  tone={user.isVerified ? "success" : "danger"}
                  size="sm"
                >
                  {user.isVerified ? "✓ Verified" : "✕ Not verified"}
                </Badge>
              ) : null}
            </div>

            {user?.createdAt ? (
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-500">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Joined on {formatDate(user.createdAt)}
              </p>
            ) : null}

            <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <InfoTile
                icon={Mail}
                label="Email"
                value={user?.email || "—"}
              />
              <InfoTile
                icon={Phone}
                label="Phone"
                value={user?.phoneNo || "N/A"}
              />
              <InfoTile
                icon={MapPin}
                label="Location"
                value={[user?.city, user?.state].filter(Boolean).join(", ") || "N/A"}
              />
              <InfoTile
                icon={Coins}
                label="Coins used"
                value={formatNumber(coinsUsed)}
              />
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-hairline bg-ink-50 px-4 text-[13.5px] font-semibold text-ink-800">
                <Coins className="size-4 text-brand-500" aria-hidden="true" />
                Balance: {formatNumber(user?.coins ?? 0)}
              </span>
              <button
                type="button"
                onClick={() => setCoinsOpen(true)}
                className={buttonClasses("primary", "md")}
              >
                <Plus className="size-4" aria-hidden="true" />
                Add coins
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className={buttonClasses("ghost", "md", "text-danger hover:bg-danger-soft")}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Delete user
              </button>
            </div>
          </div>
        </div>
      </div>

      <RecentCoinTransactions
        key={coinRefreshKey}
        userId={userId}
        limit={10}
      />

      {/* Ads by status */}
      <div className="mt-5">
        <h3 className="text-[15px] font-bold text-ink-900">
          Advertisements ({ads.length})
        </h3>
        <div className="mt-3 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {[
            { key: "pending", label: "Pending", icon: Clock, list: grouped.pending },
            { key: "approved", label: "Approved", icon: CheckCircle2, list: grouped.approved },
            { key: "rejected", label: "Rejected", icon: XCircle, list: grouped.rejected },
            { key: "expired", label: "Expired", icon: RefreshCw, list: grouped.expired },
          ].map((col) => (
            <section key={col.key} className="surface p-4">
              <h4 className="flex items-center gap-2 text-[13.5px] font-bold text-ink-900">
                <col.icon className="size-4 text-ink-400" aria-hidden="true" />
                {col.label}
                <span className="ml-auto rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-bold text-ink-600">
                  {col.list.length}
                </span>
              </h4>

              {col.list.length ? (
                <ul className="mt-3 max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
                  {col.list.map((ad) => (
                    <li
                      key={ad._id}
                      className="rounded-[10px] border border-hairline p-2.5"
                    >
                      <div className="flex gap-2.5">
                        <MiniThumb ad={ad} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-ink-900">
                            {ad.title}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-ink-500">
                            {[ad.age && `${ad.age} yrs`, ad.city, ad.state]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <AdTypeBadge adType={ad.adType} />
                            {isExpiredAd(ad) ? (
                              <Badge tone="neutral" size="sm">
                                Expired
                              </Badge>
                            ) : ad.rejectReason ? (
                              <Badge tone="danger" size="sm">
                                Rejected
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetail(ad)}
                          className={buttonClasses("ghost", "sm")}
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Details
                        </button>
                        <ApprovalActions ad={ad} onDone={refreshAll} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[12.5px] text-ink-400">
                  No {col.label.toLowerCase()} ads
                </p>
              )}
            </section>
          ))}
        </div>
      </div>

      <AdDetailModal
        ad={detail}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        onUpdated={refreshAll}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={removeUser}
        title="Delete this user?"
        description="The account and all of its ads will be removed permanently."
        confirmLabel={busy ? "Deleting…" : "Delete user"}
      />

      <AddCoinsModal
        user={user}
        open={coinsOpen}
        onClose={() => setCoinsOpen(false)}
        onAdded={() => {
          reload();
          onChanged?.();
          setCoinRefreshKey((k) => k + 1);
        }}
      />

      {zoom ? (
        <button
          type="button"
          onClick={() => setZoom(null)}
          aria-label="Close image"
          className="fixed inset-0 z-[110] grid place-items-center bg-ink-900/90 p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-[10px]" />
        </button>
      ) : null}
    </AdminShell>
  );
}

/* ------------------------------------------------------------------ */

/**
 * Admin top-up dialog, shared by the user list and the per-user detail page so
 * the behaviour (validation, copy, quick amounts) cannot drift between them.
 */
function AddCoinsModal({ user, open, onClose, onAdded }) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [amountError, setAmountError] = useState("");
  const [busy, setBusy] = useState(false);

  // Always start clean. A value left over from a previous user looked like a
  // pre-filled amount and could be submitted against the wrong account.
  useEffect(() => {
    if (open) {
      setAmount("");
      setNote("");
      setAmountError("");
      setBusy(false);
    }
  }, [open, user?._id]);

  const coinAmount = Number.parseInt(amount, 10);
  const coinAmountValid =
    /^\d+$/.test(amount.trim()) && Number.isFinite(coinAmount) && coinAmount > 0;

  const submit = async () => {
    if (!coinAmountValid) {
      setAmountError("Enter a whole number of coins, greater than zero.");
      return;
    }
    setBusy(true);
    try {
      await authFetch(API_ENDPOINTS.REFUND_COINS(user._id), {
        method: "PUT",
        body: JSON.stringify({
          coins: coinAmount,
          reason: note.trim(),
        }),
      });
      toast.success(`${coinAmount} coins added`);
      onAdded?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message || "Could not add coins");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add coins"
      description={
        user
          ? `${`${user.firstName || ""} ${user.lastName || ""}`.trim() || "User"} · current balance: ${formatNumber(user.coins ?? 0)} coins`
          : ""
      }
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className={buttonClasses("secondary", "md", "flex-1 sm:flex-none")}
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-coins-form"
            disabled={busy || !coinAmountValid}
            className={buttonClasses("primary", "md", "flex-1 sm:flex-none")}
          >
            {busy ? "Adding…" : "Add coins"}
          </button>
        </>
      }
    >
      {/* A real <form> so Enter submits instead of the first keypress firing an
          empty confirm. */}
      <form
        id="add-coins-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field
          label="Number of coins"
          required
          error={amountError}
          htmlFor="coin-amount"
        >
          <Input
            id="coin-amount"
            data-autofocus
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            autoFocus
            value={amount}
            invalid={Boolean(amountError)}
            onChange={(e) => {
              setAmount(e.target.value);
              setAmountError("");
            }}
            placeholder="e.g. 500"
          />
        </Field>

        <Field
          label="Note (optional)"
          hint="Shown in the coin transaction history."
          htmlFor="coin-note"
          className="mt-3"
        >
          <Input
            id="coin-note"
            value={note}
            maxLength={200}
            disabled={busy}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. WhatsApp top-up, goodwill credit…"
          />
        </Field>

        {/* Common amounts, so the usual case is one tap. */}
        <div className="mt-3 flex flex-wrap gap-2">
          {[100, 250, 500, 1000].map((n) => (
            <button
              key={n}
              type="button"
              disabled={busy}
              onClick={() => {
                setAmount(String(n));
                setAmountError("");
              }}
              className="inline-flex h-8 items-center rounded-full border border-hairline bg-white px-3 text-[12.5px] font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              +{n}
            </button>
          ))}
        </div>

        {coinAmountValid ? (
          <p className="mt-3 text-[12.5px] text-ink-500">
            New balance:{" "}
            <strong className="font-semibold text-ink-900">
              {formatNumber((user?.coins ?? 0) + coinAmount)}
            </strong>{" "}
            coins
          </p>
        ) : null}
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

function Avatar({ user, size = "sm" }) {
  const dims = size === "lg" ? "size-20 text-xl" : "size-9 text-[13px]";
  if (user?.profilePic) {
    return (
      <span className={cn("relative block shrink-0 overflow-hidden rounded-full bg-ink-100", dims)}>
        <Image
          src={user.profilePic}
          alt=""
          fill
          sizes={size === "lg" ? "80px" : "36px"}
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700",
        dims,
      )}
      aria-hidden="true"
    >
      {initials(`${user?.firstName || ""} ${user?.lastName || ""}`) || "?"}
    </span>
  );
}

function MiniThumb({ ad }) {
  const cover = imageUrls(ad)[0];
  return (
    <div className="relative size-11 shrink-0 overflow-hidden rounded-[8px] border border-hairline bg-ink-100">
      {cover ? (
        <Image src={cover} alt="" fill sizes="44px" className="object-cover" loading="lazy" />
      ) : null}
    </div>
  );
}

function InfoTile({ icon: Icon, label, value }) {
  return (
    <li className="rounded-[10px] border border-hairline bg-ink-50 px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-ink-400">
        <Icon className="size-3" aria-hidden="true" />
        {label}
      </span>
      <span className="mt-1 block truncate text-[13px] font-semibold text-ink-900">
        {value}
      </span>
    </li>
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
