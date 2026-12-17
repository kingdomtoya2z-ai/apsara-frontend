"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, LogIn, TriangleAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Field, Input } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";
import { CONTACT } from "@/lib/site";

/**
 * Login.
 * POST /api/v1/user/login { email, password } -> { success, user, accessToken, message }
 *
 * No client-side password rule beyond "required": the React app validated only
 * that, and a client-side minimum length locks out anyone whose existing
 * password is shorter than the rule. The backend decides.
 */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  const expired = params.get("reason") === "expired";
  const message = notice || (expired ? "Your session expired. Please log in again." : "");

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()))
      next.email = "Enter a valid email address.";

    if (!form.password) next.password = "Password is required.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setNotice("");
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await login(form.email.trim(), form.password);
      toast.success(data.message || "Welcome back!");
      const next = params.get("next");
      /*
       * Signed-in users land on their dashboard: the admin panel for admins,
       * the ad dashboard for everyone else. A `next` from RequireAuth still
       * wins, so someone bounced off a protected page resumes where they were.
       */
      const home = data?.user?.role === "admin" ? "/dashboard" : "/my-dashboard";
      router.push(next && next.startsWith("/") ? next : home);
    } catch (err) {
      const text = err.message || "Login failed. Please try again.";
      setNotice(text);
      toast.error(text);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {message ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[10px] border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] font-medium text-red-700"
        >
          <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      ) : null}

      <Field label="Email" required error={errors.email} htmlFor="login-email">
        <Input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck="false"
          placeholder="you@example.com"
          value={form.email}
          onChange={set("email")}
          invalid={Boolean(errors.email)}
        />
      </Field>

      <div>
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-[13px] font-semibold text-ink-700"
          >
            Password <span className="text-danger">*</span>
          </label>
          <Link
            href="/forgot-password"
            className="mb-1.5 shrink-0 text-[12.5px] font-semibold text-brand-700 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Your password"
            value={form.password}
            onChange={set("password")}
            invalid={Boolean(errors.password)}
            className="pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-1 top-1 grid size-10 place-items-center rounded-[6px] text-ink-400 transition-colors hover:text-ink-700"
          >
            {showPassword ? (
              <EyeOff className="size-4.5" />
            ) : (
              <Eye className="size-4.5" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p role="alert" className="mt-1.5 text-[12px] font-medium text-danger">
            ⚠ {errors.password}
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
          <LogIn className="size-4" aria-hidden="true" />
        )}
        {loading ? "Logging in…" : "Login"}
      </button>

      <div className="space-y-3 border-t border-hairline pt-5">
        <p className="text-center text-[13.5px] text-ink-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-brand-700 hover:underline"
          >
            Sign up free
          </Link>
        </p>

        {/* Support path, so someone locked out is not stranded. */}
        <a
          href={`mailto:${CONTACT.infoEmail}`}
          className="flex items-center justify-center gap-2 text-center text-[12.5px] text-ink-400 transition-colors hover:text-brand-700"
        >
          Trouble signing in? Contact support
        </a>
      </div>
    </form>
  );
}
