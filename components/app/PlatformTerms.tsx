import type { PlatformTerms } from "@/lib/types";

/** The wording of a party's agreement with ChooseYourCreator. */
export function PlatformTermsText({ terms }: { terms: PlatformTerms }) {
  return (
    <div className="space-y-2 rounded-lg border border-line bg-wash p-3 text-sm">
      <p className="font-medium">{terms.title}</p>
      <p className="whitespace-pre-wrap break-words text-muted">{terms.body}</p>
    </div>
  );
}
