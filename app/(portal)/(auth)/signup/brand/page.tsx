import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { freeCampaigns, getPublicPlans } from "@/lib/public-plans";

export const metadata: Metadata = { title: "Create a brand account — ChooseYourCreator" };

export default async function BrandSignupPage() {
  const free = freeCampaigns(await getPublicPlans());
  return (
    <AuthShell side="BRAND" headline="Hire creators. Pay for work you approve." text={`Your first ${free} campaigns are free.`}>
      <SignupForm role="BRAND" />
    </AuthShell>
  );
}
