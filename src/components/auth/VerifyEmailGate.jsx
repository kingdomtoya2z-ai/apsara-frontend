"use client";

import { useState } from "react";
import { MailCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/**
 * Gate shown instead of the ad form until the account's email is verified.
 *
 * The backend refuses ads from an unverified account, so this panel is the
 * explanation and the way out rather than a form that cannot submit. `/post-ad`
 * and the dashboard's "Post an ad" tab render the form independently, which is
 * why the check lives in one component both can use.
 *
 * Verification happens through the emailed link, usually in another tab, so the
 * locally cached user can still say `isVerified: false` afterwards. "I've
 * verified my email" re-reads the profile from the API and pushes it into the
 * auth context; the parent re-renders and swaps this panel for the form.
 */
export function VerifyEmailGate({ className }) {
  const { user, setUser } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  const email = user?.email || "";

  /** POST /api/v1/user/reverify - only needs the address, not a session. */
  const resend = async () => {
    if (!email) return;
    setSending(true);
    try {
      const res = await fetch(API_ENDPOINTS.REVERIFY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        /*
         * "already verified" means the local copy is stale, not that sending
         * failed - re-read the profile so the gate lifts right away.
         */
        if (/already verified/i.test(data?.message || "")) {
          await recheck();
          return;
        }
        throw new Error(data?.message || "Could not send the verification email.");
      }
      toast.success("Verification email sent. Check your inbox.");
    } catch (err) {
      toast.error(err.message || "Could not send the verification email.");
    } finally {
      setSending(false);
    }
  };

  /** Re-read the profile so a verification done in another tab is picked up. */
  const recheck = async () => {
    if (!user?._id || user._id === "me") {
      toast.info("Log out and back in after verifying to refresh your account.");
      return;
    }
    setChecking(true);
    try {
      const res = await fetch(API_ENDPOINTS.GET_USER(user._id), {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.user) {
        throw new Error(data?.message || "Could not refresh your account.");
      }
      setUser(data.user);
      if (data.user.isVerified) {
        toast.success("Email verified. You can post your ad now.");
      } else {
        toast.info("Your email is not verified yet. Open the link we emailed you.");
      }
    } catch (err) {
      toast.error(err.message || "Could not refresh your account.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className={cn("surface mx-auto max-w-lg p-8 text-center", className)}>
      <span
        className="mx-auto grid size-14 place-items-center rounded-full bg-verified-soft text-verified"
        aria-hidden="true"
      >
        <MailCheck className="size-7" />
      </span>
      <h2 className="mt-5 text-[20px] font-extrabold text-ink-900">
        Verify your email to post ads
      </h2>
      <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-500">
        {email ? (
          <>
            We sent a verification link to{" "}
            <span className="font-semibold text-ink-800">{email}</span>. Open it,
            then come back here — only verified accounts can publish ads.
          </>
        ) : (
          "Only verified accounts can publish ads. Open the verification link we emailed to the address on your account."
        )}
      </p>

      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={recheck}
          disabled={checking}
          className={buttonClasses("primary", "md")}
        >
          {checking ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          I&apos;ve verified my email
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={sending || !email}
          className={buttonClasses("secondary", "md")}
        >
          {sending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          Resend email
        </button>
      </div>

      <p className="mt-4 text-[12.5px] text-ink-400">
        Didn&apos;t get it? Check your spam folder, or resend above.
      </p>
    </div>
  );
}
