"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch } from "@/context/AuthContext";

/**
 * Small data hooks for the admin panel.
 * Every one of these hits an endpoint the React admin already used, with the
 * same method, payload and bearer token.
 */

/** GET /api/v1/user/latest-users -> { success, users } */
export function useAdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await authFetch(API_ENDPOINTS.LATEST_USERS);
      setUsers(data?.users || []);
    } catch (err) {
      setError(err.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { users, loading, error, reload: load };
}

/**
 * GET /api/v1/product/admin/all-ads?status=pending -> { success, ads }
 * Polls every 8s while the moderation queue is open, but only replaces state
 * when the data actually changed (same comparison the React app used).
 */
export function usePendingAds({ poll = true } = {}) {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await authFetch(
        `${API_ENDPOINTS.ADMIN_ALL_ADS}?status=pending`,
      );
      const list = (data?.ads || []).filter((a) => a.status === "pending");
      setAds((prev) => (sameAds(prev, list) ? prev : list));
      setError("");
    } catch (err) {
      if (!silent) setError(err.message || "Failed to fetch ad requests");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!poll) return undefined;
    const id = setInterval(() => load({ silent: true }), 8000);
    return () => clearInterval(id);
  }, [poll, load]);

  return { ads, loading, error, reload: load };
}

function sameAds(a, b) {
  if (a.length !== b.length) return false;
  return a.every((x, i) => {
    const y = b[i];
    return (
      x._id === y._id &&
      x.title === y.title &&
      x.status === y.status &&
      x.adType === y.adType &&
      JSON.stringify(x.productImg) === JSON.stringify(y.productImg)
    );
  });
}

/** The status tabs on the Manage ads page, in display order. */
export const AD_STATUSES = ["all", "approved", "pending", "rejected", "expired"];

/**
 * GET /api/v1/product/admin/all-ads?page=&limit=&status=&search=
 *
 * Server-side page of ads. The endpoint returns the whole collection (with the
 * owner populated) when it is called without `page`/`limit`, which is what made
 * the admin dashboard slow: every visit downloaded and parsed every ad. Asking
 * for one page at a time keeps the response small no matter how big the
 * catalogue grows.
 *
 * `status` and `search` are executed by the backend too, so a filtered view
 * does not need the full list in the browser.
 */
