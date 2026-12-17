"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, UserPlus, Mail } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { Field, Input, Checkbox } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";

const INDIAN_PHONE = /^[6-9]\d{9}$/;
const GMAIL_EMAIL = /^[A-Za-z0-9._%+-]+@gmail\.com$/i;

/** Signup + resend-verification, matching the two states in the React app. */
export function SignupForm() {
  const router = useRouter();
  const [mode, setMode] = useState("signup");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phoneNo: "",
    email: "",
    password: "",
  });
  const [reverifyEmail, setReverifyEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [accepted, setAccepted] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";

    const digits = form.phoneNo.replace(/\D/g, "");
    if (!digits) next.phoneNo = "Phone number is required.";
    else if (!INDIAN_PHONE.test(digits))
      next.phoneNo = "Enter a valid 10-digit Indian mobile number (starts 6–9).";

    if (!form.email.trim()) next.email = "Email is required.";
    else if (!GMAIL_EMAIL.test(form.email.trim()))
      next.email = "Only @gmail.com email addresses are allowed.";

    // Required only, matching the React signup, which showed the strength hint
    // but never blocked submission on length or character classes.
    if (!form.password) next.password = "Password is required.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!accepted) {
      setTermsError("You must accept the terms to continue.");
      toast.error("Please accept the terms and conditions");
      return;
    }
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.REGISTER, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          phoneNo: form.phoneNo.replace(/\D/g, ""),
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Registration failed. Please try again.");
      }

      toast.success(data.message || "Account created. Check your email.");
      router.push("/verify");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submitReverify = async (e) => {
    e.preventDefault();
    if (!GMAIL_EMAIL.test(reverifyEmail.trim())) {
      setErrors({ reverifyEmail: "Only @gmail.com email addresses are allowed." });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.REVERIFY, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: reverifyEmail.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not send the verification email.");
      }
      toast.success(data.message || "Verification email sent.");
      setReverifyEmail("");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (mode === "reverify") {
    return (
      <form onSubmit={submitReverify} noValidate className="space-y-4">
        <h1 className="text-[24px] font-extrabold text-ink-900">
          Resend verification
        </h1>
        <p className="-mt-3 text-[14px] text-ink-500">
          Enter your email and we&apos;ll send a fresh verification link.
        </p>

        <Field
          label="Email address"
          required
          error={errors.reverifyEmail}
          htmlFor="reverify-email"
        >
          <Input
            id="reverify-email"
            type="email"
            placeholder="you@gmail.com"
            value={reverifyEmail}
            onChange={(e) => {
              setReverifyEmail(e.target.value);
              setErrors({});
            }}
            invalid={Boolean(errors.reverifyEmail)}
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
            <Mail className="size-4" aria-hidden="true" />
          )}
          {loading ? "Sending…" : "Send verification email"}
        </button>

        <button
          type="button"
          onClick={() => setMode("signup")}
          className="w-full text-center text-[13.5px] font-semibold text-ink-600 hover:text-brand-700"
        >
          ← Back to sign up
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h1 className="text-[24px] font-extrabold text-ink-900">
        Create your account
      </h1>
      <p className="-mt-3 text-[14px] text-ink-500">
        Post free ads and manage your listings.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="First name"
          required
          error={errors.firstName}
          htmlFor="su-first"
        >
          <Input
            id="su-first"
            autoComplete="given-name"
            placeholder="First name"
            value={form.firstName}
            onChange={set("firstName")}
            invalid={Boolean(errors.firstName)}
          />
        </Field>
        <Field
          label="Last name"
          required
          error={errors.lastName}
          htmlFor="su-last"
        >
          <Input
            id="su-last"
            autoComplete="family-name"
            placeholder="Last name"
            value={form.lastName}
            onChange={set("lastName")}
            invalid={Boolean(errors.lastName)}
          />
        </Field>
      </div>

      <Field
        label="Phone number"
        required
        error={errors.phoneNo}
        hint="10-digit Indian mobile number"
        htmlFor="su-phone"
      >
        <Input
          id="su-phone"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="Your mobile number"
          value={form.phoneNo}
          onChange={set("phoneNo")}
          invalid={Boolean(errors.phoneNo)}
        />
      </Field>

      <Field
        label="Email"
        required
        error={errors.email}
        hint="Only @gmail.com addresses are accepted"
        htmlFor="su-email"
      >
        <Input
          id="su-email"
          type="email"
          autoComplete="email"
          placeholder="you@gmail.com"
          value={form.email}
          onChange={set("email")}
          invalid={Boolean(errors.email)}
        />
      </Field>

      <Field
        label="Password"
        required
        error={errors.password}
        hint="A lowercase letter, a capital letter and a number is recommended"
        htmlFor="su-password"
      >
        <div className="relative">
          <Input
            id="su-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Create a password"
            value={form.password}
            onChange={set("password")}
            invalid={Boolean(errors.password)}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1 grid size-9 place-items-center rounded-[6px] text-ink-400 hover:text-ink-700"
          >
            {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
          </button>
        </div>
      </Field>

      <div>
        <Checkbox
          id="su-terms"
          checked={accepted}
          onChange={(e) => {
            setAccepted(e.target.checked);
            if (e.target.checked) setTermsError("");
          }}
          label={
            <>
              I accept all{" "}
              <Link
                href="/terms"
                className="font-semibold text-brand-700 hover:underline"
              >
                terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                className="font-semibold text-brand-700 hover:underline"
              >
                privacy policy
              </Link>
            </>
          }
        />
        {termsError ? (
          <p role="alert" className="mt-1.5 text-[12px] font-medium text-danger">
            ⚠ {termsError}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={loading}
        className={buttonClasses("primary", "lg", "w-full")}
      >
        {loading ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <UserPlus className="size-4" aria-hidden="true" />
        )}
        {loading ? "Creating account…" : "Sign up"}
      </button>

      <p className="pt-1 text-center text-[13.5px] text-ink-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-brand-700 hover:underline"
        >
          Log in
        </Link>
      </p>

      <button
        type="button"
        onClick={() => setMode("reverify")}
        className="w-full pt-1 text-center text-[12.5px] font-semibold text-ink-500 hover:text-brand-700"
      >
        Didn&apos;t receive the verification email? Resend
      </button>
    </form>
  );
}
