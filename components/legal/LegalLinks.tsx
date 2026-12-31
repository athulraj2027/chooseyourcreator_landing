import Link from "next/link";

const LINKS = [
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
  ["/data-deletion", "Data deletion"],
] as const;

export function LegalLinks() {
  return (
    <nav aria-label="Legal" className="flex flex-wrap gap-x-5">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
          {label}
        </Link>
      ))}
    </nav>
  );
}
