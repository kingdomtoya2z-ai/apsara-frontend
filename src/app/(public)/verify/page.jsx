import Link from "next/link";
import { MailCheck } from "lucide-react";
import { buildMetadata } from "@/lib/seo";
import { buttonClasses } from "@/components/ui/Button";

export const metadata = buildMetadata({
  title: "Verify Your Email | apsara of india",
  description: "Check your inbox to verify your apsara of india account.",
  path: "/verify",
  noIndex: true,
});

export default function VerifyPage() {
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md text-center">
        <span
          className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-success-soft text-success"
          aria-hidden="true"
        >
          <MailCheck className="size-8" />
        </span>
        <h1 className="text-[24px] font-extrabold text-ink-900">
          Check your email
        </h1>
        <p className="mx-auto mt-2.5 max-w-sm text-[14.5px] leading-relaxed text-ink-500">
          We&apos;ve sent a verification link to your email address. Open it to
          activate your account, then come back and log in.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href="/login" className={buttonClasses("primary", "md")}>
            Go to login
          </Link>
          <Link href="/signup" className={buttonClasses("secondary", "md")}>
            Resend verification
          </Link>
        </div>

        <p className="mt-6 text-[12.5px] text-ink-400">
          Didn&apos;t get it? Check your spam folder.
        </p>
      </div>
    </div>
  );
}
