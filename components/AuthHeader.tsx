"use client";

import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

/** The landing page's floating island bar, for signup, login and verification: logo, theme and a switch link. */
export function AuthHeader({ link }: { link?: { href: string; label: string } }) {
  return (
    <header className="light-scope pointer-events-none fixed inset-x-0 top-2 z-20 flex justify-center px-3">
      <div className="island pointer-events-auto flex h-14 w-full max-w-[430px] items-center justify-between gap-3 rounded-full bg-ink p-2 text-white shadow-[0_18px_40px_-16px_rgb(0_0_0/0.55)] dark:bg-[#1c1c22] dark:ring-1 dark:ring-white/15">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-display font-semibold tracking-tight">
          {/* The logo is black line art, so it sits on a white disc. */}
          <span className="ml-1 grid size-8 place-items-center rounded-full bg-white">
            <Image src="/logo.png" alt="" width={25} height={24} priority />
          </span>
          <span className="max-[359px]:sr-only">ChooseYourCreator</span>
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {link && (
            <Link href={link.href} className="nav-link shrink-0 px-2 text-sm text-white/80 hover:text-white">
              {link.label}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
