import type { Metadata } from "next";
import { Check } from "lucide-react";
import { Applicants } from "@/components/landing/Applicants";
import { CampaignSteps } from "@/components/landing/CampaignSteps";
import { Pricing } from "@/components/landing/Pricing";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { BAND, Closing, CREATORS_PATH, Cta, Figure, Footer, H1, H2, H3, Questions, WRAP } from "@/components/landing/parts";
import { cn } from "@/lib/format";
import { FREE_CAMPAIGNS, getPublicPlans, planColumn } from "@/lib/public-plans";

const TITLE = "Hire creators for your brand — ChooseYourCreator";
const DESCRIPTION = "Post a campaign for Instagram, YouTube or Facebook, compare creators by reach and rate, and pay for work you approve.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
};

const SIGNUP = "/signup/brand";

const NAV = [
  { href: "#steps", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#questions", label: "Questions" },
];

const FAQS = [
  ["When do I pay?", "After you and the creator have both signed. The fee is held while they work and released once every piece is approved."],
  ["What if the work isn’t right?", "Ask for changes within the revision rounds you agreed, which is two by default. If you still can’t settle it, open a dispute and the payment is frozen while our team reviews it."],
  ["What happens if I forget to review a draft?", "It is approved automatically after the number of days in the agreement. The default is 5."],
  ["Can I send a product instead of paying?", "Yes. A barter campaign skips the payment step, and you see the creator’s delivery address once the agreement is active."],
  ["Can I trust the reviews?", "Only a brand and a creator who completed an agreement can review each other. Both reviews stay hidden until both are in, or 14 days have passed."],
  ["Can I reuse the content in my ads?", "The agreement names the usage rights you and the creator settle on, from organic posts only up to perpetual use. The plans table shows how far each plan goes."],
] as const;

const PLACES = [
  { platform: "YouTube", filled: 2, total: 3 },
  { platform: "Instagram", filled: 1, total: 4 },
];

export default async function BrandsPage() {
  const plans = (await getPublicPlans()).map(planColumn);

  return (
    <div className="text-[17px] leading-relaxed">
      <div className="bg-backdrop">
        <SiteHeader side="brand" links={NAV} />
        <section className={cn(WRAP, "pb-12 pt-7 sm:pb-20 sm:pt-12")}>
          <h1 className={H1}>
            Hire creators. <br />
            Pay for work you&nbsp;approve.
          </h1>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-6 sm:mt-9">
            <p className="max-w-[36rem] text-muted sm:text-lg lg:text-xl lg:leading-normal">
              Post a campaign for Instagram, YouTube or Facebook and compare creators by reach and rate. Your payment is held until you approve their work.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 max-sm:w-full">
              <p className="text-[15px] text-muted">First {FREE_CAMPAIGNS} campaigns free</p>
              <Cta href={SIGNUP} tone="ink" className="max-sm:w-full">Post a campaign</Cta>
            </div>
          </div>
          {/* On phones the character stands on the panel; from lg up it holds the panel's edge. */}
          <div className="page-in mt-7 flex flex-col lg:mt-10 lg:flex-row lg:items-end">
            <div className="min-w-0 max-lg:order-2 lg:flex-1"><Applicants /></div>
            <Figure who="brand" ink="auto" alt="Crayon drawing of a brand manager in a red tie" className="w-28 shrink-0 max-lg:order-1 max-lg:-mb-[3px] max-lg:mr-5 max-lg:self-end lg:-ml-2.5 lg:w-[clamp(170px,17.4vw,250px)]" />
          </div>
        </section>
      </div>

      <section className={cn(WRAP, BAND)}>
        <h2 className={cn(H2, "max-w-[16ch]")}>Two ways to find the right creators</h2>
        <div className="mt-8 grid gap-5 sm:mt-14 lg:grid-cols-[1.45fr_1fr]">
          <article className="flex flex-col gap-8 rounded-[1.75rem] bg-canvas p-6 sm:p-10">
            <div>
              <h3 className={H3}>Take applications</h3>
              <p className="mt-2.5 max-w-[48ch] text-muted">Publish the brief and creators apply with their own rate. Set how many you need on each platform, and a place fills each time you approve someone.</p>
            </div>
            <div className="mt-auto rounded-[20px] bg-surface p-5 sm:p-6">
              <p className="flex flex-wrap justify-between gap-x-4 font-semibold"><span>Budget phone review</span><span>₹8,000 to ₹12,000</span></p>
              <dl className="mt-5 space-y-4 text-[15px]">
                {PLACES.map((p) => (
                  <div key={p.platform} className="grid grid-cols-[5rem_1fr_auto] items-center gap-4">
                    <dt>{p.platform}</dt>
                    <dd aria-hidden="true" className="flex gap-1.5">
                      {Array.from({ length: p.total }, (_, i) => <span key={i} className={cn("h-3.5 flex-1 rounded-[5px]", i < p.filled ? "bg-ink" : "bg-line")} />)}
                    </dd>
                    <dd>{p.filled} of {p.total} filled</dd>
                  </div>
                ))}
              </dl>
            </div>
          </article>

          <article className="light-scope flex flex-col gap-8 rounded-[1.75rem] bg-accent p-6 sm:p-10">
            <div className="text-white">
              <h3 className={H3}>Invite them yourself</h3>
              <p className="mt-2.5 max-w-[40ch]">Search by niche, platform, country and rating. Then send the creators you like an offer with a fee.</p>
            </div>
            <div className="mt-auto rounded-[20px] bg-surface p-5 sm:p-6">
              <p className="text-sm text-muted">Invitation to Meera</p>
              <p className="mt-1 font-display text-[2.1rem] font-semibold leading-tight tracking-[-0.03em]">₹4,000</p>
              <p className="text-[15px]">1 reel for the café opening weekend</p>
              <p className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-[15px] font-semibold"><Check aria-hidden="true" strokeWidth={3} className="size-5 text-accent" /> Meera accepted</p>
            </div>
          </article>
        </div>
      </section>

      <section id="steps" className="bg-band text-white">
        <div className={cn(WRAP, BAND)}>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
            <h2 className={cn(H2, "max-w-[44rem]")}>One campaign, from brief to payout</h2>
            <p className="max-w-[22rem] text-white/70">Pick a step to see what happens, and where your money is at that point.</p>
          </div>
          <CampaignSteps />
        </div>
      </section>

      <section className={cn(WRAP, BAND, "grid items-center gap-10 lg:grid-cols-2 lg:gap-24")}>
        <div>
          <h2 className={H2}>Post results come straight from the platform</h2>
          <p className="mt-5 max-w-[46ch] text-muted">Once you approve a piece, the creator links the live post. We check that it belongs to their connected account, then keep its numbers up to date for you. You never have to ask for screenshots.</p>
          <p className="mt-4 max-w-[46ch] text-muted">Depending on your plan, you also see trends over time and who the audience is.</p>
        </div>
        <div className="rounded-[1.75rem] bg-backdrop p-6 sm:p-10">
          <p className="flex justify-between gap-4 text-[15px]"><span className="font-semibold">Example skincare reel</span><span className="text-muted">Live on Instagram</span></p>
          <p className="mt-5 font-display text-[4rem] font-semibold leading-none tracking-[-0.05em] sm:text-[7rem]">48,210</p>
          <p className="text-muted">views</p>
          <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-ink/15 pt-5">
            {[["likes", "2,904"], ["comments", "186"], ["shares", "412"]].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-[22px] font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Pricing plans={plans} />
      <Questions title="Questions from brands" items={FAQS} />
      <Closing side="brand" title={`Your first ${FREE_CAMPAIGNS} campaigns are free to post`} cta="Post a campaign" href={SIGNUP} other={{ label: "Are you a creator? See the creators page", href: CREATORS_PATH }} />
      <Footer links={[{ href: "#steps", label: "How it works" }, { href: "#pricing", label: "Pricing" }, { href: CREATORS_PATH, label: "For creators" }]} />
    </div>
  );
}
