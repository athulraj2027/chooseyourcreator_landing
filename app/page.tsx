import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";
import { Pricing } from "@/components/landing/Pricing";
import { freeCampaigns, getPublicPlans, planColumn, standardCommission } from "@/lib/public-plans";

const TITLE = "Hire creators for your brand — ChooseYourCreator";
const DESCRIPTION = "Post a campaign for Instagram, YouTube or Facebook, compare creators by reach and rate, and pay for work you approve.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
};

const CARDS = [
  {
    eyebrow: "Take applications",
    title: "Post once, let them come",
    points: ["Creators apply with their own rate and pitch", "Set how many you need on each platform", "A place fills each time you approve someone", "Compare reach, engagement and rate side by side"],
  },
  {
    eyebrow: "Invite them yourself",
    title: "Go straight to the ones you like",
    points: ["Search by niche, platform, country and rating", "Send an offer with a fee", "Keep a campaign invite-only if you prefer", "Read reviews from brands who finished a deal"],
  },
] as const;

const FAQS = [
  ["When do I pay?", "After you and the creator have both signed. The fee is held while they work and released once every piece is approved."],
  ["What if the work isn’t right?", "Ask for changes within the revision rounds you agreed, which is two by default. If you still can’t settle it, open a dispute and the payment is frozen while our team reviews it."],
  ["What happens if I forget to review a draft?", "It is approved automatically after the number of days in the agreement. The default is 5."],
  ["Can I send a product instead of paying?", "Yes. A barter campaign skips the payment step, and you see the creator’s delivery address once the agreement is active."],
  ["Can I trust the reviews?", "Only a brand and a creator who completed an agreement can review each other. Both reviews stay hidden until both are in, or 14 days have passed."],
  ["Can I reuse the content in my ads?", "The agreement names the usage rights you and the creator settle on, from organic posts only up to perpetual use. The plans table shows how far each plan goes."],
] as const;

export default async function BrandsPage() {
  const catalog = await getPublicPlans();
  const free = freeCampaigns(catalog);

  return (
    <Landing
      side="brand"
      badge={`Your first ${free} campaigns are free`}
      intro="Find the right creators, put the deal in writing, and pay for work you approve. Your payment is held until then."
      cards={CARDS}
      extra={<Pricing plans={catalog.map(planColumn)} />}
      faqs={FAQS}
      closing={`Your first ${free} campaigns are free to post.`}
      bps={standardCommission(catalog)}
    />
  );
}
