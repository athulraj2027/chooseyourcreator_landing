import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your creator password — ChooseYourCreator" };

export default function CreatorForgotPasswordPage() {
  return (
    <AuthShell side="CREATOR" headline="Pick up your brand deals where you left them." text="Campaigns, agreements and payouts in one place.">
      <ForgotPasswordForm role="CREATOR" />
    </AuthShell>
  );
}
