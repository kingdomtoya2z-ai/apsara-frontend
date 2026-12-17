import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  Wallet,
  UserRound,
  ShieldCheck,
  LifeBuoy,
} from "lucide-react";
import { buildMetadata } from "@/lib/seo";
import { SITE_NAME, BRAND, CONTACT } from "@/lib/site";
import { LoginForm } from "@/components/forms/LoginForm";

export const metadata = buildMetadata({
  title: "Login | apsara of india",
  description:
    "Log in to your apsara of india account to manage your ads, coins and profile.",
  path: "/login",
  noIndex: true,
});

/**
 * Login.
 *
 * Laptop: the form sits on the left where the eye lands first, and the brand
 * panel on the right carries the logo and explains what an account is for. The
 * right column is wider than the form on purpose - a login form stretched to
 * 600px looks unfinished, so the extra width goes to content that earns it.
 *
 * Below `lg` the columns stack and the panel is dropped entirely, because on a
 * phone it would only push the fields below the fold. The logo moves above the
 * form there instead, so the page is never unbranded.
 *
 * The panel is deliberately not a marketing splash. It uses the same white
 * surface, hairline border and radius scale as the rest of the product, and
 * states concrete facts rather than slogans, so the page reads as a screen of
 * the site rather than a poster wrapped around a form.
 */
const HIGHLIGHTS = [
  {
    icon: LayoutDashboard,
    title: "Your ad dashboard",
    body: "Post, edit, pause and remove listings, and track each one from pending to live.",
  },
  {
    icon: Wallet,
    title: "Coin balance and top-ups",
    body: "Check what is left and top up over WhatsApp without leaving the page.",
  },
  {
    icon: UserRound,
    title: "One profile, reused everywhere",
    body: "Your number, city and area are stored once and applied to every ad you post.",
  },
];

export default function LoginPage() {
  return (
    <div className="container-page py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-8">
        {/* ---------------- Form, left ---------------- */}
        <div className="surface order-1 w-full overflow-hidden lg:order-none">
          <div className="p-5 sm:p-7 lg:p-8">
            {/* Logo above the form on small screens only - on laptop the brand
                panel on the right already carries it. */}
            <Link
              href="/"
              className="mb-6 inline-block lg:hidden"
              aria-label={`${SITE_NAME} home`}
            >
              <Image
                src={BRAND.logo}
                alt={SITE_NAME}
                width={BRAND.logoWidth}
                height={BRAND.logoHeight}
                priority
                className="h-14 w-auto"
              />
            </Link>

            <h1 className="text-[23px] font-extrabold leading-tight text-ink-900 sm:text-[25px]">
              Log in to your account
            </h1>
            <p className="mb-6 mt-1.5 text-[14px] leading-relaxed text-ink-500">
              Enter the email and password you signed up with.
            </p>

            <Suspense fallback={<div className="skeleton h-64 w-full rounded-[10px]" />}>
              <LoginForm />
            </Suspense>
          </div>
        </div>

        {/* ---------------- Brand panel, right ---------------- */}
        <section
          className="relative order-2 hidden overflow-hidden rounded-[14px] bg-ink-900 p-8 text-white shadow-[var(--shadow-card)] lg:order-none lg:block"
          aria-labelledby="login-about"
        >
          <div
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-70 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(199,166,106,.38) 0%, rgba(199,166,106,0) 70%)",
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full opacity-60 blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(183,124,135,.32) 0%, rgba(183,124,135,0) 70%)",
            }}
            aria-hidden="true"
          />

          <div className="relative">
            <Image
              src={BRAND.logo}
              alt={SITE_NAME}
              width={BRAND.logoWidth}
              height={BRAND.logoHeight}
              priority
              className="h-16 w-auto rounded-full ring-1 ring-brand-500/40"
            />

            <p className="mt-7 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-300">
              Member access
            </p>
            <h2
              id="login-about"
              className="mt-2.5 text-[23px] font-bold leading-snug text-white"
            >
              Manage everything about your listings from one place
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-300">
              An account is free and takes about a minute. It exists so you keep
              control of what you have posted.
            </p>

            <ul className="mt-7 space-y-3">
              {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
                <li
                  key={title}
                  className="flex gap-3.5 rounded-[10px] border border-white/10 bg-white/5 p-4"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-brand-500/15 text-brand-300">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold text-white">{title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-300">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-7 space-y-2.5 border-t border-white/10 pt-6 text-[12.5px] text-ink-300">
              <p className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-px size-4 shrink-0 text-brand-300"
                  aria-hidden="true"
                />
                <span>
                  Every ad is reviewed before it goes live, so nothing you post is
                  published unreviewed.
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <LifeBuoy className="mt-px size-4 shrink-0 text-brand-400" aria-hidden="true" />
                <span>
                  Locked out?{" "}
                  <a
                    href={`mailto:${CONTACT.infoEmail}`}
                    className="font-semibold text-brand-200 hover:underline"
                  >
                    {CONTACT.infoEmail}
                  </a>
                </span>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
