"use client";

import Image from "next/image";
import { needsVerification } from "@/lib/verification";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  Building2,
  ArrowLeft,
  ChevronDown,
  CreditCard,
  FileSignature,
  Gift,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Share2,
  ShieldAlert,
  Star,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar, Button, ConfirmModal, PageSkeleton, Skeleton } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/query";
import { cn } from "@/lib/format";
import type { Role } from "@/lib/types";

/** A section of a page, reached through `?tab=<tab>`; the first one is the default. */
type NavChild = { tab: string; label: string; badge?: string };
type NavSection = { title?: string; items: NavItem[] };
type NavItem = { href: string; label: string; icon: LucideIcon; children?: NavChild[]; /** Key into the counts: a red number on the row when there is something waiting. */ badge?: string };

const SETTINGS_BASE: NavChild[] = [{ tab: "profile", label: "Profile" }];
const SETTINGS_CREATOR: NavChild[] = [
  ...SETTINGS_BASE,
  { tab: "digilocker", label: "DigiLocker" },
  { tab: "addresses", label: "Addresses" },
  { tab: "verify", label: "Verification" },
  { tab: "security", label: "Security" },
];
const SETTINGS_BRAND: NavChild[] = [
  ...SETTINGS_BASE,
  { tab: "digilocker", label: "DigiLocker" },
  { tab: "verify", label: "Verification" },
  { tab: "security", label: "Security" },
];
const REVIEW_TABS: NavChild[] = [
  { tab: "pending", label: "To write", badge: "reviews" },
  { tab: "received", label: "Received" },
  { tab: "given", label: "Given" },
];

const CREATOR_NAV: NavSection[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Work",
    items: [
      { href: "/campaigns", label: "Find campaigns", icon: Search },
      { href: "/applications", label: "Applications", icon: Megaphone, badge: "invitations", children: [{ tab: "applications", label: "My applications" }, { tab: "invitations", label: "Invitations", badge: "invitations" }] },
      { href: "/agreements", label: "Agreements", icon: FileSignature },
      { href: "/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
    ],
  },
  {
    title: "Community",
    items: [
      { href: "/brands", label: "Brands", icon: Building2 },
      { href: "/following", label: "Following", icon: Heart, children: [{ tab: "feed", label: "Feed" }, { tab: "following", label: "Brands I follow" }, { tab: "suggestions", label: "Suggestions" }] },
      { href: "/reviews", label: "Reviews", icon: Star, badge: "reviews", children: REVIEW_TABS },
    ],
  },
  {
    title: "Growth",
    items: [
      { href: "/social", label: "Social accounts", icon: Share2 },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/earnings", label: "Earnings", icon: Wallet },
      { href: "/referrals", label: "Refer & earn", icon: Gift },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/support", label: "Support", icon: LifeBuoy },
      { href: "/settings", label: "Settings", icon: Settings, children: SETTINGS_CREATOR },
    ],
  },
];

const BRAND_NAV: NavSection[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Work",
    items: [
      { href: "/campaigns", label: "Campaigns", icon: Megaphone },
      { href: "/creators", label: "Find creators", icon: Search },
      { href: "/agreements", label: "Agreements", icon: FileSignature },
      { href: "/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
    ],
  },
  {
    title: "Community",
    items: [
      { href: "/followers", label: "Followers", icon: Users },
      { href: "/reviews", label: "Reviews", icon: Star, badge: "reviews", children: REVIEW_TABS },
    ],
  },
  { title: "Growth", items: [{ href: "/analytics", label: "Analytics", icon: BarChart3 }] },
  {
    title: "Account",
    items: [
      { href: "/billing", label: "Plan & billing", icon: CreditCard },
      { href: "/support", label: "Support", icon: LifeBuoy },
      { href: "/settings", label: "Settings", icon: Settings, children: SETTINGS_BRAND },
    ],
  },
];

function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 font-display text-[17px] font-semibold tracking-tight">
      <Image src="/logo.png" alt="" width={34} height={33} className="dark:rounded-full dark:bg-white dark:p-1" />
      ChooseYourCreator
    </Link>
  );
}

