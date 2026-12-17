"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MailCheck, ArrowLeft } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { Field, Input } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Forgot password.
 * POST /api/v1/user/forgot-password { email } -> { success, message }
 * The email is passed to /reset-password via ?email= (a real URL, not router
 * state, so the reset page survives a refresh and a shared link still works).
 */
export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.FORGOT_PASSWORD, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not send the OTP.");
      }
      toast.success(data.message || "OTP sent to your email.");
      router.push(`/reset-password?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h1 className="text-[24px] font-extrabold text-ink-900">
        Forgot password
      </h1>
      <p className="-mt-3 text-[14px] leading-relaxed text-ink-500">
        Enter your email and we&apos;ll send you an OTP to reset your password.
      </p>

      <Field label="Email" required error={error} htmlFor="fp-email">
        <Input
          id="fp-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          invalid={Boolean(error)}
        />
      </Field>

      <button
        type="submit"
        disabled={loading}
        className={buttonClasses("primary", "lg", "w-full")}
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <MailCheck className="size-4" aria-hidden="true" />
        )}
        {loading ? "Sending OTP…" : "Send OTP"}
      </button>

      <Link
        href="/login"
        className="flex w-full items-center justify-center gap-1.5 pt-1 text-[13.5px] font-semibold text-ink-600 hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to login
      </Link>
    </form>
  );
}
