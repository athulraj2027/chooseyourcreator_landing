import type { Metadata } from "next";
import { ViewTransition } from "react";
import { OpenCampaigns } from "@/components/landing/OpenCampaigns";
import { PayoutCalculator } from "@/components/landing/PayoutCalculator";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { BAND, BRANDS_PATH, Closing, Cta, Figure, Footer, H1, H2, H3, Questions, Words, WRAP } from "@/components/landing/parts";
import { Motion } from "@/components/motion/Motion";
import { bpsToPercent, cn } from "@/lib/format";
import { getPublicPlans } from "@/lib/public-plans";

const TITLE = "Paid brand deals for creators — ChooseYourCreator";
const DESCRIPTION = "Apply to brand campaigns with your own rate, sign a clear agreement, and start work once the brand has paid in.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
};

const SIGNUP = "/signup/creator";

const NAV = [
  { href: "#payout", label: "Your payout" },
  { href: "#steps", label: "How it works" },
];

const TERMS = [
  ["Fee", "₹6,000,", "paid in by the brand before you start"],
  ["You make", "1 reel, 2 stories", "for Instagram"],
  ["Deadline", "18 January", ""],
  ["Changes", "2 rounds", "of revisions included"],
  ["Usage rights", "Organic posts only,", "no paid ads"],
  ["If they go quiet", "Approved after 5 days", "without a reply"],
] as const;

// `paid` marks the two moments that involve money.
const STEPS = [
  { name: "Apply", text: "Send a short pitch with your rate, or accept an invitation from a brand." },
  { name: "Sign", text: "Check the terms, suggest edits, then sign with your DigiLocker account." },
  { name: "Brand pays in", text: "The fee is held and the agreement turns active. Now you can film.", paid: true },
  { name: "Deliver", text: "Upload drafts for approval. Each round of changes stays in one thread." },
  { name: "Get paid", text: "Once every piece is approved, your payout goes to your verified bank account.", paid: true },
];

const PLATFORM_NAMES: Record<string, string> = { YOUTUBE: "YouTube", INSTAGRAM: "Instagram", FACEBOOK: "Facebook" };

/** Names only the accounts creators can connect today (same setting as the app's social accounts page). */
function connectAnswer() {
  const enabled = (process.env.NEXT_PUBLIC_SOCIAL_PLATFORMS ?? "YOUTUBE").split(",").map((p) => PLATFORM_NAMES[p.trim().toUpperCase()]).filter((p) => p !== undefined);
  const list = new Intl.ListFormat("en-IN").format(enabled);
  const more = enabled.length < Object.keys(PLATFORM_NAMES).length ? " We are working on more." : "";
  return `You can connect ${list} now.${more} Brands see your follower count and engagement from the platform itself.`;
}

const ROW = "border-b border-line py-4";

