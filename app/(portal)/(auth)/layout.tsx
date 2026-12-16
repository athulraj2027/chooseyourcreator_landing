"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/lib/auth";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
  }, [status, router]);

  return (
    <div className="relative flex min-h-svh flex-col">
      <div aria-hidden="true" className="dots pointer-events-none absolute inset-0 -z-0 opacity-70" />
      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
          <Image src="/logo.png" alt="" width={38} height={37} priority className="dark:rounded-full dark:bg-white dark:p-1" />
          ChooseYourCreator
        </Link>
        <ThemeToggle className="hover:bg-wash" />
      </header>
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:items-center sm:pt-0">{children}</main>
    </div>
  );
}
