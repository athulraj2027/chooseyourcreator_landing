import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { FREE_CAMPAIGNS } from "@/lib/public-plans";

export const metadata: Metadata = { title: "Create a brand account — ChooseYourCreator" };

export default function BrandSignupPage() {
  return (
    <AuthShell side="BRAND" headline="Hire creators. Pay for work you approve." text={`Your first ${FREE_CAMPAIGNS} campaigns are free.`}>
      <SignupForm role="BRAND" />
    </AuthShell>
  );
}
