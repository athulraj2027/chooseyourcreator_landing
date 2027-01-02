/** Shapes returned by the API (see the backend's docs/). Optional fields are ones the server may omit. */

export type Role = "CREATOR" | "BRAND" | "ADMIN";
export type Platform = "INSTAGRAM" | "YOUTUBE" | "FACEBOOK";

export type Paged<T> = {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type User = {
  id: string;
  email: string | null;
  phone: string | null;
  role: Role;
  status: string;
  phoneVerifiedAt: string | null;
  createdAt: string;
};

export type CreatorProfile = {
  id: string;
  userId?: string;
  /** Owner's account contact details (own-profile responses only). */
  email?: string | null;
  phone?: string | null;
  phoneVerifiedAt?: string | null;
  displayName: string;
  handle: string | null;
  avatarUrl: string | null;
  bio: string | null;
  country: string | null;
  city: string | null;
  age?: number;
  gender?: string;
  languages: string[];
  niches: string[];
  platforms: Platform[];
  formats: string[];
  startingRate: number | null;
  currency: string;
  openToOffers: boolean;
  isAvailable: boolean;
  followersCount?: number;
  /** Best connected social account, in search results (null when none is connected). */
  followers?: number | null;
  engagementRate?: number | null;
  rating?: number | null;
};

export type BrandProfile = {
  id: string;
  userId?: string;
  companyName: string;
  handle: string | null;
  websiteUrl: string | null;
  logoUrl: string | null;
  description: string | null;
  industry: string | null;
  accountType: "BRAND" | "AGENCY";
  contactRole?: string | null;
  targetNiches: string[];
  targetPlatforms: Platform[];
  targetCountries: string[];
  targetLanguages: string[];
  currency: string;
  followersCount?: number;
  freeCampaignsUsed?: number;
};

export type BrandRef = { id: string; companyName: string; handle: string; logoUrl: string | null; accountType?: string };
export type CreatorRef = { id: string; displayName: string; handle: string; avatarUrl: string | null; userId?: string; country?: string | null; niches?: string[]; platforms?: Platform[] };

export type Deliverable = { id: string; format: string; quantity: number; title: string; instructions: string | null };
export type PlatformQuota = {
  id: string;
  platform: Platform;
  creatorsNeeded: number;
  creatorsAccepted: number;
  deliverables: Deliverable[];
};

export type Campaign = {
  id: string;
  /** Made by our support team on the owner's behalf. */
  createdBySupport?: boolean;
  brand?: BrandRef;
  brandId?: string;
  title: string;
  description: string;
  visibility: "PUBLIC" | "PRIVATE";
  status: "DRAFT" | "OPEN" | "PAUSED" | "FULL" | "COMPLETED" | "CANCELLED";
  compensationType: string;
  totalCreatorsNeeded: number;
  totalCreatorsAccepted: number;
  budgetMinPerCreator: number;
  budgetMaxPerCreator: number;
  currency: string;
  minFollowers: number | null;
  maxFollowers: number | null;
  minAvgViews: number | null;
  minEngagementRate: number | null;
  requiredNiches: string[];
  requiredCountries: string[];
  requiredLanguages: string[];
  strictRequirements: boolean;
  requireVerifiedSocial: boolean;
  applicationDeadline: string | null;
  startDate: string;
  endDate: string;
  platformQuotas?: PlatformQuota[];
  createdAt: string;
};

export type Application = {
  id: string;
  /** Made by our support team on the owner's behalf. */
  createdBySupport?: boolean;
  campaignId: string;
  creatorId: string;
  targetPlatform: Platform;
  pitch: string;
  proposedRate: number;
  currency: string;
  followersSnapshot: number | null;
  avgViewsSnapshot: number | null;
  engagementSnapshot: number | null;
  meetsCriteria: boolean;
  status: "APPLIED" | "SHORTLISTED" | "APPROVED" | "REJECTED" | "WITHDRAWN";
  reviewNote: string | null;
  createdAt: string;
  campaign?: Campaign;
  creator?: CreatorRef;
};

export type Invitation = {
  id: string;
  /** Made by our support team on the owner's behalf. */
  createdBySupport?: boolean;
  campaignId: string;
  creatorId: string;
  targetPlatform: Platform;
  message: string | null;
  offeredRate: number;
  currency: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED" | "CANCELLED";
  expiresAt: string | null;
  createdAt: string;
  campaign?: Campaign;
  creator?: CreatorRef;
};

export type AgreementStatus =
  | "DRAFT"
  | "PENDING_SIGNATURES"
  | "PENDING_PAYMENT"
  | "ACTIVE"
  | "COMPLETED"
  | "DISPUTED"
  | "CANCELLED"
  | "TERMINATED"
  | "EXPIRED"
  | "REFUNDED";

export type Agreement = {
  id: string;
  agreementNumber: string;
  campaignId: string;
  campaignTitle: string;
  targetPlatform: Platform;
  origin: string;
  status: AgreementStatus;
  compensationType: string;
  agreedAmount: number;
  currency: string;
  commissionBps: number;
  grossAmountPaise: number;
  platformFeePaise: number;
  creatorNetPaise: number;
  paymentSchedule: string;
  usageRights: string;
  termsVersion: number;
  deliverablesTotal: number;
  deliverablesApproved: number;
  creatorApprovedAt: string | null;
  changeRequestNote: string | null;
  brandSignedAt: string | null;
  creatorSignedAt: string | null;
  paymentDeadlineAt: string | null;
  fundedAt: string | null;
  startDate: string;
  endDate: string;
  signByDeadline: string | null;
  completedAt: string | null;
  brand: BrandRef;
  creator: CreatorRef;
  createdAt: string;
};

export type AgreementDeliverable = {
  id: string;
  format: string;
  title: string;
  instructions: string | null;
  itemIndex: number;
  dueDate: string | null;
  status: string;
  revisionsUsed: number;
  maxRevisions: number;
  submittedAt: string | null;
  reviewDueAt: string | null;
  approvedAt: string | null;
  latestSubmission: Submission | null;
};

export type Submission = {
  id: string;
  round: number;
  submissionType: string;
  contentUrl: string | null;
  /** Short-lived link to an uploaded file. Only the submissions list returns it. */
  signedDownloadUrl?: string;
  thumbnailUrl: string | null;
  captionText: string | null;
  creatorNotes: string | null;
  reviewDecision: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export type Milestone = {
  id: string;
  milestoneType: string;
  title: string;
  percentage: number;
  amount: number;
  currency: string;
  status: string;
  dueAt: string | null;
  releasedAt?: string | null;
};

/** An agreement between ChooseYourCreator and one party of a deal. */
export type PlatformTerms = { party: "BRAND" | "CREATOR"; termsVersion: string; title: string; body: string; bodyHash: string; acceptedAt?: string | null };

/** Wording with its variables: blank in a template, filled in an agreement. */
export type AgreementTemplate = { key: "campaign" | "barter" | "brand" | "creator"; version: string; title: string; description: string; body: string };
export type AgreementText = { title: string; body: string; vars: Record<string, string> };

export type AgreementDetail = Agreement & {
  sourceId: string;
  document: AgreementText;
  /** Only the viewer's own agreement with the platform. */
  platformAgreements?: PlatformTerms[];
  barterDescription: string | null;
  exclusivityDays: number;
  exclusivityCategory: string | null;
  maxRevisions: number;
  autoApproveDays: number;
  customClauses: string | null;
  requireDigiLocker: boolean;
  termsHash: string;
  version: number;
  terminationReason: string | null;
  signatures: { id: string; signerRole: string; legalName: string; signedAt: string; signerOrganization: string | null }[];
  deliverables: AgreementDeliverable[];
  milestones: Milestone[];
  disputes?: { id: string; reasonCode: string; description: string; status: string; createdAt: string; evidenceUrls: string[] }[];
};

export type SocialAccount = {
  id: string;
  platform: Platform;
  handle: string;
  displayName: string | null;
  profileUrl: string | null;
  avatarUrl: string | null;
  followersCount: number | null;
  engagementRate: number | null;
  status: string;
  isPrimary: boolean;
  lastSyncedAt: string | null;
};

export type BankAccount = {
  id: string;
  accountHolderName: string;
  accountNumberLast4: string;
  ifscCode: string;
  bankName: string | null;
  upiId: string | null;
  verificationStatus: string;
  isPrimary: boolean;
  /** Payouts to this account start after this moment; null once the safety hold is over. */
  payoutHoldUntil: string | null;
};

export type Payout = {
  id: string;
  agreementId: string;
  grossAmountPaise: number;
  platformFeePaise: number;
  netAmountPaise: number;
  currency: string;
  status: string;
  utr: string | null;
  failureReason: string | null;
  kind?: string;
  createdAt: string;
  settledAt: string | null;
};

export type Conversation = {
  id: string;
  counterparty: { role: Role; userId: string; profileId: string; name: string; handle: string; imageUrl: string | null };
  lastMessage: { preview?: string | null; type?: string; createdAt?: string; isMine?: boolean } | null;
  unreadCount: number;
  peerLastReadAt: string | null;
  createdAt: string;
  canSend?: boolean;
  sendBlockedReason?: string | null;
  /** Only on a single conversation, not the list. */
  access?: ChatAccess;
  requestId?: string | null;
  requestRef?: ChatRef | null;
};

/** An application or invitation between the two people in a chat that has no agreement yet. */
export type ChatPendingDeal = {
  id: string;
  campaignId: string;
  campaignTitle: string;
  targetPlatform: Platform;
  status: string;
  /** What the creator asked for, or what the brand offered. */
  amount: number;
  currency: string;
};

export type ChatDeals = {
  agreements: Agreement[];
  applications: ChatPendingDeal[];
  invitations: ChatPendingDeal[];
};

/** The application or invitation a chat or message request is about. */
export type ChatRef = { applicationId: string } | { invitationId: string };

export type ChatAccess = "OPEN" | "CLOSED" | "NOT_REQUESTED" | "REQUEST_SENT" | "REQUEST_RECEIVED" | "REQUEST_DECLINED" | "DECLINED_BY_YOU";

export type ChatAccessItem = {
  applicationId: string | null;
  invitationId: string | null;
  access: ChatAccess;
  requestId: string | null;
  conversationId: string | null;
};

export type ChatRequest = {
  id: string;
  status: "PENDING" | "APPROVED" | "DECLINED";
  direction: "incoming" | "outgoing";
  counterparty: Conversation["counterparty"];
  /** False once no application or invitation links the two, so it cannot be approved. */
  isOpen: boolean;
  createdAt: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderRole: Role;
  isMine: boolean;
  type: "TEXT" | "IMAGE" | "VOICE" | "FILE" | "AGREEMENT";
  /** Set on an AGREEMENT entry: the server's note that one was sent or signed. */
  agreementId?: string | null;
  body: string | null;
  attachment: { filename: string; contentType: string; sizeBytes: number; durationSeconds?: number; downloadUrl: string } | null;
  isEdited: boolean;
  isDeleted: boolean;
  deliveryStatus: string;
  deliveredAt: string | null;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
};

export type Review = {
  id: string;
  agreementId: string;
  campaignId: string;
  direction: "BRAND_TO_CREATOR" | "CREATOR_TO_BRAND";
  rating: number;
  wouldWorkAgain: boolean;
  subRatings: Record<string, number> | null;
  headline: string | null;
  comment: string | null;
  tags: string[];
  status: string;
  publishedAt: string | null;
  blindRevealAt: string | null;
  replyText: string | null;
  createdAt: string;
};

export type PendingReview = {
  agreementId: string;
  agreementNumber: string;
  campaignTitle: string;
  targetPlatform: Platform;
  direction: Review["direction"];
  counterpartName: string;
  counterpartHandle: string;
  counterpartSubmitted: boolean;
  windowClosesAt: string;
};

export type ReviewStats = {
  totalReviews: number;
  averageRating: number;
  bayesianScore: number;
  wouldWorkAgainPct: number;
  ratingCounts: Record<string, number>;
  subRatingAverages: Record<string, number>;
};

export type Ticket = {
  id: string;
  ticketNumber: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  agreement: { id: string; agreementNumber: string; campaignTitle: string } | null;
  messageCount: number;
  lastActivityAt: string;
  createdAt: string;
  description?: string;
  hasStaffResponse?: boolean;
  messages?: { id: string; authorRole: string; isMine: boolean; isInternal: boolean; body: string; createdAt: string }[];
  permissions?: { canEdit: boolean; canDelete: boolean; canReply: boolean };
};

export type TrackedPost = {
  id: string;
  deliverableId: string;
  deliverableTitle: string;
  agreementId: string;
  campaignId: string;
  campaignTitle: string;
  platform: Platform;
  postUrl: string;
  title: string | null;
  thumbnailUrl: string | null;
  publishedAt: string | null;
  status: string;
  lastFetchedAt: string | null;
  nextUpdateAt?: string | null;
  trackUntil: string;
  needsReconnect: boolean;
  /** Platform-specific numbers (watch time, ...). Absent when the brand's plan hides them. */
  extra?: Record<string, number | string | boolean | null> | null;
  locked?: Partial<Record<"timeseries" | "audience" | "extra", string>>;
  metrics: Record<"views" | "likes" | "comments" | "shares" | "saves" | "reach" | "impressions", number | null>;
};

export type Plan = {
  id: string;
  code: string;
  tier: string;
  name: string;
  description: string | null;
  currency: string;
  monthlyPricePaise: number;
  annualPricePaise: number;
  trialDays: number;
  isDefaultFree: boolean;
  maxActiveCampaigns: number;
  maxCreatorsPerCampaign: number;
  maxPlatformsPerCampaign: number;
  allowPrivateCampaigns: boolean;
  monthlyInviteLimit: number;
  commissionBps?: number;
  analyticsLevel?: string;
  freeCampaigns?: number | null;
};

export type Invoice = {
  id: string;
  orderId: string;
  invoiceNumber: string;
  billingInterval: string;
  totalAmountPaise: number;
  gstAmountPaise: number;
  currency: string;
  status: string;
  isCustomBill: boolean;
  billTitle: string | null;
  createdAt: string;
  baseAmountPaise: number;
  prorationCreditPaise: number;
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: string | null;
  paymentMethod: string | null;
  providerPaymentId: string | null;
  /** The gateway a payment was started with; null until the payer first tries to pay. */
  provider: string | null;
  targetPlan?: { name: string };
};

export type PaymentOrder = {
  id: string;
  orderId: string;
  agreementId: string;
  amountPaise: number;
  currency: string;
  status: string;
  paymentMethod: string | null;
  providerPaymentId: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type PaymentOrderRow = PaymentOrder & { agreement: { agreementNumber: string; campaignTitle: string } };

export type PaymentReceipt = {
  order: PaymentOrder;
  agreementNumber: string;
  campaignTitle: string;
  brandName: string;
  creatorName: string | null;
  refundedAmountPaise: number;
};

export type Address = {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export type MetaOption = { value: string; label: string };
export type Meta = Record<string, MetaOption[]>;

/** What a brand sees about a creator beyond the profile (`GET /creators/:handle/insights`). */
export type CreatorInsights = {
  accounts: { platform: string; handle: string | null; displayName: string | null; profileUrl: string | null; followers: number | null; engagementRate: number | null; isPrimary: boolean; lastSyncedAt: string | null }[];
  trackRecord: { memberSince: string; completedCollaborations: number; brandsWorkedWith: number; deliverablesApproved: number; onTimePct: number | null; changesRequestedPct: number | null };
  rating: { average: number; total: number; wouldWorkAgainPct: number } | null;
};

/** One creator in `GET /campaigns/:id/matching-creators`. */
export type MatchingCreator = {
  creator: { id: string; displayName: string | null; handle: string | null; avatarUrl: string | null; bio: string | null; country: string | null; city: string | null; languages: string[]; niches: string[]; platforms: Platform[]; startingRate: number | null; currency: string };
  match: { eligible: boolean; platform: Platform; followers: number | null; engagementRate: number | null; reasons: string[] };
  rating: number | null;
  reviews: number;
};

export type MatchingResult = {
  items: MatchingCreator[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  counts: { matches: number; near: number };
  campaign: { status: string; canInvite: boolean };
  invites: { limit: number; used: number; remaining: number | null };
};
