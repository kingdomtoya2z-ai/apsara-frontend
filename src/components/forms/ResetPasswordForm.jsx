"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ShieldCheck, KeyRound, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { Field, Input } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Two-stage password reset.
 *  1. POST /api/v1/user/verify-otp/{email}      { otp }
 *  2. POST /api/v1/user/change-password/{email} { newPassword, confirmPassword }
 */
export function ResetPasswordForm() {
  return (
    <Suspense fallback={<div className="h-64" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") || "";

  const [stage, setStage] = useState(email ? "otp" : "no-email");
  const [otp, setOtp] = useState("");
  const [passwords, setPasswords] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  if (stage === "no-email") {
    return (
      <div className="text-center">
        <span
          className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-danger-soft text-danger"
          aria-hidden="true"
        >
          <KeyRound className="size-6" />
        </span>
        <h1 className="text-[20px] font-extrabold text-ink-900">
          Start from the forgot password page
        </h1>
        <p className="mt-2 text-[14px] text-ink-500">
          We need your email address to verify the OTP.
        </p>
        <Link
          href="/forgot-password"
          className={buttonClasses("primary", "md", "mt-6")}
        >
          Go to forgot password
        </Link>
      </div>
    );
  }

  const verifyOtp = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: "Enter the 6-digit OTP." });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.VERIFY_OTP(email), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Invalid or expired OTP.");
      }
      setStage("password");
      toast.success("OTP verified. Set your new password.");
    } catch (err) {
      setErrors({ otp: err.message });
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const next = {};
    // Required only, no client-side length rule: the backend is the authority
    // on password policy and a client-side minimum rejects valid passwords.
    if (!passwords.newPassword) next.newPassword = "New password is required.";
    if (!passwords.confirmPassword)
      next.confirmPassword = "Confirm your new password.";
    else if (passwords.newPassword !== passwords.confirmPassword)
      next.confirmPassword = "Passwords do not match.";

    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.CHANGE_PASSWORD(email), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwords),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not update the password.");
      }
      toast.success("Password changed. Redirecting to login…");
      setTimeout(() => router.push("/login"), 1200);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (stage === "password") {
    return (
      <form onSubmit={changePassword} noValidate className="space-y-4">
        <h1 className="text-[24px] font-extrabold text-ink-900">
          Set a new password
        </h1>
        <p className="-mt-3 text-[14px] text-ink-500">{email}</p>

        {["newPassword", "confirmPassword"].map((key) => (
          <Field
            key={key}
            label={key === "newPassword" ? "New password" : "Confirm password"}
            required
            error={errors[key]}
            htmlFor={`rp-${key}`}
          >
            <div className="relative">
              <Input
                id={`rp-${key}`}
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={passwords[key]}
                onChange={(e) => {
                  setPasswords((p) => ({ ...p, [key]: e.target.value }));
                  setErrors((prev) => ({ ...prev, [key]: undefined }));
                }}
                invalid={Boolean(errors[key])}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-1 top-1 grid size-9 place-items-center rounded-[6px] text-ink-400 hover:text-ink-700"
              >
                {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
              </button>
            </div>
          </Field>
        ))}

        <button
          type="submit"
          disabled={loading}
          className={buttonClasses("primary", "lg", "w-full")}
        >
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ShieldCheck className="size-4" aria-hidden="true" />}
          {loading ? "Updating…" : "Update password"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={verifyOtp} noValidate className="space-y-4">
      <h1 className="text-[24px] font-extrabold text-ink-900">Verify OTP</h1>
      <p className="-mt-3 text-[14px] text-ink-500">
        We sent a 6-digit OTP to <strong className="text-ink-800">{email}</strong>
      </p>

      <Field label="OTP" required error={errors.otp} htmlFor="rp-otp">
        <Input
          id="rp-otp"
          inputMode="numeric"
          maxLength={6}
          placeholder="000000"
          value={otp}
          onChange={(e) => {
            setOtp(e.target.value.replace(/\D/g, ""));
            setErrors({});
          }}
          invalid={Boolean(errors.otp)}
          className="text-center text-lg font-bold tracking-[0.4em]"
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
          <ShieldCheck className="size-4" aria-hidden="true" />
        )}
        {loading ? "Verifying…" : "Verify OTP"}
      </button>

      <Link
        href="/forgot-password"
        className="flex w-full items-center justify-center gap-1.5 pt-1 text-[13.5px] font-semibold text-ink-600 hover:text-brand-700"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Resend OTP
      </Link>
    </form>
  );
}