function NavLinks({ sections, counts, onNavigate }: { sections: NavSection[]; counts: Record<string, number>; onNavigate?: () => void }) {
  const pathname = usePathname();
  const currentTab = useSearchParams().get("tab");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  return (
    <nav className="flex flex-col gap-4">
      {sections.map((section, i) => (
        <div key={section.title ?? i} className="flex flex-col gap-0.5">
          {section.title && (
            <div className="flex items-center gap-2 px-3 pb-1 pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted/80">{section.title}</p>
              <span aria-hidden className="h-px flex-1 bg-line" />
            </div>
          )}
      {section.items.map(({ href, label, icon: Icon, children, badge }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const rowCount = badge ? counts[badge] ?? 0 : 0;
        const dot = rowCount > 0 && <span aria-label={`${rowCount} waiting`} className="ml-auto grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold leading-5 text-white">{rowCount > 99 ? "99+" : rowCount}</span>;
        const rowClass = cn(
          "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          active && !children ? "bg-ink text-on-ink" : active ? "text-ink" : "text-muted hover:bg-wash hover:text-ink",
        );
        if (!children) {
          return (
            <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={rowClass}>
              <Icon className="size-4 shrink-0" />
              {label}
              {dot}
            </Link>
          );
        }
        const open = expanded[href] ?? active;
        // Only the page being shown highlights a sub-option; with no valid ?tab= that page shows the first one.
        const activeTab = !active ? null : children.some((c) => c.tab === currentTab) ? currentTab : children[0]!.tab;
        return (
          <div key={href}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setExpanded((e) => ({ ...e, [href]: !open }))}
              className={cn(rowClass, "w-full cursor-pointer text-left", active && "bg-wash")}
            >
              <Icon className="size-4 shrink-0" />
              <span className="flex-1">{label}</span>
              {!open && dot}
              <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
            </button>
            {open && (
              <div className="ml-5 mt-0.5 flex flex-col gap-0.5 border-l border-line pl-2">
                {children.map((c) => {
                  const here = activeTab === c.tab;
                  const n = c.badge ? counts[c.badge] ?? 0 : 0;
                  return (
                    <Link
                      key={c.tab}
                      href={`${href}?tab=${c.tab}`}
                      onClick={onNavigate}
                      aria-current={here ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors",
                        here ? "bg-ink font-medium text-on-ink" : "text-muted hover:bg-wash hover:text-ink",
                      )}
                    >
                      <span className="flex-1">{c.label}</span>
                      {n > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold leading-4 text-white">{n}</span>}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, role, user, name, creator, brand, logout, retry } = useAuth();
  const router = useRouter();
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  const unread = useApi<{ unreadCount: number }>("/notifications/unread-count", undefined, { enabled: status === "authed", refetchInterval: 60_000 });

  const creatorRole = role === "CREATOR";
  const pendingInvites = useApi<{ pagination: { total: number } }>("/campaigns/invitations/mine", { status: "PENDING", limit: 1 }, { enabled: status === "authed" && creatorRole, refetchInterval: 60_000 });
  const pendingReviews = useApi<{ pagination: { total: number } }>("/reviews/pending", { limit: 1 }, { enabled: status === "authed", refetchInterval: 60_000 });
  const chats = useApi<{ items: { unreadCount: number }[] }>("/chat/conversations", { limit: 50 }, { enabled: status === "authed", refetchInterval: 60_000 });
  const counts: Record<string, number> = { invitations: pendingInvites.data?.pagination.total ?? 0, reviews: pendingReviews.data?.pagination.total ?? 0, messages: (chats.data?.items ?? []).reduce((n, c) => n + (c.unreadCount > 0 ? c.unreadCount : 0), 0) };

  useEffect(() => {
    if (status === "anon") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    if (status === "authed" && needsVerification(user)) router.replace("/verify");
  }, [status, user, router, pathname]);

  useEffect(() => setDrawer(false), [pathname]);

  if (status === "error") {
    return (
      <div className="grid min-h-svh place-items-center px-6 text-center">
        <div>
          <p className="font-medium">We can't reach the server</p>
          <p className="mt-1 text-sm text-muted">Check your connection, then try again.</p>
          <Button className="mt-4" onClick={retry}>
            Try again
          </Button>
        </div>
      </div>
    );
  }
  if (status !== "authed" || !role || needsVerification(user)) {
    return (
      <div className="min-h-svh lg:grid lg:grid-cols-[15rem_1fr]">
        <aside className="hidden h-svh flex-col gap-3 border-r border-line bg-canvas p-4 lg:flex">
          <Skeleton className="mb-3 h-8 w-40" />
          {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9 w-full" />)}
        </aside>
        <div className="min-w-0">
          <div className="h-14 border-b border-line" />
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8"><PageSkeleton /></div>
        </div>
      </div>
    );
  }

  const sections = role === "BRAND" ? BRAND_NAV : CREATOR_NAV;
  const avatar = creator?.avatarUrl ?? brand?.logoUrl ?? null;
  const unverified = user && !user.phoneVerifiedAt;
  const unreadCount = unread.data?.unreadCount ?? 0;

  const account = (
    <div className="border-t border-line pt-3">
      <Link href="/settings" className="flex items-center gap-3 rounded-lg p-2 hover:bg-wash">
        <Avatar name={name} src={avatar} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span className="block truncate text-xs text-muted">{role === "BRAND" ? "Brand" : "Creator"}{(creator?.handle ?? brand?.handle) ? ` · @${creator?.handle ?? brand?.handle}` : ""}</span>
        </span>
        <Settings className="size-4 text-muted" />
      </Link>
      <button type="button" onClick={() => setConfirmOut(true)} className="mt-1 flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-wash hover:text-ink">
        <LogOut className="size-4" />
        Sign out
      </button>
    </div>
  );

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="sticky top-0 hidden h-svh flex-col gap-5 border-r border-line bg-canvas p-4 lg:flex">
        <Logo />
        <div className="no-scrollbar -mx-1 flex-1 overflow-y-auto px-1">
          <Suspense><NavLinks sections={sections} counts={counts} /></Suspense>
        </div>
        {account}
      </aside>

      <div className="min-w-0 bg-backdrop">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-backdrop/85 px-4 backdrop-blur-md sm:px-6">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-wash lg:hidden">
            <Menu className="size-5" />
          </button>
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle className="hover:bg-wash" />
            <Link href="/notifications" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} className="relative grid size-10 place-items-center rounded-full hover:bg-wash">
              <Bell className="size-[18px]" />
              {unreadCount > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </Link>
            <Link href="/settings" aria-label="Settings" className="ml-1">
              <Avatar name={name} src={avatar} size={32} />
            </Link>
          </div>
        </header>

        {unverified && (
          <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs sm:px-6">
            <ShieldAlert className="size-4 shrink-0 text-amber-600" />
            <span>Verify your email or phone to secure your account and unlock everything.</span>
            <Link href="/settings?tab=verify" className="ml-auto shrink-0 font-semibold underline">
              Verify
            </Link>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {pathname !== "/dashboard" && (
            <button
              type="button"
              onClick={() => (window.history.length > 1 ? router.back() : router.push("/dashboard"))}
              className="-ml-2 mb-3 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted hover:bg-wash hover:text-ink"
            >
              <ArrowLeft className="size-4" /> Back
            </button>
          )}
          <Suspense fallback={<PageSkeleton />}><PageTransition>{children}</PageTransition></Suspense>
        </main>
      </div>

      <div className={cn("fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden", !drawer && "invisible")} aria-hidden={!drawer}>
        <div onClick={() => setDrawer(false)} className={cn("absolute inset-0 bg-black/50 transition-opacity duration-300 ease-out motion-reduce:transition-none", drawer ? "opacity-100" : "opacity-0")} />
        <div className={cn("absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-5 bg-canvas p-4 shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none", drawer ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex items-center justify-between">
            <Logo />
            <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-wash">
              <X className="size-4" />
            </button>
          </div>
          <div className="no-scrollbar flex-1 overflow-y-auto">
            <Suspense><NavLinks sections={sections} counts={counts} onNavigate={() => setDrawer(false)} /></Suspense>
          </div>
          {account}
        </div>
      </div>

      <ConfirmModal
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title="Sign out?"
        text="You'll need to sign in again to see your dashboard, messages and agreements."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={() => {
          setSigningOut(true);
          void logout().then(() => router.replace("/login"));
        }}
      />
    </div>
  );
}

/** Fades and slides the page in whenever the route or its ?tab= section changes, so navigation doesn't snap. */
function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab") ?? "";
  return (
    <div key={`${pathname}?${tab}`} className="page-in">
      {children}
    </div>
  );
}

/** Wrap a page only one role can use. */
export function RoleGate({ role, children }: { role: Role; children: React.ReactNode }) {
  const { role: current } = useAuth();
  if (current !== role) {
    return (
      <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
        <p className="font-medium">This page is for {role === "BRAND" ? "brands" : "creators"}</p>
        <Link href="/dashboard" className="btn-ghost mt-4">
          Back to dashboard
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
