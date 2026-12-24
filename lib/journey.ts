// The shape of GET /campaigns/:id/journey.

export type StepState = "done" | "current" | "pending" | "failed" | "warning";
export type Step = { key: string; state: StepState; at?: string | null; note?: string | null };

export type JourneyItem = {
  creator: { id: string; displayName: string; handle: string };
  platform: string;
  origin: "APPLICATION" | "INVITATION";
  applicationId?: string | null;
  applicationStatus?: string | null;
  agreementId?: string | null;
  outcome: "ACTIVE" | "COMPLETED" | "STOPPED" | "DISPUTED";
  steps: Step[];
};

export type Journey = {
  campaign: { id: string; title: string; status: string; totalCreatorsNeeded: number };
  totals: { key: string; count: number }[];
  items: JourneyItem[];
  pagination: { page: number; totalPages: number; total: number };
};

const LABELS: Record<string, string> = {
  invited: "Invited",
  applied: "Applied",
  decision: "Approved",
  accepted: "Accepted",
  agreement: "Agreement",
  creatorSigned: "Creator signed",
  brandSigned: "You signed",
  paid: "You paid",
  submitted: "Content sent",
  approved: "Content approved",
  posted: "Posted",
  completed: "Completed",
  payout: "Creator paid",
  reviewed: "Reviewed",
};

export const stepLabel = (key: string) => LABELS[key] ?? key;
