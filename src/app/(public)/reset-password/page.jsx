import { buildMetadata } from "@/lib/seo";
import { ResetPasswordForm } from "@/components/forms/ResetPasswordForm";

export const metadata = buildMetadata({
  title: "Reset Password | apsara of india",
  description: "Choose a new password for your apsara of india account.",
  path: "/reset-password",
  noIndex: true,
});

export default function Page() {
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md">
        <div className="surface overflow-hidden">
          <div className="h-1.5 bg-brand-500" aria-hidden="true" />
          <div className="p-6 sm:p-8">
            <ResetPasswordForm />
          </div>
        </div>
      </div>
    </div>
  );
}
