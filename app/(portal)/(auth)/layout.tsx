"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthHeader } from "@/components/AuthHeader";
import { useAuth } from "@/lib/auth";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
  }, [status, router]);

  return (
    <div className="relative flex min-h-svh flex-col">
      <div aria-hidden="true" className="dots pointer-events-none absolute inset-0 -z-0 opacity-70" />
      <AuthHeader link={pathname === "/signup" ? { href: "/login", label: "Log in" } : { href: "/signup", label: "Sign up" }} />
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pb-16 pt-24 sm:items-center sm:pt-16">{children}</main>
    </div>
  );
}
