import Link from "next/link";
import { BRANDS_PATH, Logo } from "@/components/landing/parts";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LegalLinks } from "./LegalLinks";

/** Set this to the address people should write to about their data. Without it the pages point to in-app support. */
const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

export function Contact() {
  return SUPPORT_EMAIL ? (
    <>
      email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
    </>
  ) : (
    <>
      sign in and raise a ticket under <Link href="/support">Support</Link>
    </>
  );
}

/** Frame of the public legal pages. No sign-in needed: Meta and Google reviewers open these directly. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="shell flex min-h-svh flex-col px-5 pb-[env(safe-area-inset-bottom)] sm:px-8">
      <header className="flex items-center justify-between gap-2.5 py-4">
        <Logo href={BRANDS_PATH} nameClass="max-[360px]:hidden" />
        <ThemeToggle className="size-11" />
      </header>
      <main className="flex-1 py-6">
        <h1 className="h-display text-3xl sm:text-5xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
        <div className="mt-8 max-w-[72ch] break-words text-[15px] leading-7 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <footer className="border-t border-line py-4 text-sm text-muted">
        <LegalLinks />
      </footer>
    </div>
  );
}
