"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/Form";
import { buttonClasses } from "@/components/ui/Button";
import { API_ENDPOINTS } from "@/lib/apiConfig";

/**
 * Public contact form.
 *
 * POST /api/v1/contact/send-email { name, email, subject, message }
 *   -> { success, message }
 *
 * The React app posted this with axios and read `response.data.success`. axios is
 * not a dependency of this app, so the identical check runs against the parsed
 * fetch body — same wire format, one less dependency.
 *
 * The URL comes from API_ENDPOINTS, so repointing the backend via
 * API_BASE_URL also repoints this form.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_MESSAGE = 10;

const EMPTY_FORM = { name: "", email: "", subject: "", message: "" };

/** Only these three are required; `subject` is intentionally free-form. */
const REQUIRED_FIELDS = ["name", "email", "message"];

/**
 * Per-field rules. Run on blur (so the error appears before submit) and again on
 * submit. Returning "" means valid.
 */
function validateField(field, value) {
  const v = String(value ?? "").trim();
  switch (field) {
    case "name":
      if (!v) return "Your name is required.";
      if (v.length < 2) return "Please enter your full name.";
      return "";
    case "email":
      if (!v) return "Email is required.";
      if (!EMAIL_RE.test(v)) return "Enter a valid email address.";
      return "";
    case "message":
      if (!v) return "A message is required.";
      if (v.length < MIN_MESSAGE)
        return `Please write at least ${MIN_MESSAGE} characters.`;
      return "";
    default:
      return "";
  }
}

export function ContactForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => {
    const { value } = e.target;
    setForm((f) => ({ ...f, [key]: value }));
    // Clear the error as soon as the visitor starts fixing it.
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // Inline validation on blur — not a submit-only wall of red.
  const onBlur = (key) => () => {
    const message = validateField(key, form[key]);
    setErrors((prev) => ({ ...prev, [key]: message || undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();

    const next = {};
    for (const key of REQUIRED_FIELDS) {
      const message = validateField(key, form[key]);
      if (message) next[key] = message;
    }
    setErrors(next);

    if (Object.keys(next).length) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.SEND_EMAIL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Failed to send message. Please try again.");
      }

      toast.success(
        data.message || "Message sent successfully! We'll get back to you soon.",
      );
      setForm(EMPTY_FORM);
      setErrors({});
    } catch (err) {
      toast.error(err.message || "Failed to send message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Your name" required error={errors.name} htmlFor="contact-name">
        <Input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Your name"
          value={form.name}
          onChange={set("name")}
          onBlur={onBlur("name")}
          invalid={Boolean(errors.name)}
        />
      </Field>

      <Field label="Email address" required error={errors.email} htmlFor="contact-email">
        <Input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={set("email")}
          onBlur={onBlur("email")}
          invalid={Boolean(errors.email)}
        />
      </Field>

      <Field
        label="Subject"
        hint="Optional — helps us route your message faster."
        error={errors.subject}
        htmlFor="contact-subject"
      >
        <Input
          id="contact-subject"
          name="subject"
          type="text"
          placeholder="Ad report, coin top-up, feedback…"
          value={form.subject}
          onChange={set("subject")}
          invalid={Boolean(errors.subject)}
        />
      </Field>

      <Field label="Message" required error={errors.message} htmlFor="contact-message">
        <Textarea
          id="contact-message"
          name="message"
          rows={5}
          placeholder="How can we help?"
          value={form.message}
          onChange={set("message")}
          onBlur={onBlur("message")}
          invalid={Boolean(errors.message)}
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
          <Send className="size-4" aria-hidden="true" />
        )}
        {loading ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
