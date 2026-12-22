"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { homePath } from "@/lib/side";

/** Signed-in people have no business here. The look comes from each page's AuthShell. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { status, role } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "authed") router.replace(homePath(role));
  }, [status, role, router]);

  return children;
}
