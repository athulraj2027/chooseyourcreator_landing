import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/format";

/** Building blocks shared by the two public pages: brands at `/`, creators at `/for-creators`. */

export const BRANDS_PATH = "/";
export const CREATORS_PATH = "/for-creators";

export const WRAP = "mx-auto w-full max-w-[1288px] px-5 sm:px-8 lg:px-12";
export const BAND = "py-16 sm:py-24 lg:py-28";
export const H1 = "font-display text-[2.75rem] font-semibold leading-[0.98] tracking-[-0.045em] text-balance sm:text-[7.4vw] xl:text-[6.5rem]";
export const H2 = "font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.035em] text-balance sm:text-5xl lg:text-[4rem]";
export const H3 = "font-display text-2xl font-semibold leading-tight tracking-[-0.025em]";

const CTA = "inline-flex min-h-[54px] items-center justify-center rounded-full px-7 text-[17px] font-medium transition-[background-color,color,scale] active:scale-[0.97] focus-visible:outline-3 focus-visible:outline-offset-3";
const CTA_TONES = {
  ink: "bg-ink text-on-ink hover:bg-accent hover:text-white focus-visible:outline-pop",
  white: "bg-white text-black hover:bg-white/85 focus-visible:outline-white",
};

/** A headline as separate words so each can rise into place (see `Motion`). Pass `\u00a0` to keep two words together. */
export function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom">
            <span data-word className="inline-block">{word}</span>
          </span>
        </Fragment>
      ))}
    </>
  );
}

export function Cta({ href, tone, className, children }: { href: string; tone: keyof typeof CTA_TONES; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={cn(CTA, CTA_TONES[tone], className)}>{children}</Link>;
}

export function Logo({ href, white, nameClass }: { href: string; /** For violet backgrounds, in both themes. */ white?: boolean; nameClass?: string | undefined }) {
  return (
    <Link href={href} aria-label="ChooseYourCreator home" className="flex min-h-11 shrink-0 items-center gap-2.5 font-display text-lg font-semibold tracking-tight">
      {!white && <Image src="/logo.png" alt="" width={42} height={41} className="dark:hidden" />}
      <Image src="/landing/pair-white.png" alt="" width={42} height={41} className={white ? undefined : "hidden dark:block"} />
      <span className={nameClass}>ChooseYourCreator</span>
    </Link>
  );
}

/** The two crayon characters from the logo. The creator has the camera, the brand has the red tie. */
export function Figure({ who, ink, alt, className }: { who: "creator" | "brand"; ink: "auto" | "white"; alt: string; className?: string }) {
  const size = who === "creator" ? { width: 452, height: 768 } : { width: 462, height: 774 };
  if (ink === "white") return <Image src={`/landing/${who}-white.png`} alt={alt} {...size} sizes="250px" className={cn("h-auto", className)} />;
  return (
    <>
      <Image src={`/landing/${who}-ink.png`} alt={alt} {...size} sizes="250px" className={cn("h-auto dark:hidden", className)} />
      <Image src={`/landing/${who}-white.png`} alt={alt} {...size} sizes="250px" className={cn("hidden h-auto dark:block", className)} />
    </>
  );
}

export function Questions({ title, items }: { title: string; items: readonly (readonly [string, string])[] }) {
  return (
    <section id="questions" className={cn(WRAP, BAND, "grid scroll-mt-4 gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-24")}>
      <h2 data-reveal className={H2}>{title}</h2>
      <div data-reveal className="border-t border-ink">
        {items.map(([question, answer], i) => (
          <details key={question} open={i === 0} className="group border-b border-line">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 py-5 text-lg font-medium leading-snug [&::-webkit-details-marker]:hidden">
              {question}
              <Plus aria-hidden="true" className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" />
            </summary>
            <p className="max-w-[62ch] pb-6 pr-11 text-muted">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Closing({ side, title, cta, href, other }: { side: "brand" | "creator"; title: string; cta: string; href: string; other: { label: string; href: string } }) {
  return (
    <section className={cn(WRAP, "pb-6 sm:pb-10")}>
      <div data-reveal className={cn("flex flex-wrap items-end justify-between gap-x-8 rounded-[2rem] px-6 pt-8 text-white sm:px-12 sm:pt-14 lg:px-[4.5rem] lg:pt-[4.5rem]", side === "brand" ? "bg-band" : "bg-pop")}>
        <div className="min-w-0 flex-[1_1_300px] pb-8 sm:pb-14 lg:pb-[4.5rem]">
          <h2 className="font-display text-[2.4rem] font-semibold leading-none tracking-[-0.04em] text-balance sm:text-6xl lg:text-[4.75rem]">{title}</h2>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Cta href={href} tone="white" className="max-sm:w-full">{cta}</Cta>
            <Link href={other.href} className="inline-flex min-h-11 items-center underline underline-offset-[5px] hover:no-underline">{other.label}</Link>
          </div>
        </div>
        <Image src="/landing/pair-white.png" alt="Crayon drawing of a creator and a brand shaking hands" width={800} height={774} sizes="380px" className="mx-auto -mb-0.5 h-auto w-full max-w-[380px]" />
      </div>
    </section>
  );
}

export function Footer({ links }: { links: { href: string; label: string }[] }) {
  return (
    <footer className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-8 gap-y-2 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-3 text-[15px] text-muted")}>
      <p>© {new Date().getFullYear()} ChooseYourCreator</p>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 text-ink">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center hover:underline">{link.label}</Link>
        ))}
        <ThemeToggle className="-ml-2 size-11 sm:hidden" />
      </nav>
    </footer>
  );
}
