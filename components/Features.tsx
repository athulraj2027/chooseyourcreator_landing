import { Scene3D } from "./Scene3D";
import type { SceneKind } from "@/lib/scene-art";

type Tone = "dark" | "light";

const FEATURES: { scene: SceneKind; title: string; text: string; chips: string[]; wide: boolean; tone: Tone }[] = [
  {
    scene: "campaigns",
    title: "Campaigns, public or private",
    text: "Open a campaign to applications, or keep it invite-only. Set how many creators you need per platform.",
    chips: ["Instagram", "YouTube", "Facebook"],
    wide: true,
    tone: "dark",
  },
  {
    scene: "agreement",
    title: "Agreements without the back-and-forth",
    text: "Terms are generated when a creator is confirmed. Edit, agree and sign in the app.",
    chips: ["Deliverables", "Usage rights", "Deadlines"],
    wide: false,
    tone: "light",
  },
  {
    scene: "deliverables",
    title: "Deliverables you can track",
    text: "Every draft, revision round and approval in order. No more hunting for the latest file.",
    chips: ["Drafts", "Revisions", "Approval"],
    wide: false,
    tone: "light",
  },
  {
    scene: "chat",
    title: "Chat tied to the deal",
    text: "Talk as soon as someone applies or is invited. Your work conversations stay out of your personal DMs.",
    chips: ["Text", "Voice notes", "Files"],
    wide: true,
    tone: "dark",
  },
  {
    scene: "reviews",
    title: "Fair, two-way reviews",
    text: "Reviews stay hidden until both sides submit or the review window closes, so nobody rates in retaliation.",
    chips: ["Ratings", "Would work again"],
    wide: true,
    tone: "light",
  },
  {
    scene: "discovery",
    title: "Creator discovery",
    text: "Search by niche, platform, country and rating instead of scrolling hashtags.",
    chips: ["Niche", "Platform", "Top rated"],
    wide: false,
    tone: "light",
  },
];

const TONES: Record<Tone, { card: string; frame: string; text: string; chip: string }> = {
  dark: { card: "light-scope border-ink text-white bg-ink dark:border-white/15 dark:bg-[#1c1c22]", frame: "bg-white/[0.07]", text: "text-white/75", chip: "bg-white/10" },
  light: { card: "border-ink/15 bg-surface", frame: "bg-wash", text: "text-muted", chip: "bg-wash" },
};

export function Features() {
  return (
    <section id="features" className="shell scroll-mt-16">
      <div data-reveal className="px-5 pb-12 pt-20 text-center">
        <p className="mb-3 font-hand text-3xl font-bold text-accent">Features</p>
        <h2 className="h-display mx-auto max-w-3xl text-4xl leading-[1.05] sm:text-6xl">
          Everything the deal needs, in <span className="mark">one place</span>
        </h2>
      </div>
      <div data-stagger className="mx-5 grid gap-4 sm:mx-8 sm:grid-cols-2 sm:gap-5 sm:p-5 lg:grid-cols-3">
        {FEATURES.map((feature) => {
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
