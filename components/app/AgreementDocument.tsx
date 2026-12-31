"use client";

import { LegalText, Paper } from "@/components/app/LegalText";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/query";
import type { AgreementDetail, PlatformTerms } from "@/lib/types";

/** The deal's agreement as sheets of paper: the filled wording, the signatures, then the platform agreement. */
export function AgreementDocument({ a, viewer }: { a: AgreementDetail; viewer: "BRAND" | "CREATOR" }) {
  const own = a.platformAgreements?.[0];
  const mySigned = viewer === "BRAND" ? a.brandSignedAt : a.creatorSignedAt;
  // Agreements made before drafts have none stored until the party signs, so show the current wording.
  const current = useApi<{ terms: PlatformTerms }>("/agreements/platform-terms", undefined, { enabled: !own && !mySigned });
  const platform = own ?? current.data?.terms;

  return (
    <div className="space-y-4">
      <Paper title={a.document.title} note={`${a.agreementNumber}${a.status === "DRAFT" ? " · Draft" : ""}`}>
        <LegalText body={a.document.body} />
        <section className="mt-10 border-t-2 border-ink pt-4">
          <h3 className="font-semibold">Signatures</h3>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {(["BRAND", "CREATOR"] as const).map((role) => {
              const s = a.signatures.find((x) => x.signerRole === role);
              const party = role === "BRAND" ? a.brand.companyName : a.creator.displayName;
              return (
                <div key={role}>
                  <p className="min-h-9 border-b border-ink pb-1 font-hand text-2xl leading-none">{s?.legalName ?? ""}</p>
                  <p className="mt-1 text-xs font-medium">{role === "BRAND" ? "Brand" : "Creator"}: {party}</p>
                  <p className="text-xs text-muted">{s ? `Signed with DigiLocker on ${formatDate(s.signedAt)}` : "Not signed yet"}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] text-muted">Version {a.termsVersion} · Fingerprint {a.termsHash.slice(0, 16)}</p>
        </section>
      </Paper>

      {platform && (
        <Paper title={platform.title} note={platform.acceptedAt ? `Signed by you on ${formatDate(platform.acceptedAt)}` : "You sign this when you sign the agreement above"}>
          <LegalText body={platform.body} />
        </Paper>
      )}
    </div>
  );
}
