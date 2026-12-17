import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Brand sign in — ChooseYourCreator" };

export default function BrandLoginPage() {
  return (
    <AuthShell side="BRAND" headline="See how your campaigns are doing." text="Applicants, approvals and post results in one place.">
      <LoginForm role="BRAND" />
    </AuthShell>
  );
}