export function useAdminAds({
  status = "all",
  search = "",
  page = 1,
  pageSize = 25,
} = {}) {
  const [ads, setAds] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(pageSize));
    if (status && status !== "all") params.set("status", status);
    if (search) params.set("search", search);

    setLoading(true);
    (async () => {
      try {
        const data = await authFetch(
          `${API_ENDPOINTS.ADMIN_ALL_ADS}?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!active) return;

        const list = Array.isArray(data?.ads) ? data.ads : [];
        // A backend that ignores page/limit still returns an array (and no
        // `total`). Slice here so the table cannot grow without bound while
        // the deployed API catches up.
        const serverTotal = data?.total;
        const hasServerTotal =
          serverTotal !== undefined &&
          serverTotal !== null &&
          Number.isFinite(Number(serverTotal));
        const start = (page - 1) * pageSize;
        setAds(hasServerTotal ? list : list.slice(start, start + pageSize));
        setTotal(hasServerTotal ? Number(serverTotal) : list.length);
        setError("");
      } catch (err) {
        if (!active || err.name === "AbortError") return;
        setError(err.message || "Failed to fetch ads");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [status, search, page, pageSize, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { ads, total, loading, error, reload };
}

/**
 * Counts for the Manage ads tabs.
 *
 * There is no count endpoint, so this asks for the smallest possible page of
 * each status (`limit=1`) and reads the `total` the paginated endpoint already
 * returns. Five tiny parallel requests replace one download of the entire
 * catalogue.
 */
export function useAdminAdCounts() {
  const [counts, setCounts] = useState(() =>
    Object.fromEntries(AD_STATUSES.map((s) => [s, 0])),
  );
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.allSettled(
      AD_STATUSES.map(async (status) => {
        const params = new URLSearchParams({ page: "1", limit: "1" });
        if (status !== "all") params.set("status", status);
        const data = await authFetch(
          `${API_ENDPOINTS.ADMIN_ALL_ADS}?${params.toString()}`,
        );
        const list = Array.isArray(data?.ads) ? data.ads : [];
        const serverTotal = data?.total;
        return serverTotal !== undefined &&
          serverTotal !== null &&
          Number.isFinite(Number(serverTotal))
          ? Number(serverTotal)
          : list.filter((a) => status === "all" || a.status === status).length;
      }),
    )
      .then((results) => {
        if (!active) return;
        // A single failed status keeps its previous value instead of wiping
        // every count on the page.
        setCounts((prev) => {
          const next = { ...prev };
          results.forEach((result, i) => {
            if (result.status === "fulfilled") {
              next[AD_STATUSES[i]] = result.value;
            }
          });
          return next;
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { counts, loading, reload };
}

/** Debounce a rapidly-changing value (the admin search box). */
export function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

/** GET /api/v1/product/admin/user-ads/{userId} -> { success, ads } */
export function useUserAds(userId) {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await authFetch(API_ENDPOINTS.ADMIN_USER_ADS(userId));
      setAds(data?.ads || []);
      setError("");
    } catch (err) {
      setError(err.message || "Failed to fetch user ads");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return { ads, loading, error, reload: load };
}

/** GET /api/v1/user/get-user/{userId} */
export function useUserDetail(userId) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await authFetch(API_ENDPOINTS.GET_USER(userId));
      setUser(data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return { user, loading, reload: load };
}

/** GET /api/v1/payment/admin/user-coin-usage/{userId} -> { success, coinsUsed } */
export function useCoinUsage(userId) {
  const [coinsUsed, setCoinsUsed] = useState(0);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await authFetch(API_ENDPOINTS.ADMIN_USER_COIN_USAGE(userId));
      setCoinsUsed(Number(data?.coinsUsed ?? 0));
    } catch {
      setCoinsUsed(0);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return { coinsUsed, reload: load };
}

/**
 * GET /api/v1/payment/admin/coin-transactions
 *
 * Server-paginated coin ledger. Every filter is applied by the backend so the
 * browser never downloads the whole history as it grows.
 */
export function useCoinTransactions({
  userId = "",
  type = "all",
  search = "",
  page = 1,
  pageSize = 25,
} = {}) {
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({ byType: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(pageSize));
    if (type && type !== "all") params.set("type", type);
    if (search) params.set("search", search);
    if (userId) params.set("userId", userId);

    setLoading(true);
    (async () => {
      try {
        const data = await authFetch(
          `${API_ENDPOINTS.ADMIN_COIN_TRANSACTIONS}?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!active) return;
        const list = Array.isArray(data?.transactions)
          ? data.transactions
          : [];
        setTransactions(list);
        setTotal(Number(data?.total ?? list.length) || 0);
        setSummary(data?.summary || { byType: {} });
        setError("");
      } catch (err) {
        if (!active || err.name === "AbortError") return;
        setError(err.message || "Failed to load coin transactions");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [userId, type, search, page, pageSize, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  return { transactions, total, summary, loading, error, reload };
}

/** GET /api/v1/location/states */
export function useStates() {
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.GET_STATES);
      const data = await res.json();
      setStates(data?.states || []);
    } catch {
      setStates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const flatCities = useMemo(
    () =>
      states
        .flatMap((s) =>
          (s.cities || []).map((c) => ({ name: c.name, stateName: s.name })),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [states],
  );

  return { states, flatCities, loading, reload: load };
}

/** GET /api/v1/banner/admin/all */
export function useAdminBanners() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authFetch(API_ENDPOINTS.ADMIN_BANNERS_ALL);
      setBanners(data?.banners || []);
    } catch {
      setBanners([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { banners, loading, reload: load };
}
