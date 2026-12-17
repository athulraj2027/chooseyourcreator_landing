import { BRANDS_PATH, CREATORS_PATH, Figure, Logo } from "@/components/landing/parts";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/format";
import type { Side } from "@/lib/side";

/**
 * Frame of the signup, sign-in, password and phone pages, in the look of the side's own landing page:
 * creators get the violet panel on the left, brands the light gray one on the right.
 * Nothing here links to the other side: people reach each signup and sign-in from that side's landing page.
 * On phones the panel is a short band on top, and the character stands on the form sheet.
 */
export function AuthShell({ side, headline, text, children }: { side: Side; headline: string; text: string; children: React.ReactNode }) {
  const creator = side === "CREATOR";
  return (
    <div className={cn("flex min-h-svh flex-col lg:grid lg:grid-cols-2", creator ? "bg-pop" : "bg-backdrop")}>
      <div className={cn("flex flex-col px-5 pt-4 sm:px-8 lg:sticky lg:top-0 lg:h-svh lg:px-12 lg:pt-6", creator ? "text-white" : "lg:order-2")}>
        <header className="flex items-center justify-between gap-2.5">
          <Logo href={creator ? CREATORS_PATH : BRANDS_PATH} white={creator} />
          <ThemeToggle className="size-11" />
        </header>
        <div className="mt-5 flex flex-1 items-end justify-between gap-5 lg:mt-12 lg:flex-col lg:items-stretch">
          <div className="min-w-0 self-center pb-5 lg:self-start lg:pb-0">
            <p className="font-display text-2xl font-semibold leading-[1.05] tracking-[-0.035em] text-balance sm:text-4xl lg:text-[clamp(2.75rem,4.4vw,4.5rem)]">{headline}</p>
            <p className={cn("mt-2 text-[15px] lg:mt-5 lg:text-lg", !creator && "text-muted")}>{text}</p>
          </div>
          <Figure who={creator ? "creator" : "brand"} ink={creator ? "white" : "auto"} alt="" className={cn("-mb-0.5 w-20 shrink-0 sm:w-24 lg:h-[46svh] lg:w-auto", creator ? "lg:self-start" : "lg:self-end")} />
        </div>
      </div>
      <main className={cn("flex flex-1 items-start justify-center bg-paper px-5 pb-[calc(3rem+env(safe-area-inset-bottom))] pt-8 max-lg:rounded-t-[1.75rem] sm:px-8 lg:items-center lg:py-12 max-sm:[&_input]:min-h-11 max-sm:[&_input]:text-base max-sm:[&_textarea]:text-base", creator && "creator-scope")}>
        {children}
      </main>
    </div>
  );
}
