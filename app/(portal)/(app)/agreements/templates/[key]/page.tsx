"use client";

import { use } from "react";
import { LegalText, Paper } from "@/components/app/LegalText";
import { Empty, LinkButton, PageHeader, QueryState } from "@/components/ui";
import { useApi } from "@/lib/query";
import type { AgreementTemplate } from "@/lib/types";

export default function AgreementTemplatePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = use(params);
  const query = useApi<{ templates: AgreementTemplate[] }>("/agreements/templates");
  return (
    <QueryState query={query}>
      {({ templates }) => {
        const t = templates.find((x) => x.key === key);
        if (!t) return <Empty title="There is no such template" />;
        return (
          <>
            <PageHeader title={t.title} subtitle={t.description} actions={<LinkButton href="/agreements/templates" variant="ghost">All templates</LinkButton>} />
            <Paper title={t.title} note={`Template ${t.version}`}>
              <LegalText body={t.body} />
            </Paper>
          </>
        );
      }}
    </QueryState>
  );
}
