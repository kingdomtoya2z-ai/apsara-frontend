"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Send, Check, Coins, Save } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAuth, authFetch } from "@/context/AuthContext";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { BACKEND_URL } from "@/lib/apiConfig";
import { CONTACT, SITE_URL, SITE_NAME } from "@/lib/site";
import { Field, Input, Textarea, Toggle } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";
import { formatNumber } from "@/lib/utils";

/**
 * Admin settings.
 * Only two backend capabilities exist: the public contact form
 * (POST /api/v1/contact/send-email) and the SEO records, so those are what this
 * screen exposes. Everything else is informational.
 */
export function AdminSettings() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState({});
  const [digest, setDigest] = useState(false);

  // Registration giveaway, read from the backend so every admin sees the same
  // live value rather than a browser-local preference.
  const [welcomeCoins, setWelcomeCoins] = useState("");
  const [savedWelcomeCoins, setSavedWelcomeCoins] = useState(null);
  const [welcomeLoading, setWelcomeLoading] = useState(true);
  const [welcomeSaving, setWelcomeSaving] = useState(false);
  const [welcomeError, setWelcomeError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await authFetch(API_ENDPOINTS.ADMIN_SETTINGS);
        if (cancelled) return;
        const value = Number(data?.settings?.welcomeCoins ?? 0);
        setWelcomeCoins(String(Number.isFinite(value) ? value : 0));
        setSavedWelcomeCoins(Number.isFinite(value) ? value : 0);
      } catch (err) {
        if (!cancelled) {
          setWelcomeError(err.message || "Could not load the signup bonus");
        }
      } finally {
        if (!cancelled) setWelcomeLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const welcomeValue = Number(welcomeCoins);
  const welcomeValid =
    /^\d+$/.test(welcomeCoins.trim()) &&
    Number.isInteger(welcomeValue) &&
    welcomeValue >= 0;

  const saveWelcomeCoins = async (e) => {
    e.preventDefault();
    if (!welcomeValid) {
      setWelcomeError("Enter a whole number of coins, 0 or more.");
      return;
    }
    setWelcomeSaving(true);
    setWelcomeError("");
    try {
      const data = await authFetch(API_ENDPOINTS.ADMIN_UPDATE_WELCOME_COINS, {
        method: "PUT",
        body: JSON.stringify({ welcomeCoins: welcomeValue }),
      });
      const next = Number(data?.settings?.welcomeCoins ?? welcomeValue);
      setSavedWelcomeCoins(next);
      setWelcomeCoins(String(next));
      toast.success(`New registrations will receive ${next} coins`);
    } catch (err) {
      setWelcomeError(err.message || "Could not save the signup bonus");
      toast.error(err.message || "Could not save the signup bonus");
    } finally {
      setWelcomeSaving(false);
    }
  };

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((p) => ({ ...p, [k]: undefined }));
  };

  const sendTest = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "Name is required.";
    if (!form.email.trim()) next.email = "Email is required.";
    if (!form.message.trim()) next.message = "Message is required.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSending(true);
    try {
      const res = await fetch(API_ENDPOINTS.SEND_EMAIL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim() || "Admin test message",
          message: form.message.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Send failed");
      }
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "" });
      toast.success("Test message sent");
    } catch (err) {
      toast.error(err.message || "Could not send the message");
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell title="Settings" description="Environment info and admin tools.">
      {/* Environment */}
      <div className="surface p-5">
        <h2 className="text-[15px] font-bold text-ink-900">Environment</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <Info label="Site name" value={SITE_NAME} />
          <Info label="Canonical origin" value={SITE_URL} />
          <Info
            label="Backend"
            value={BACKEND_URL.replace(/^https?:\/\//, "")}
          />
          <Info label="Signed in as" value={user?.email || "—"} />
          <Info label="Role" value={user?.role || "—"} />
          <Info label="Support email" value={CONTACT.infoEmail} />
        </dl>
        <p className="mt-4 text-[12px] leading-relaxed text-ink-400">
          The backend is read from directly at build and request time. Changing
          the backend host means setting <code>API_BASE_URL</code> in the
          deployment environment and redeploying.
        </p>
      </div>

      {/* Registration giveaway */}
      <form onSubmit={saveWelcomeCoins} noValidate className="surface mt-4 p-5">
        <div className="flex items-start gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-brand-50 text-brand-700"
            aria-hidden="true"
          >
            <Coins className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-ink-900">
              Registration giveaway
            </h2>
            <p className="mt-1 text-[13px] text-ink-500">
              Coins credited once when a new user creates an account. Changes
              apply to the next registration; existing balances are untouched.
            </p>
          </div>
        </div>

        {welcomeLoading ? (
          <div className="skeleton mt-4 h-11 w-full max-w-xs rounded-[8px]" />
        ) : (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,240px)_auto] sm:items-start">
              <Field
                label="Free coins on first registration"
                required
                hint="Set 0 to turn the giveaway off."
                error={welcomeError}
                htmlFor="welcome-coins"
              >
                <Input
                  id="welcome-coins"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={welcomeCoins}
                  invalid={Boolean(welcomeError)}
                  onChange={(e) => {
                    setWelcomeCoins(e.target.value);
                    setWelcomeError("");
                  }}
                />
              </Field>
              <button
                type="submit"
                disabled={welcomeSaving || !welcomeValid}
                className={buttonClasses("primary", "md", "sm:mt-[26px]")}
              >
                {welcomeSaving ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                {welcomeSaving ? "Saving…" : "Save bonus"}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[0, 50, 100, 250, 500].map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={welcomeSaving}
                  onClick={() => {
                    setWelcomeCoins(String(n));
                    setWelcomeError("");
                  }}
                  className="inline-flex h-8 items-center rounded-full border border-hairline bg-white px-3 text-[12.5px] font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                >
                  {n}
                </button>
              ))}
              <span className="ml-auto text-[12px] text-ink-400">
                Currently:{" "}
                <strong className="font-semibold text-ink-700">
                  {formatNumber(savedWelcomeCoins ?? 0)} coins
                </strong>
              </span>
            </div>
          </>
        )}
      </form>

      {/* Contact form test */}
      <form onSubmit={sendTest} noValidate className="surface mt-4 p-5">
        <h2 className="text-[15px] font-bold text-ink-900">
          Contact form endpoint
        </h2>
        <p className="mt-1 text-[13px] text-ink-500">
          Sends a real message through <code>POST /api/v1/contact/send-email</code>{" "}
          to verify the mail pipeline is working.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name" required error={errors.name} htmlFor="st-name">
            <Input
              id="st-name"
              value={form.name}
              onChange={set("name")}
              placeholder="Admin"
              invalid={Boolean(errors.name)}
            />
          </Field>
          <Field label="Email" required error={errors.email} htmlFor="st-email">
            <Input
              id="st-email"
              type="email"
              value={form.email}
              onChange={set("email")}
              placeholder="you@example.com"
              invalid={Boolean(errors.email)}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Subject" htmlFor="st-subject">
            <Input
              id="st-subject"
              value={form.subject}
              onChange={set("subject")}
              placeholder="Optional"
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Message" required error={errors.message} htmlFor="st-message">
            <Textarea
              id="st-message"
              rows={4}
              value={form.message}
              onChange={set("message")}
              placeholder="Testing the contact form…"
              invalid={Boolean(errors.message)}
            />
          </Field>
        </div>

        <button
          type="submit"
          disabled={sending}
          className={buttonClasses("primary", "md", "mt-4")}
        >
          {sending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : sent ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          {sending ? "Sending…" : sent ? "Send again" : "Send test message"}
        </button>
      </form>

      {/* Preferences */}
      <div className="surface mt-4 p-5">
        <h2 className="text-[15px] font-bold text-ink-900">Preferences</h2>
        <div className="mt-4 space-y-4">
          <Toggle
            id="pref-digest"
            checked={digest}
            onChange={setDigest}
            label="Weekly moderation digest"
            description="Local preference only — emailed digests are not wired to the backend."
          />
        </div>
      </div>
    </AdminShell>
  );
}

function Info({ label, value }) {
  return (
    <div className="rounded-[10px] border border-hairline bg-ink-50 px-3.5 py-3">
      <dt className="text-[10.5px] font-bold uppercase tracking-wide text-ink-400">
        {label}
      </dt>
      <dd className="mt-0.5 break-anywhere text-[13px] font-semibold text-ink-900">
        {value}
      </dd>
    </div>
  );
}
