import { API_URL } from "./api";
import { bpsToPercent, formatPaise } from "./format";

/** The plan fields the public pages show. A limit of -1 means unlimited. */
export interface PublicPlan {
  code: string;
  name: string;
  isDefaultFree: boolean;
  monthlyPricePaise: number;
  annualPricePaise: number;
  trialDays: number;
  maxActiveCampaigns: number;
  maxCreatorsPerCampaign: number;
  maxPlatformsPerCampaign: number;
  monthlyInviteLimit: number;
  allowPrivateCampaigns: boolean;
  allowedUsageRights: string[];
  analyticsLevel: string;
  commissionBps: number;
  /** Campaigns the free plan may publish in total (set by the admin); null on paid plans. */
  freeCampaigns?: number | null;
}

/** The API's default free-campaign allowance, used only when the API cannot be reached. */
const DEFAULT_FREE_CAMPAIGNS = 2;

/** How many campaigns a brand may publish on the free plan, in total. */
export const freeCampaigns = (plans: PublicPlan[]) => plans.find((p) => p.isDefaultFree)?.freeCampaigns ?? DEFAULT_FREE_CAMPAIGNS;

/** The platform's standard commission: the rate of the free plan. */
export const standardCommission = (plans: PublicPlan[]) => plans.find((p) => p.isDefaultFree)?.commissionBps ?? 500;

const ADS = ["ORGANIC_ONLY", "PAID_ADS_30D", "PAID_ADS_90D"];
const ALL_RIGHTS = [...ADS, "PERPETUAL_WORLDWIDE", "CUSTOM"];

/** Shown only when the API cannot be reached. Same values as DEFAULT_PLANS in the API. */
const FALLBACK: PublicPlan[] = [
  { code: "starter", name: "Starter", isDefaultFree: true, monthlyPricePaise: 0, annualPricePaise: 0, trialDays: 0, maxActiveCampaigns: 1, maxCreatorsPerCampaign: 3, maxPlatformsPerCampaign: 1, monthlyInviteLimit: 5, allowPrivateCampaigns: false, allowedUsageRights: ["ORGANIC_ONLY"], analyticsLevel: "BASIC", commissionBps: 500 },
  { code: "growth", name: "Growth", isDefaultFree: false, monthlyPricePaise: 299_900, annualPricePaise: 2_999_000, trialDays: 7, maxActiveCampaigns: 5, maxCreatorsPerCampaign: 15, maxPlatformsPerCampaign: 3, monthlyInviteLimit: 50, allowPrivateCampaigns: true, allowedUsageRights: ADS, analyticsLevel: "STANDARD", commissionBps: 500 },
  { code: "pro", name: "Pro", isDefaultFree: false, monthlyPricePaise: 999_900, annualPricePaise: 9_999_000, trialDays: 14, maxActiveCampaigns: 20, maxCreatorsPerCampaign: 50, maxPlatformsPerCampaign: -1, monthlyInviteLimit: 250, allowPrivateCampaigns: true, allowedUsageRights: ALL_RIGHTS, analyticsLevel: "ADVANCED", commissionBps: 300 },
  { code: "agency", name: "Agency", isDefaultFree: false, monthlyPricePaise: 2_499_900, annualPricePaise: 24_999_000, trialDays: 0, maxActiveCampaigns: -1, maxCreatorsPerCampaign: -1, maxPlatformsPerCampaign: -1, monthlyInviteLimit: -1, allowPrivateCampaigns: true, allowedUsageRights: ALL_RIGHTS, analyticsLevel: "WHITE_LABEL", commissionBps: 200 },
];

/** The live plan catalog, refreshed hourly, so prices changed in the admin panel show up here too. */
export async function getPublicPlans(): Promise<PublicPlan[]> {
  try {
    const res = await fetch(`${API_URL}/api/v1/plans`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return FALLBACK;
    const { data } = (await res.json()) as { data: { plans: PublicPlan[] } };
    return data.plans.length ? data.plans : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

export interface PlanColumn {
  code: string;
  name: string;
  monthly: string;
  yearly: string;
  trialDays: number;
  free: boolean;
  /** Free-campaign allowance; only meaningful when `free`. */
  freeCampaigns: number;
  /** One entry per PLAN_ROWS label. */
  cells: string[];
}

export const PLAN_ROWS = ["Campaigns", "Creators per campaign", "Platforms per campaign", "Invitations a month", "Invite-only campaigns", "Usage rights", "Post results", "Commission from payouts"];

const limit = (n: number) => (n < 0 ? "No limit" : String(n));
const rights = (list: string[]) => (list.includes("PERPETUAL_WORLDWIDE") ? "Perpetual, worldwide" : list.includes("PAID_ADS_90D") ? "Paid ads, 90 days" : list.includes("PAID_ADS_30D") ? "Paid ads, 30 days" : "Organic posts only");
const results = (level: string) => (level === "BASIC" ? "Totals" : level === "STANDARD" ? "Totals and trends" : "Totals, trends, audience");

export function planColumn(p: PublicPlan): PlanColumn {
  const base = { code: p.code, name: p.name, monthly: formatPaise(p.monthlyPricePaise), yearly: formatPaise(p.annualPricePaise), trialDays: p.trialDays, free: p.isDefaultFree, freeCampaigns: p.freeCampaigns ?? DEFAULT_FREE_CAMPAIGNS };
  const commission = bpsToPercent(p.commissionBps);
  // A free brand gets every feature; only the number of campaigns is limited (buildFreeTrialEntitlements in the API).
  if (p.isDefaultFree) return { ...base, cells: [`${base.freeCampaigns} in total`, "No limit", "No limit", "No limit", "Yes", "Perpetual, worldwide", "Totals, trends, audience", commission] };
  return {
    ...base,
    cells: [
      p.maxActiveCampaigns < 0 ? "No limit" : `${p.maxActiveCampaigns} live at once`,
      limit(p.maxCreatorsPerCampaign),
      limit(p.maxPlatformsPerCampaign),
      limit(p.monthlyInviteLimit),
      p.allowPrivateCampaigns ? "Yes" : "No",
      rights(p.allowedUsageRights),
      results(p.analyticsLevel),
      commission,
    ],
  };
}
