import { buildMetadata } from "@/lib/seo";
import { VerifyEmailClient } from "@/components/forms/VerifyEmailClient";

export const metadata = buildMetadata({
  title: "Email Verification | apsara of india",
  description: "Verifying your apsara of india email address.",
  path: "/verify",
  noIndex: true,
});

export default async function Page({ params }) {
  const { token } = await params;
  return <VerifyEmailClient token={token} />;
}
