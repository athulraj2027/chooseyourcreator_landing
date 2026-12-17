import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Create a creator account — ChooseYourCreator" };

export default function CreatorSignupPage() {
  return (
    <AuthShell side="CREATOR" headline="Brand deals, funded before you film." text="Free to join and apply.">
      <SignupForm role="CREATOR" />
    </AuthShell>
  );
}
