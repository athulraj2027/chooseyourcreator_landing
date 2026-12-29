import { Scene3D } from "./Scene3D";
import type { SceneKind } from "@/lib/scene-art";
import type { LandingSide } from "./parts";

type Tone = "dark" | "light";

const FEATURES: Record<LandingSide, { scene: SceneKind; title: string; text: string; chips: string[]; wide: boolean; tone: Tone }[]> = {
  brand: [
    {
      scene: "campaigns",
      title: "Campaigns, public or private",
      text: "Open a campaign to applications, or keep it invite-only. Set how many creators you need per platform.",
      chips: ["Instagram", "YouTube", "Facebook"],
      wide: true,
      tone: "dark",
    },
    {
      scene: "discovery",
      title: "Creator discovery",
      text: "Search by niche, platform, country and rating instead of scrolling hashtags.",
      chips: ["Niche", "Platform", "Top rated"],
      wide: false,
      tone: "light",
    },
    {
      scene: "agreement",
      title: "Agreements without the back-and-forth",
      text: "Terms are drafted when you confirm a creator. Edit, agree and sign in the app.",
      chips: ["Deliverables", "Usage rights", "Deadlines"],
      wide: false,
      tone: "light",
    },
    {
      scene: "deliverables",
      title: "Pay for work you approve",
      text: "Your payment is held while the creator works. Approve each piece, ask for changes, or open a dispute and it stays frozen.",
      chips: ["Drafts", "Revisions", "Approval"],
      wide: true,
      tone: "dark",
    },
    {
      scene: "reviews",
      title: "Results and fair reviews",
      text: "Views, likes and comments come straight from the live post. Reviews stay hidden until both sides submit or the review window closes.",
      chips: ["Live results", "Two-way ratings"],
      wide: true,
      tone: "light",
    },
    {
      scene: "chat",
      title: "Chat tied to the deal",
      text: "Ask to chat once someone applies or is invited. Talk when it is approved, away from your personal DMs.",
      chips: ["Text", "Voice notes", "Files"],
      wide: false,
      tone: "light",
    },
  ],
  creator: [
    {
      scene: "campaigns",
      title: "Campaigns that fit you",
      text: "Browse open campaigns or receive private invites. You see the budget and what to make before you apply.",
      chips: ["Instagram", "YouTube", "Facebook"],
      wide: true,
      tone: "dark",
    },
    {
      scene: "discovery",
      title: "Brands can find you",
      text: "Show up when brands search by niche, platform, country and rating. Any following size.",
      chips: ["Niche", "Platform", "Top rated"],
      wide: false,
      tone: "light",
    },
    {
      scene: "agreement",
      title: "Agreements that protect you",
      text: "Fee, deadline, revision rounds and usage rights in one place. Suggest edits before you sign.",
      chips: ["Deliverables", "Usage rights", "Deadlines"],
      wide: false,
      tone: "light",
    },
    {
      scene: "deliverables",
      title: "Funded before you film",
      text: "On paid deals the brand pays in first and the money is held. If they go quiet on a draft, it is approved after the days you agreed.",
      chips: ["Drafts", "Revisions", "Payout"],
      wide: true,
      tone: "dark",
    },
    {
      scene: "reviews",
      title: "Reviews that travel with you",
      text: "Reviews stay hidden until both sides submit or the review window closes, so nobody rates in retaliation.",
      chips: ["Ratings", "Would work again"],
      wide: true,
      tone: "light",
    },
    {
      scene: "chat",
      title: "Chat tied to the deal",
      text: "Ask to chat once you apply or are invited. Talk when it is approved, away from your personal DMs.",
      chips: ["Text", "Voice notes", "Files"],
      wide: false,
      tone: "light",
    },
  ],
};

const TONES: Record<Tone, { card: string; frame: string; text: string; chip: string }> = {
  dark: { card: "light-scope border-ink text-white bg-ink dark:border-white/15 dark:bg-[#1c1c22]", frame: "bg-white/[0.07]", text: "text-white/75", chip: "bg-white/10" },
  light: { card: "border-ink/15 bg-surface", frame: "bg-wash", text: "text-muted", chip: "bg-wash" },
};

export function Features({ side }: { side: LandingSide }) {
  return (
    <section id="features" className="shell scroll-mt-16">
      <div data-reveal className="px-5 pb-12 pt-20 text-center">
        <p className="mb-3 font-hand text-3xl font-bold text-accent">Features</p>
        <h2 className="h-display mx-auto max-w-3xl text-4xl leading-[1.05] sm:text-6xl">
          Everything {side === "brand" ? "your campaign" : "the deal"} needs, in <span className="mark">one place</span>
        </h2>
      </div>
      <div data-stagger className="mx-5 grid gap-4 sm:mx-8 sm:grid-cols-2 sm:gap-5 sm:p-5 lg:grid-cols-3">
        {FEATURES[side].map((feature) => {
          const tone = TONES[feature.tone];
          return (
            <article
              key={feature.title}
              data-spot
              className={`spot group flex flex-col overflow-hidden rounded-[1.75rem] border p-3 shadow-[0_18px_40px_-24px_rgb(0_0_0/0.35),0_2px_10px_rgb(0_0_0/0.04)] ${tone.card} ${feature.wide ? "lg:col-span-2" : ""}`}
            >
              <div className={`h-32 shrink-0 overflow-hidden rounded-[1.25rem] ${tone.frame}`}>
                <Scene3D kind={feature.scene} dark={feature.tone === "dark"} />
              </div>
              <h3 className="h-display px-3 pt-5 text-xl sm:text-2xl">{feature.title}</h3>
              <p className={`mb-4 mt-2 max-w-md px-3 text-sm leading-6 ${tone.text}`}>{feature.text}</p>
              <ul className="mt-auto flex flex-wrap gap-2 px-3 pb-3">
                {feature.chips.map((chip) => (
                  <li key={chip} className={`rounded-full px-3 py-1.5 text-xs font-medium ${tone.chip}`}>{chip}</li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
