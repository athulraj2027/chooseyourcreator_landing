import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/format";

/** Pieces shared by the two landing pages (brands at `/`, creators at `/for-creators`) and the sign-in pages. */

export type LandingSide = "brand" | "creator";

export const BRANDS_PATH = "/";
export const CREATORS_PATH = "/for-creators";

/** Handwritten red line above a heading. */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 font-hand text-2xl font-bold text-accent">{children}</p>;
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
