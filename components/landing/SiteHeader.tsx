import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/format";
import { BRANDS_PATH, CREATORS_PATH, Logo } from "./parts";
import { SideSwitch } from "./SideSwitch";

const OUTLINE = { brand: "border-ink/25 hover:bg-line", creator: "border-white hover:bg-white/15" } as const;

/** Top bar of both public pages. On phones it holds only the switch and Log in; the section links are in the footer. */
export function SiteHeader({ side, links }: { side: keyof typeof OUTLINE; links: { href: string; label: string }[] }) {
  return (
    <header className={cn("flex w-full items-center justify-between gap-2.5 px-5 py-4 sm:px-8 sm:py-5 lg:px-12")}>
      <Logo href={side === "brand" ? BRANDS_PATH : CREATORS_PATH} white={side === "creator"} nameClass="max-lg:hidden" />
      <div className="max-sm:hidden"><SideSwitch side={side} /></div>
      <div className="flex items-center gap-5 text-[15px] font-medium">
        {/* On phones the bar holds only a plain link to the other side's page. */}
        <Link href={side === "brand" ? CREATORS_PATH : BRANDS_PATH} className="inline-flex min-h-11 items-center sm:hidden">{side === "brand" ? "For creators" : "For brands"}</Link>
        {links.map((link) => (
          <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center underline-offset-[5px] hover:underline max-lg:hidden">{link.label}</a>
        ))}
        <ThemeToggle className="size-11 max-sm:hidden" />
        <Link href={`/login/${side}`} className={cn("inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 transition-colors max-sm:hidden", OUTLINE[side])}>Log in</Link>
      </div>
    </header>
  );
}
