"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/apiConfig";
import { STORAGE_KEYS } from "@/lib/site";

/**
 * Auth context.
 *
 * Replaces the Redux + redux-persist + axios-interceptor stack from the React
 * app with one provider. Same localStorage keys, same
 * /api/v1/user/verify-token validation, same logout-on-401/403 behaviour — but
 * scoped to authenticated calls only, so a 403 from a public SEO/banner
 * endpoint can no longer silently sign the user out.
 */

const AuthContext = createContext(null);

function getToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.accessToken);
  } catch {
    return null;
  }
}

/** Decode a JWT payload without a library. */
function decodeJwt(token) {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  if (!token) return true;
  const payload = decodeJwt(token);
  if (!payload?.exp) return true;
  return Date.now() > payload.exp * 1000;
}

/**
 * The backend answers a missing or invalid token with 400
 * ("Authorization token is missing or invalid"), not 401/403. The React app's
 * axios interceptor only watched for 401/403, so an invalidated session left the
 * user looking "logged in" while every protected call failed. Treat 400 the
 * same as 401/403 here.
 */
function isSessionRejection(status) {
  return status === 400 || status === 401 || status === 403;
}

/** Cache the user locally so a hard reload does not lose the session. */
function persistUser(user) {
  try {
    if (user) window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    else window.localStorage.removeItem(STORAGE_KEYS.user);
  } catch {}
}

/** Authenticated fetch. Adds the bearer token and unwraps backend errors. */
export async function authFetch(url, { token, ...init } = {}) {
  const accessToken = token ?? getToken();
  const headers = new Headers(init.headers || {});
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, { ...init, headers });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const loggingOut = useRef(false);

  const clearSession = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.accessToken);
      window.localStorage.removeItem(STORAGE_KEYS.refreshToken);
      window.localStorage.removeItem(STORAGE_KEYS.user);
    } catch {}
    setUser(null);
  }, []);

  const logout = useCallback(
    async ({ silent = false } = {}) => {
      const token = getToken();
      loggingOut.current = true;
      try {
        if (token) {
          await fetch(API_ENDPOINTS.LOGOUT, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({}),
          });
        }
      } catch {
        // Logout locally regardless of network state.
      }
      clearSession();
      loggingOut.current = false;
      if (!silent) router.push("/login");
    },
    [clearSession, router],
  );

  /**
   * Restore the session on mount.
   *
   * GET /api/v1/user/verify-token only answers `{ success, message }` - it
   * carries no user object. Relying on it to hydrate state meant `user` came
   * back null on every hard reload and RequireAuth bounced a logged-in visitor
   * straight to /login.
   *
   * So the user is cached locally at login (exactly what redux-persist did in
   * the React app), rehydrated here, and only *validated* against
   * verify-token. If the cache is missing - a token from another browser, or an
   * older session - the id is decoded from the JWT and the public
   * GET /api/v1/user/get-user/:id endpoint hydrates it.
   */
  const restore = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setReady(true);
      return;
    }
    if (isTokenExpired(token)) {
      clearSession();
      setReady(true);
      return;
    }

    // 1. Rehydrate from the local cache so the UI is correct immediately.
    let cached = null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.user);
      if (raw) cached = JSON.parse(raw);
    } catch {}
    if (cached) setUser(cached);

    try {
      // 2. Validate liveness.
      const res = await fetch(API_ENDPOINTS.VERIFY_TOKEN, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (isSessionRejection(res.status)) {
        clearSession();
        setReady(true);
        return;
      }

      // 3. No cached user (or the cache was stale) - hydrate from the backend.
      if (!cached) {
        const payload = decodeJwt(token);
        const id = payload?.id || payload?._id || payload?.userId;
        if (id) {
          const r = await fetch(API_ENDPOINTS.GET_USER(id), {
            cache: "no-store",
          });
          const j = await r.json().catch(() => null);
          if (r.ok && j?.user) {
            setUser(j.user);
            persistUser(j.user);
          }
        } else {
          // Token carries no id: synthesise a minimal profile so the session
          // is usable rather than dropping the user to the login screen.
          setUser({ _id: "me", firstName: "Account", role: "user" });
        }
      }
    } catch {
      // Network blip: keep the cached session, the watchdog will retry.
    } finally {
      setReady(true);
    }
  }, [clearSession]);

  useEffect(() => {
    restore();
  }, [restore]);

  /* Token expiry watchdog.
     Mount check + on tab focus + every 15 minutes, matching useTokenValidator. */
  useEffect(() => {
    if (!ready || !user) return undefined;

    let cancelled = false;

    const check = async () => {
      if (cancelled || loggingOut.current) return;
      const token = getToken();
      if (!token || isTokenExpired(token)) {
        clearSession();
        router.push("/login?reason=expired");
        return;
      }
      try {
        const res = await fetch(API_ENDPOINTS.VERIFY_TOKEN, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (isSessionRejection(res.status)) {
          clearSession();
          router.push("/login?reason=expired");
        }
      } catch {
        /* offline — retry next tick */
      }
    };

    const onVisible = () => {
      if (!document.hidden) check();
    };

    const interval = setInterval(check, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready, user, clearSession, router]);

  const login = useCallback(async (email, password) => {
    const res = await fetch(API_ENDPOINTS.LOGIN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      throw new Error(data?.message || "Login failed. Please try again.");
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.accessToken, data.accessToken);
      if (data.refreshToken) {
        window.localStorage.setItem(STORAGE_KEYS.refreshToken, data.refreshToken);
      }
    } catch {}
    persistUser(data.user);
    setUser(data.user);
    return data;
  }, []);

  /** Merge a refreshed user object (e.g. after a profile save) into state. */
  const updateUser = useCallback((next) => {
    persistUser(next);
    setUser(next);
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === "admin",
      login,
      logout,
      setUser: updateUser,
      clearSession,
    }),
    [user, ready, login, logout, updateUser, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
