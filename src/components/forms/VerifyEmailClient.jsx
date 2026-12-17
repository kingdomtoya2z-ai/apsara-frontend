"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { API_ENDPOINTS } from "@/lib/apiConfig";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Email verification landing.
 * POST /api/v1/user/verify with `Authorization: Bearer <route token>` — the
 * same (unusual but working) contract the React app used.
 */
export function VerifyEmailClient() {
  const { token } = useParams();
  const router = useRouter();
  const [state, setState] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(API_ENDPOINTS.VERIFY_EMAIL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        const data = await res.json().catch(() => null);

        if (!cancelled) {
          if (res.ok && data?.success) {
            setState("success");
            setTimeout(() => router.push("/login"), 2000);
          } else {
            setState("error");
            setMessage(data?.message || "This verification link is invalid or has expired.");
          }
        }
      } catch {
        if (!cancelled) {
          setState("error");
          setMessage("We couldn't verify this link. Please try again.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, router]);

  useEffect(() => {
    if (state === "error") toast.error(message);
  }, [state, message]);

  const config = {
    loading: {
      icon: <Loader2 className="size-8 animate-spin text-brand-500" />,
      title: "Verifying your email…",
      body: "This will only take a second.",
      tone: "bg-brand-50 text-brand-500",
    },
    success: {
      icon: <CheckCircle2 className="size-8 text-success" />,
      title: "Email verified",
      body: "Your account is active. Taking you to login…",
      tone: "bg-success-soft text-success",
    },
    error: {
      icon: <XCircle className="size-8 text-danger" />,
      title: "Verification failed",
      body: message,
      tone: "bg-danger-soft text-danger",
    },
  }[state];

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md text-center">
        <span
          className={`mx-auto mb-5 grid size-16 place-items-center rounded-full ${config.tone}`}
          aria-hidden="true"
        >
          {config.icon}
        </span>
        <h1 className="text-[22px] font-extrabold text-ink-900">
          {config.title}
        </h1>
        <p className="mx-auto mt-2.5 max-w-sm text-[14.5px] leading-relaxed text-ink-500">
          {config.body}
        </p>

        {state !== "loading" ? (
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link href="/login" className={buttonClasses("primary", "md")}>
              Go to login
            </Link>
            <Link href="/signup" className={buttonClasses("secondary", "md")}>
              Request a new link
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
