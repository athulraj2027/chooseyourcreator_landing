import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";
import { PayoutCalculator } from "@/components/landing/PayoutCalculator";
import { bpsToPercent } from "@/lib/format";
import { getPublicPlans, standardCommission } from "@/lib/public-plans";

const TITLE = "Paid brand deals for creators — ChooseYourCreator";
const DESCRIPTION = "Apply to brand campaigns with your own rate, sign a clear agreement, and start work once the brand has paid in.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
};

const CARDS = [
  {
    eyebrow: "Brands can see",
    title: "What gets you picked",
    points: ["Followers and engagement from your accounts", "Your niches and platforms", "Reviews from brands you finished a deal with"],
  },
  {
    eyebrow: "Kept private",
    title: "What stays with you",
    points: ["Your phone number and email", "Your bank details, which are stored encrypted", "Your address, shown only to a brand you have an active agreement with, so it can send you a product"],
  },
] as const;

const PLATFORM_NAMES: Record<string, string> = { YOUTUBE: "YouTube", INSTAGRAM: "Instagram", FACEBOOK: "Facebook" };

/** Names only the accounts creators can connect today (same setting as the app's social accounts page). */
function connectAnswer() {
  const enabled = (process.env.NEXT_PUBLIC_SOCIAL_PLATFORMS ?? "YOUTUBE").split(",").map((p) => PLATFORM_NAMES[p.trim().toUpperCase()]).filter((p) => p !== undefined);
  const list = new Intl.ListFormat("en-IN").format(enabled);
  const more = enabled.length < Object.keys(PLATFORM_NAMES).length ? " We are working on more." : "";
  return `You can connect ${list} now.${more} Brands see your follower count and engagement from the platform itself.`;
}

export default async function CreatorsPage() {
  const usual = standardCommission(await getPublicPlans());

  const faqs = [
    ["Do I need a big following?", "No. Creators of any size can sign up. A campaign may set its own minimum, and you see it before you apply."],
    ["Does it cost anything?", `Signing up and applying are free. A commission is taken from your payout when a paid campaign completes, usually ${bpsToPercent(usual)}.`],
    ["When do I get paid?", "When every piece in the agreement is approved, your payout goes to your verified bank account."],
    ["What if the brand keeps asking for changes?", "The agreement says how many revision rounds are included, which is two by default. If you can’t settle it, open a dispute and our team reviews it."],
    ["Which accounts can I connect?", connectAnswer()],
    ["Are all campaigns paid?", "No. Some brands offer a product instead. The campaign says so before you apply, and you choose which ones to take."],
  ] as const;

  return (
    <Landing
      side="creator"
      badge="Free to join and apply"
      intro="Find your next campaign, apply with your own rate, and get the deal in writing. On paid deals the brand pays in before you film."
      cards={CARDS}
      extra={<PayoutCalculator bps={usual} />}
      faqs={faqs}
      closing="Join free, name your rate and get your next brand deal in writing."
      bps={usual}
    />
  );
}
