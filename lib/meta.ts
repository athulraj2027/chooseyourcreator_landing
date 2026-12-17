"use client";

import { useApi } from "./query";
import { humanize } from "./format";
import type { Meta, MetaOption } from "./types";

const NICHES = ["TECH", "SAAS", "ECOMMERCE", "BEAUTY", "FASHION", "FITNESS", "FOOD", "FINANCE", "GAMING", "TRAVEL", "EDUCATION", "LIFESTYLE", "ENTERTAINMENT", "HEALTHCARE", "PARENTING", "AUTOMOTIVE", "REAL_ESTATE", "OTHER"];

const toOptions = (values: string[]): MetaOption[] => values.map((value) => ({ value, label: humanize(value) }));

/** Used until `GET /meta` answers (or if it never does), so forms are never empty. */
const FALLBACK: Meta = {
  niches: toOptions(NICHES),
  platforms: [
    { value: "INSTAGRAM", label: "Instagram" },
    { value: "YOUTUBE", label: "YouTube" },
    { value: "FACEBOOK", label: "Facebook" },
  ],
  referralSources: [
    { value: "SOCIAL_MEDIA", label: "Social media" },
    { value: "SEARCH_ENGINE", label: "Search engine" },
    { value: "FRIEND_REFERRAL", label: "A friend" },
    { value: "OTHER", label: "Other" },
  ],
  genders: toOptions(["MALE", "FEMALE", "OTHER"]),
  // Stored as the label text: the API keeps the brand contact's role as free text.
  brandRoles: ["CEO / Founder", "Marketing manager", "Manager", "Other"].map((value) => ({ value, label: value })),
  brandAccountTypes: toOptions(["BRAND", "AGENCY"]),
  campaignCompensationTypes: toOptions(["FIXED", "RANGE", "BARTER", "HYBRID"]),
  agreementUsageRights: toOptions(["ORGANIC_ONLY", "PAID_ADS_30D", "PAID_ADS_90D", "PERPETUAL_WORLDWIDE", "CUSTOM"]),
  agreementPaymentSchedules: toOptions(["ON_COMPLETION", "SPLIT_50_50", "UPFRONT_100", "MILESTONE_BASED", "BARTER_ONLY"]),
  deliverableSubmissionTypes: toOptions(["DRAFT_FILE", "DRAFT_LINK", "LIVE_POST_URL"]),
  disputeReasons: toOptions(["DELIVERABLE_QUALITY", "MISSED_DEADLINE", "NON_PAYMENT", "SCOPE_CREEP", "UNRESPONSIVE_PARTY", "OTHER"]),
  reviewFlagReasons: toOptions(["SPAM", "ABUSIVE", "FAKE", "OTHER"]),
  ticketCategories: toOptions(["ACCOUNT", "PAYMENT", "PAYOUT", "CAMPAIGN", "AGREEMENT", "TECHNICAL", "OTHER"]),
  ticketPriorities: toOptions(["LOW", "MEDIUM", "HIGH"]),
};

export function useMeta() {
  const { data } = useApi<Meta>("/meta", undefined, { staleTime: 60 * 60 * 1000 });
  const meta: Meta = { ...FALLBACK, ...(data ?? {}) };
  return {
    meta,
    options: (group: string) => meta[group] ?? [],
    label: (group: string, value: string | null | undefined) => {
      if (!value) return "";
      return meta[group]?.find((o) => o.value === value)?.label ?? humanize(value);
    },
  };
}
