import { buildMetadata } from "@/lib/seo";
import { SignupForm } from "@/components/forms/SignupForm";

export const metadata = buildMetadata({
  title: "Sign Up | apsara of india",
  description:
    "Create a free apsara of india account to post classified ads and connect with people near you.",
  path: "/signup",
  noIndex: true,
});

export default function SignupPage() {
  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-lg">
        <div className="surface overflow-hidden">
          <div className="h-1.5 bg-brand-500" aria-hidden="true" />
          <div className="p-6 sm:p-8">
            <SignupForm />
          </div>
        </div>
      </div>
    </div>
  );
}