export default async function CreatorsPage() {
  // The platform's standard commission: the rate of the free plan.
  const usual = (await getPublicPlans()).find((p) => p.isDefaultFree)?.commissionBps ?? 500;

  const faqs = [
    ["Do I need a big following?", "No. Creators of any size can sign up. A campaign may set its own minimum, and you see it before you apply."],
    ["Does it cost anything?", `Signing up and applying are free. A commission is taken from your payout when a paid campaign completes, usually ${bpsToPercent(usual)}.`],
    ["When do I get paid?", "When every piece in the agreement is approved, your payout goes to your verified bank account."],
    ["What if the brand keeps asking for changes?", "The agreement says how many revision rounds are included, which is two by default. If you can’t settle it, open a dispute and our team reviews it."],
    ["Which accounts can I connect?", connectAnswer()],
    ["Are all campaigns paid?", "No. Some brands offer a product instead. The campaign says so before you apply, and you choose which ones to take."],
  ] as const;

  return (
    <ViewTransition enter="vt-in" exit="vt-out" default="none">
    <Motion>
    <div className="text-[17px] leading-relaxed">
      <div className="bg-pop text-white">
        <SiteHeader side="creator" links={NAV} />
        <section className={cn(WRAP, "pb-12 pt-7 sm:pb-20 sm:pt-12")}>
          <h1 className={H1}>
            <Words text="Brand deals," /><br />
            <Words text="funded before you film." />
          </h1>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-6 sm:mt-9">
            <p data-hero className="max-w-[36rem] sm:text-lg lg:text-xl lg:leading-normal">
              Find campaigns for Instagram, YouTube and Facebook and apply with your own rate. On paid deals the brand pays in first, and the money is held while you work.
            </p>
            <div data-hero className="flex flex-wrap items-center gap-x-5 gap-y-3 max-sm:w-full">
              <p className="text-[15px]">Free to join and apply</p>
              <Cta href={SIGNUP} tone="white" className="max-sm:w-full">Create your profile</Cta>
            </div>
          </div>
          <div data-hero className="mt-7 flex flex-col lg:mt-10 lg:flex-row lg:items-end">
            <Figure who="creator" ink="white" alt="Crayon drawing of a creator with a camera around their neck" className="w-28 shrink-0 max-lg:-mb-[3px] max-lg:ml-5 lg:-mr-2.5 lg:w-[clamp(170px,17.4vw,250px)]" />
            <div className="min-w-0 lg:flex-1"><OpenCampaigns /></div>
          </div>
        </section>
      </div>

      <PayoutCalculator bps={usual} />

      <section className="bg-backdrop">
        <div className={cn(WRAP, BAND, "grid gap-9 lg:grid-cols-[1fr_1.5fr] lg:gap-24")}>
          <div data-reveal className="flex flex-col gap-8">
            <div>
              <h2 className={H2}>An agreement that settles the awkward parts</h2>
              <p className="mt-5 max-w-[40ch] text-muted">Read it before you say yes. You can suggest edits, and nothing starts until you and the brand have both signed with DigiLocker.</p>
            </div>
            <div className="mt-auto self-end max-lg:hidden"><Figure who="creator" ink="auto" alt="" className="w-[190px]" /></div>
          </div>
          <div data-reveal className="min-w-0 rounded-md bg-surface p-6 shadow-[0_30px_60px_-40px_rgb(0_0_0/0.4)] sm:p-12">
            <p className="font-display text-[26px] font-semibold leading-tight tracking-[-0.025em]">Summer skincare launch</p>
            <dl className="mt-5 border-t border-ink">
              {TERMS.map(([term, value, rest]) => (
                <div key={term} className="grid gap-x-6 border-b border-line py-3.5 sm:grid-cols-[8.5rem_1fr]">
                  <dt className="text-muted">{term}</dt>
                  <dd><strong className="font-semibold">{value}</strong> {rest}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 grid grid-cols-2 gap-6 text-sm">
              <div>
                <svg aria-hidden="true" viewBox="0 0 180 60" className="w-full max-w-[180px] text-pop" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M8 46C20 30 28 10 34 10c5 0 3 22 7 36M18 32c10-3 18-3 24-2M52 44c8 2 14-3 10-7s-12-6-8-11 10-2 12 1M74 12c-2 12-3 22-3 33 2-10 8-16 12-13s0 8 2 13M112 30c-8-5-17 4-13 12 4 6 13-2 14-12-1 8 0 14 5 14 10 0 20-12 52-10" /></svg>
                <p className="mt-1.5 border-t border-ink pt-2">Signed by the creator</p>
              </div>
              <div>
                <svg aria-hidden="true" viewBox="0 0 180 60" className="w-full max-w-[180px] text-accent" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 48C16 30 20 14 24 10c0 14 0 26-2 38M24 10c18-6 26 10 4 17 24-2 22 20-4 20M60 46c0-14 4-18 14-16M84 32c-8-2-14 6-11 12 5 4 12-4 12-12 0 6 0 14 6 13 6-2 6-14 14-14 6 1 0 13 6 13 14 0 22-14 56-12" /></svg>
                <p className="mt-1.5 border-t border-ink pt-2">Signed by the brand</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="steps" data-open className="bg-band text-white">
        <div className={cn(WRAP, BAND)}>
          <h2 data-reveal className={cn(H2, "max-w-[18ch]")}>From your application to your bank account</h2>
          <ol data-stagger className="mt-8 grid gap-1 sm:mt-14 sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((step) => (
              <li key={step.name} className={cn("rounded-[20px] px-5 pb-7 pt-6", step.paid ? "bg-pop" : "bg-white/8")}>
                <h3 className="font-display text-[23px] font-semibold leading-tight tracking-[-0.025em]">{step.name}</h3>
                <p className={cn("mt-2.5 text-base leading-normal", !step.paid && "text-white/75")}>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={cn(WRAP, BAND)}>
        <h2 data-reveal className={cn(H2, "max-w-[20ch]")}>What brands see, and what stays private</h2>
        <div data-stagger className="mt-8 grid gap-9 sm:mt-14 lg:grid-cols-[1.5fr_1fr] lg:gap-24">
          <div>
            <h3 className={cn(H3, "border-b-[3px] border-pop pb-3.5")}>Brands can see</h3>
            <ul className="font-display text-[21px] font-medium leading-tight tracking-[-0.025em] sm:text-[1.75rem]">
              <li className={ROW}>Followers and engagement from your accounts</li>
              <li className={ROW}>Your niches and platforms</li>
              <li className={ROW}>Reviews from brands you finished a deal with</li>
            </ul>
          </div>
          <div>
            <h3 className={cn(H3, "border-b-[3px] border-ink pb-3.5")}>Kept private</h3>
            <ul className="text-muted">
              <li className={ROW}>Your phone number and email</li>
              <li className={ROW}>Your bank details, which are stored encrypted</li>
              <li className={ROW}>Your address. A brand sees it only while you have an active agreement together, so it can send you a product.</li>
            </ul>
          </div>
        </div>
      </section>

      <Questions title="Questions from creators" items={faqs} />
      <Closing side="creator" title="Get your next brand deal in writing" cta="Create your profile" href={SIGNUP} other={{ label: "Hiring creators? See the brands page", href: BRANDS_PATH }} />
      <Footer links={[{ href: "#payout", label: "Your payout" }, { href: "#steps", label: "How it works" }, { href: BRANDS_PATH, label: "For brands" }]} />
    </div>
    </Motion>
    </ViewTransition>
  );
}
