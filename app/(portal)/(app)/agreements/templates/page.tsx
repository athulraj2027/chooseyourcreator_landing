"use client";

import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import { PageHeader, QueryState } from "@/components/ui";
import { useApi } from "@/lib/query";
import type { AgreementTemplate } from "@/lib/types";

export default function AgreementTemplatesPage() {
  const query = useApi<{ templates: AgreementTemplate[] }>("/agreements/templates");
  return (
    <>
      <PageHeader title="Agreement templates" subtitle="Read the wording before you agree to anything. Marked blanks are filled in for each deal." />
      <QueryState query={query}>
        {({ templates }) => (
          <div className="grid gap-3 sm:grid-cols-2">
            {templates.map((t) => (
              <Link key={t.key} href={`/agreements/templates/${t.key}`} className="card flex items-center gap-3 p-4 hover:border-pop">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-pop-soft text-pop-dark dark:text-ink"><FileText className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium">{t.title}</span>
                  <span className="block text-sm text-muted">{t.description}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </QueryState>
    </>
  );
}
