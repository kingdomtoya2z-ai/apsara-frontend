"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2, LogOut, ShieldAlert, Mail } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { authFetch, useAuth } from "@/context/AuthContext";
import { CONTACT } from "@/lib/site";
import { buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";

/**
 * Account settings: session + account deletion.
 * DELETE /api/v1/user/delete-user/{userId}
 *
 * That route is wired `isAuthenticated, isAdmin` on the backend, so a regular
 * member always gets 403 "Access denied. Admins only." There is no
 * self-service delete endpoint, so rather than showing a button that can never
 * succeed the destructive panel is shown only to admins; everyone else gets
 * honest instructions.
 */
export function DeleteAccountPanel() {
  const { user, logout, isAdmin } = useAuth();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const remove = async () => {
    setLoading(true);
    try {
      await authFetch(API_ENDPOINTS.DELETE_USER(user._id), { method: "DELETE" });
      toast.success("Your account has been deleted.");
      await logout({ silent: true });
      router.push("/");
    } catch (err) {
      toast.error(err.message || "Could not delete your account");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="surface rounded-[18px] p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700">
          Account
        </p>
        <h2 className="mt-1 font-display text-[22px] font-bold text-ink-900">
          Session
        </h2>
        <p className="mt-1 break-anywhere text-[13.5px] text-ink-500">
          Signed in as {user?.email}.
        </p>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          className={buttonClasses("secondary", "md", "mt-4")}
        >
          <LogOut className="size-4" aria-hidden="true" />
          Log out
        </button>
      </div>

      {isAdmin ? (
        <div className="surface rounded-[18px] border-danger/40 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-danger/20 bg-danger-soft text-danger"
              aria-hidden="true"
            >
              <ShieldAlert className="size-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-danger">
                Danger zone
              </p>
              <h2 className="mt-1 font-display text-[20px] font-bold text-ink-900">
                Delete account
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-500">
                This permanently removes your profile and every ad you have
                posted. Any remaining coin balance is forfeited. This cannot be
                undone.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirm(true)}
            className={buttonClasses("danger", "md", "mt-4")}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Delete my account
          </button>
        </div>
      ) : (
        <div className="surface rounded-[18px] p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-hairline bg-ink-50 text-ink-500"
              aria-hidden="true"
            >
              <ShieldAlert className="size-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-500">
                Account closure
              </p>
              <h2 className="mt-1 font-display text-[20px] font-bold text-ink-900">
                Delete account
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-500">
                Account deletion is handled by our support team so we can remove
                your ads and settle any remaining coin balance. Email us from
                the address on your account and we will action it.
              </p>
              <a
                href={`mailto:${CONTACT.infoEmail}?subject=${encodeURIComponent(
                  "Account deletion request",
                )}&body=${encodeURIComponent(
                  `Please delete my apsara of india account.\n\nRegistered email: ${user?.email || ""}\n`,
                )}`}
                className="mt-3 inline-flex h-10 items-center gap-2 rounded-[10px] border border-brand-300 bg-brand-50 px-4 text-[13px] font-semibold text-brand-800 transition-colors hover:border-brand-500 hover:bg-brand-100"
              >
                <Mail className="size-4" aria-hidden="true" />
                Request deletion
              </a>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={remove}
        title="Delete your account?"
        description="All of your ads will be removed. This cannot be undone."
        confirmLabel={loading ? "Deleting…" : "Delete permanently"}
      >
        <p className="text-[14px] leading-relaxed text-ink-600">
          You are deleting the account for{" "}
          <strong className="break-anywhere">{user?.email}</strong>.
        </p>
        {loading ? (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Deleting…
          </p>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
