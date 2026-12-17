"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

/**
 * Client-side route guard.
 *
 * The backend validates the bearer token on every protected call, so the guard
 * only controls navigation UX. It waits for session restore to finish before
 * deciding, otherwise a logged-in user would be bounced to /login on reload.
 */
export function RequireAuth({ children, adminOnly = false, memberOnly = false }) {
  const { user, ready, isAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login?next=" + encodeURIComponent(window.location.pathname));
      return;
    }
    if (adminOnly && !isAdmin) {
      router.replace("/");
    }
    // Admins run the admin panel, not the member area. Posting an ad and the
    // member ad dashboard belong to ordinary accounts, so an admin landing on
    // either is sent to the panel they actually use rather than being shown a
    // second, mostly empty dashboard.
    if (memberOnly && isAdmin) {
      router.replace("/dashboard");
    }
  }, [ready, user, isAdmin, adminOnly, memberOnly, router]);

  if (!ready || !user || (adminOnly && !isAdmin) || (memberOnly && isAdmin)) {
    return (
      <div className="container-page grid min-h-[60vh] place-items-center">
        <div className="text-center" role="status" aria-label="Loading">
          <Loader2 className="mx-auto size-8 animate-spin text-brand-500" />
          <p className="mt-3 text-[14px] text-ink-500">Checking your session…</p>
        </div>
      </div>
    );
  }

  return children;
}
