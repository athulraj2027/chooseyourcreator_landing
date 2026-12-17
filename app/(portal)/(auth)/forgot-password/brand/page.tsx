import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your brand password — ChooseYourCreator" };

export default function BrandForgotPasswordPage() {
  return (
    <AuthShell side="BRAND" headline="See how your campaigns are doing." text="Applicants, approvals and post results in one place.">
      <ForgotPasswordForm role="BRAND" />
    </AuthShell>
  );
}
