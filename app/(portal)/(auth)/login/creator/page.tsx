import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Creator sign in — ChooseYourCreator" };

export default function CreatorLoginPage() {
  return (
    <AuthShell side="CREATOR" headline="Pick up your brand deals where you left them." text="Campaigns, agreements and payouts in one place.">
      <LoginForm role="CREATOR" />
    </AuthShell>
  );
}
