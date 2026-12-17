import Link from "next/link";
import { cn } from "@/lib/format";
import { BRANDS_PATH, CREATORS_PATH } from "./parts";

const TONES = {
  brand: { track: "bg-line", on: "bg-ink text-on-ink", off: "hover:bg-surface" },
  creator: { track: "bg-pop-dark", on: "bg-white text-black", off: "hover:bg-white/15" },
} as const;

/** Brands / Creators switch: shows which side you are on and links to the other landing page. */
export function SideSwitch({ side }: { side: "brand" | "creator" }) {
  const tone = TONES[side];
  const items = [
    { id: "brand", href: BRANDS_PATH, label: "Brands" },
    { id: "creator", href: CREATORS_PATH, label: "Creators" },
  ] as const;
  return (
    <nav aria-label="Choose your side" className={cn("flex gap-1 rounded-full p-1 text-[15px] font-medium", tone.track)}>
      {items.map((item) => (
        <Link key={item.id} href={item.href} aria-current={item.id === side ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full px-3.5 transition-colors sm:px-5", item.id === side ? tone.on : tone.off)}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
