import { SalesLeadStatusEnum } from "@utils/constants";
import {
  BadFeedback,
  CreditStatusEnum,
  GoodFeedback,
  LeadTriggerFrequency,
  LeadType,
  Platform,
  UserRole,
} from "@utils/constants/enums";

export type Company = {
  name: string;
  website: string;
  description: string;
  id: string;
  domain: string;
  photo_url: string;
  allowed_countries: string[] | null;
  is_ripple_network_enabled: boolean;
  credits: number;
  created_at: string;
  plan?: "starter" | "growth" | "professional" | "enterprise";
  plan_expiry_date: string;
  on_trial: boolean;
  onboarding_status?: "play_activation_pending" | "lead_population_pending" | "completed";
  beta_features_enabled?: boolean;
};

export type UserOptInState = {
  [Platform.SLACK]: boolean;
  [Platform.WHATSAPP]: boolean;
};

export type LeadTriggerOptInState = {
  min_score: number;
  subscribed: boolean;
  frequency: LeadTriggerFrequency;
};

export type UserContact = {
  country_code: string;
  phone: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  is_email_subscribed: boolean;
  photo_url: string;
  role: UserRole;
  company: Company;
  optin_state: UserOptInState;
  lead_trigger_optin_state: LeadTriggerOptInState;
  created_at: string | Date | number | null;
  contact?: UserContact;
  slack_warning_acknowledged?: boolean;
  whatsapp_warning_acknowledged?: boolean;
  responses_last_week?: {
    total: number;
    change: {
      value: number;
      percentage: number;
      is_positive: boolean;
    };
  };
};

export type Group = {
  wa_id: string;
  name: string;
  desc?: string;
  participants: number;
  photo_url?: string;
};

export type Teammate = {
  team_id: string;
  name: string;
  image?: string;
  isAdmin: boolean;
  designation?: string;
};

export type LeadContentAuthor = {
  name: string; // group name
  photo_url?: string;
  phone?: string; // user name
  email?: string;
};

type SocialMediaSource = {
  type: string;
  url: string;
  meta_data?: Map<string, any>;
};

type LeadWhatsappSource = {
  source: Platform.WHATSAPP;
  name: string;
};

type LeadSlackSource = {
  source: Platform.SLACK;
  channel_name: string;
  workspace_name: string;
  workspace_team_id: string;
  workspace_domain: string;
};

export type LeadContent = {
  created_at: string;
  message: string;
  author?: LeadContentAuthor;
};

type LeadWebSource = {
  source: Platform.WEB;
  url: string;
};

type LeadSocialMediaSource = {
  source: Platform.SOCIAL_MEDIA;
  social_media_source: SocialMediaSource;
};

export type ChannelPlatform = Exclude<Platform, Platform.ALL>;

export type Contact = {
  emails?: string[];
  phones?: string[];
};

export type EmploymentDetails = {
  contact?: Contact;
  role?: string[];
  company: string;
};

export type PersonProfile = {
  first_name?: string;
  last_name?: string;
  linkedin?: string;
  contact?: Contact;
  work?: EmploymentDetails[];
};

export type FundingRound = {
  round_type?: string | null;
  amount?: string | null;
  year?: number | null;
};

export type FundingReport = {
  total_funding?: string | null;
  funding_rounds?: FundingRound[] | null;
};

export type CompanyProfile = {
  domain?: string;
  linkedin?: string;
  name?: string;
  industry?: string[];
  contact?: Contact;
  employees?: PersonProfile[];
  description?: string;
  address?: string;
  number_of_employees?: number;
  funding?: FundingReport;
};
export type OrganizationInfo = {
  name: string;
};

export type LinkedInUrls = {
  company: string[];
  people: string[];
};

export type ContactDetailsEnrichmentStatus = {
  is_enrichment_pending?: boolean;
  is_cta_available?: boolean;
};

export type SalesLeadCTA = {
  name?: string;
  description?: string;
  domain?: string;
  email?: string[];
  phone?: string[];
  title?: string;
  linkedin?: string;
  type?: "people" | "company";
} & ContactDetailsEnrichmentStatus;

export type CTAS = {
  organization: OrganizationInfo;
  linkedin: LinkedInUrls;
  phone: Record<string, any>;
  email: LinkedInUrls;
  company: CompanyProfile;
  people: PersonProfile[];
};

export type LeadTags = {
  country?: string;
  industry?: string;
  funding?: string;
  size?: number;
  designation?: string;
  community_type?: string;
};

export type LeadOutreachStatus = Record<string, string> | null;

export type Lead = {
  id: string;
  user: User;
  users: User[];
  ctas?: SalesLeadCTA[];
  company: Company;
  tags?: LeadTags;
  rating: number;
  is_shortlisted: boolean;
  is_contacted: boolean;
  is_archived: boolean;
  shortlisted_status: "initial" | "liked" | "disliked";
  status?: SalesLeadStatusEnum;
  opening_note?: string;
  feedback?: LeadFeedback | null;
  reason?: string;
  network: "personal" | "ripple";
  short_code: string;
  credits: number;
  created_at: string;
  enrichment_type: "ctas" | "infuse";
  lead_type: LeadType;
  intent_category: string | null;
  intent_class?: string;
  archived_by?: {
    name: string;
    photo_url: string;
  };
  unlocked_by?: {
    name: string;
    photo_url: string;
  };
  unlocked_at?: string;
  opening_notes?: {
    [key: string]: string;
  };
  campaign: {
    type: "manual" | "automated";
    name: string;
    id: string;
  };
  // shouldFetchNextPage?: boolean;
} & {
  personas: {
    id?: string;
    name: string;
    images: string[];
  }[];
  outreach_status?: LeadOutreachStatus;
  play: {
    id: string;
    title: string;
    description: string;
  };
  company_details: {
    name: string;
    description: string;
    images: string[] | null;
  };
  unlocked_at: string;
  intent_parameters: {
    [key: string]: string;
  };
} & (
    | {
        source: Platform.SLACK;
        content: LeadContent & {
          source?: LeadSlackSource;
        };
      }
    | {
        source: Platform.WHATSAPP;
        content: LeadContent & {
          source?: LeadWhatsappSource;
        };
      }
    | {
        source: Platform.WEB;
        content: LeadContent & {
          source?: LeadWebSource;
        };
      }
    | {
        source: Platform.SOCIAL_MEDIA;
        content: LeadContent & {
          source?: LeadSocialMediaSource;
        };
      }
  );

export enum LeadSource {
  SLACK = "slack",
  WHATSAPP = "whatsapp",
  WEB = "web",
  SOCIAL_MEDIA = "social_media",
}

export enum LeadNetwork {
  PERSONAL = "personal",
  RIPPLE = "ripple",
}

export enum LeadShortlistedStatus {
  INITIAL = "initial",
  LIKED = "liked",
  DISLIKED = "disliked",
}

export type QualifiedLead = {
  id: string;
  users: User[];
  content: LeadContent;
  rating: number;
  reason: string | null;
  play_id: string | null;
  source: LeadSource;
  shortlisted_status: LeadShortlistedStatus;
  network: LeadNetwork;
  is_contacted: boolean;
  is_archived: boolean;
  archived_by: User | null;
  short_code: string;
  credits: number;
  created_at: string;
  intent_category: string | null;
  intent_class: string | null;
  enrichment_type: "infuse" | "ctas";
  lead_type: LeadType;
  feedback: LeadFeedback | null;
  ctas: SalesLeadCTA[] | null;
  tags: LeadTags;
  personaInfo: {
    name: string;
    photo_url: string;
  };
};

export type CtaOverview = {
  emails: number;
  phones: number;
  linkedins: number;
  slacks: number;
  twitters: number;
};

export type SalesLead = {
  id: string;
  campaign_id: string;
  lead_id: string;
  rating: number;
  users: User[];
  short_code: string;
  network: "personal" | "ripple";
  intent_author: LeadContentAuthor;
  opening_note: string | null;
  comments: string | null;
  status: SalesLeadStatusEnum;
  lead_type: "signal" | "trigger";
  is_refunded: boolean;
  cta_overview: CtaOverview | null;
  cta_request_status: {
    email: boolean;
    phone: boolean;
    linkedin: boolean;
  };
  cta_enrich_status: {
    email: "not_enriched" | "enriched" | "failed";
    phone: "not_enriched" | "enriched" | "failed";
    linkedin: "not_enriched" | "enriched" | "failed";
  };
  cta_unlock_status: {
    email: boolean;
    phone: boolean;
    linkedin: boolean;
  };
  enrichment_type: "ctas" | "infuse";
  unlocked_by: {
    name: string;
    photo_url: string;
  };
  country: string | null;
  created_at: string;
  updated_at: string;
};

export type LeadFeedback = {
  expected_score: number;
  reason?: GoodFeedback | BadFeedback;
  information?: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export type LoginConfirmationCredentials = {
  email: string;
  code: string;
};

export type DashboardParams = {
  platform: string;
};

export type ApiResponsePayload = {
  message: string;
  data: unknown;
};

export type SuperadminState = {
  is_superadmin: boolean;
  active_company?: Company;
  active_company_index: number;
};

export type OrganizationTeammate = {
  name: string;
  role: UserRole;
  photo_url?: string;
  leads: {
    total: number;
    contacted: number;
    shortlisted: number;
    receptonet_contacted: number;
  };
  impressions: {
    people: number;
    groups: number;
  };
  text_processed: number;
  listener_status: string;
  slack_listener_status: string;
};
// apps

export type SlackWorkspace = {
  id?: string;
  workspace_id: string;
  name: string;
  photo_url: string;
  member_count: number;
  is_logged_in: boolean;
  login_link?: string;
  // maintained locally, not populated from the extension
  is_expired: boolean; // default is false
};

export type SlackPlatformChannel = {
  channel_id: string;
  name: string;
  member_count: number;
};

export type SlackWorkspaceWithChannels = {
  workspace: SlackWorkspace;
  all_platform_channels: SlackPlatformChannel[];
  allowed_platform_channels: SlackPlatformChannel[];
  channel_created: boolean;
};

export type SlackWorkspaceLoginInformation = {
  workspace_id: string;
  login_link: string;
};

export type SlackWorkspaceLoginInformationResponse = {
  workspace_id: string;
  is_logged_in: boolean;
  is_expired: boolean;
};

export type ForgotPasswordResponse = {
  message: string;
  sent: boolean;
};

// Activity types from the new API
export enum ActivityType {
  SPENT = "Spent",
  FREE = "Free",
  BONUS = "Bonus",
  PAID = "Paid",
  EXPIRED = "Expired",
}

// Activity categories from the new API
export enum ActivityCategory {
  CONTACT_ENRICHMENT = "Contact Enrichment",
  LEAD_GENERATION = "Lead Generation",
  BULK_OPERATIONS = "Bulk Operations",
  EMAIL_CAMPAIGNS = "Email Campaigns",
  PROMOTIONAL_CREDITS = "Promotional Credits",
  PLAN_MANAGEMENT = "Plan Management",
  CREDIT_EXPIRATION = "Credit Expiration",
}

// Enrichment status for contact enrichment activities
export type EnrichmentStatus = {
  email: "Enriched" | "Not Enriched";
  phone: "Enriched" | "Not Enriched";
  linkedin: "Enriched" | "Not Enriched";
};

// CTA overview for bulk operations
export type CtaOverviewActivity = {
  email: number;
  phone: number;
  linkedin: number;
};

// Credits overview for bulk operations
export type CreditsOverview = {
  used: number;
  saved: number;
  discount_percent: number;
};

// Plan features for plan management activities
export type PlanFeatures = {
  credits: number;
};

// Activity details based on category
export type ContactEnrichmentDetails = {
  prospect_name: string;
  company_name: string;
  lead_id: string;
  enrichment_status: EnrichmentStatus;
  requested_by: string;
};

export type LeadGenerationDetails = {
  leads_added: number;
  play_name: string;
};

export type BulkOperationsDetails = {
  campaign_name: string;
  total_leads: number;
  cta_overview: CtaOverviewActivity;
  credits_overview: CreditsOverview;
};

export type EmailCampaignsDetails = {
  campaign_name: string;
  emails_sent: number;
  campaign_id: string;
};

export type PromotionalCreditsDetails = {
  credits_added: number;
  expires_at: string;
  promotion_name: string;
  promotion_code: string;
};

export type PlanManagementDetails = {
  plan_name: string;
  features: PlanFeatures;
  amount: number;
  currency: string;
  billing_cycle: string;
  next_billing_date: string;
};

export type CreditExpirationDetails = {
  credits_expired: number;
  expiry_reason: string;
  remaining_credits: number;
};

// Union type for all activity details
export type ActivityDetails =
  | ContactEnrichmentDetails
  | LeadGenerationDetails
  | BulkOperationsDetails
  | EmailCampaignsDetails
  | PromotionalCreditsDetails
  | PlanManagementDetails
  | CreditExpirationDetails;

// Main activity type
export type Activity = {
  type: ActivityType;
  category: ActivityCategory;
  details: ActivityDetails;
  created_at: string;
  updated_at: string;
};

// API response wrapper
export type ActivitiesResponse = {
  message: string;
  data: Activity[];
  metadata: {
    total: number;
    count: number;
    page: number;
    total_page: number;
  };
};

// Legacy types for backward compatibility
export type CreditHistory = {
  type: CreditStatusEnum;
  credits: number;
  created_at: string;
  lead_short_code?: string;
  expires_at?: string;

  // Rich Log Card Enhancement Fields (Backward Compatible)
  id?: string; // UUID for the log entry
  user_id?: string;
  action?: string; // Specific action like "EMAIL_LINKEDIN_ENRICHMENT", "BULK_LEADS_GENERATED"
  description?: string; // Human readable description
  metadata?: Record<string, any>; // Flexible data for each log type
  cta_action?: string; // "View Lead", "View Play", etc.
  cta_url?: string;
  related_entity_type?: RelatedEntityType; // 'LEAD' | 'PLAY' | 'CAMPAIGN' | 'PLAN'
  related_entity_id?: string;
  batch_id?: string; // For grouping bulk operations
};

// Related entity types for CTAs
export enum RelatedEntityType {
  LEAD = "LEAD",
  PLAY = "PLAY",
  CAMPAIGN = "CAMPAIGN",
  PLAN = "PLAN",
  CONTACT = "CONTACT",
}

// Specific action types for better categorization
export enum CreditActionType {
  // Lead Generation (No credits)
  BULK_LEADS_GENERATED = "BULK_LEADS_GENERATED",
  PLAY_LEADS_GENERATED = "PLAY_LEADS_GENERATED",

  // Single Lead Enrichment (-1 credit each)
  EMAIL_ENRICHMENT = "EMAIL_ENRICHMENT",
  LINKEDIN_ENRICHMENT = "LINKEDIN_ENRICHMENT",
  EMAIL_LINKEDIN_ENRICHMENT = "EMAIL_LINKEDIN_ENRICHMENT",
  PHONE_ENRICHMENT = "PHONE_ENRICHMENT",
  FULL_CONTACT_ENRICHMENT = "FULL_CONTACT_ENRICHMENT",

  // Scout Bulk Enrichment (50% discount)
  SCOUT_BULK_ENRICHMENT = "SCOUT_BULK_ENRICHMENT",
  SCOUT_EMAIL_ENRICHMENT = "SCOUT_EMAIL_ENRICHMENT",
  SCOUT_LINKEDIN_ENRICHMENT = "SCOUT_LINKEDIN_ENRICHMENT",

  // Email Campaigns (No credits)
  EMAIL_CAMPAIGN_SENT = "EMAIL_CAMPAIGN_SENT",
  BULK_EMAIL_SENT = "BULK_EMAIL_SENT",

  // Credit Additions (+credits)
  PLAN_PURCHASE = "PLAN_PURCHASE",
  ADDON_PURCHASE = "ADDON_PURCHASE",
  PROMOTIONAL_CREDITS = "PROMOTIONAL_CREDITS",
  BONUS_CREDITS = "BONUS_CREDITS",

  // Credit Deductions (-credits)
  PLAN_EXPIRATION = "PLAN_EXPIRATION",
  CREDITS_EXPIRED = "CREDITS_EXPIRED",
  MANUAL_ADJUSTMENT = "MANUAL_ADJUSTMENT",
}

// Metadata interfaces for different log types
export interface LeadGenerationMetadata {
  leads_count: number;
  play_name?: string;
  play_id?: string;
  signal_types?: string[];
  filters_applied?: Record<string, any>;
}

export interface EnrichmentMetadata {
  lead_name?: string;
  lead_id?: string;
  company?: string;
  email_found?: boolean;
  linkedin_found?: boolean;
  phone_found?: boolean;
  enrichment_source?: string;
  confidence_score?: number;
}

export interface ScoutMetadata {
  emails_found: number;
  linkedins_found: number;
  phones_found?: number;
  total_leads: number;
  play_name: string;
  play_id?: string;
  discount_percentage: number;
  original_cost: number;
  discounted_cost: number;
}

export interface CampaignMetadata {
  campaign_name: string;
  campaign_id: string;
  emails_sent: number;
  recipients_count: number;
  template_name?: string;
}

export interface PlanMetadata {
  plan_name: string;
  credits_added: number;
  amount_paid: number;
  billing_cycle: string;
  plan_id?: string;
  promo_name?: string;
  promo_code?: string;
  is_promotional?: boolean;
}

export interface ExpirationMetadata {
  expired_credits: number;
  expiration_reason: string;
  original_expiry_date?: string;
  is_automatic: boolean;
}

export type CreditEntry = {
  amount: number;
  expires_at: string;
};

// Infuse (Enriched Contacts) begin
export type EnrichedLocation = {
  address?: string | null;
  locality?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postal_code?: string | null;
  timezone?: string | null;
};

export type EnrichedSocialProfile = {
  platform_id?: string | null;
  platform: string | null;
  username: string | null;
  url: string | null;
};

export type EnrichedCompanyProfile = {
  platform_id?: string | null;
  platform: string;
  username: string;
  url: string | null;
};

export type EnrichedContact = {
  verified_emails?: string[];
  unverified_emails?: string[];
  verified_phone_numbers?: string[];
  unverified_phone_numbers?: string[];
  verified_social_profiles?: EnrichedSocialProfile[];
  unverified_social_profiles?: EnrichedSocialProfile[];
  website_domain?: string | null;
  verified_company_profiles?: EnrichedCompanyProfile[];
  unverified_company_profiles?: EnrichedCompanyProfile[];
};

export type Organization = {
  name: string | null;
  description: string | null;
  industries: string[] | null;
  headquarter_location: EnrichedLocation | null;
  logo_images: string[] | null;
  contact: EnrichedContact | null;
  number_of_employees: number | null;
  funding: FundingReport | null;
  id: string;
};

export type EnrichedEmployment = {
  organization: Organization | null;
  designation: string | null;
  department: string | null;
  level: string | null;
  location: EnrichedLocation | null;
  start_date: string | null;
  end_date: string | null;
};

export type EnrichedProfile = {
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  images: string[] | null;
  location: EnrichedLocation | null;
  contact: EnrichedContact | null;
  current_employment: EnrichedEmployment | null;
};

export type EnrichedPersona = {
  profile: EnrichedProfile;
  type: string;
  ondemand_enrichment_processed: boolean;
  manual_enrichment_required: boolean;
  recommended: boolean;
  verified: boolean;
  deleted: boolean;
  is_author: boolean;
  id: string;
  /** Outreach status from contacts API (e.g. "sent", "pending", "replied") */
  outreach_status?: string | null;
} & ContactDetailsEnrichmentStatus;

export type EnrichedOrganization = {
  profile: Organization;
  type: string;
  ondemand_enrichment_processed: boolean;
  manual_enrichment_required: boolean;
  id: string;
  deleted: boolean;
  recommended: boolean;
  verified: boolean;
};

export type EnrichedContactsData = {
  persona: EnrichedPersona[];
  organization: EnrichedOrganization[];
};

export type EnrichedContactsResponse = {
  data: EnrichedContactsData;
  contacted_emails: string[];
  contacted_phone_numbers: string[];
  contacted_social_profiles: EnrichedSocialProfile[];
};

// Enriched Contacts end

export type ParsedMessage = {
  tag: string;
  [key: string]: string;
};

type EnrichmentSource = {
  type: "enrichment";
  platform: string;
  method: string;
  enrichment_id: string;
  used: [];
};

export type ManualEnrichedOrganization = {
  information: Organization & { source: EnrichmentSource };
  id?: string;
  deleted: boolean;
  recommended: boolean;
  verified: boolean;
};

export type ManualEnrichedPersona = {
  information: EnrichedProfile & { source: EnrichmentSource };
  id?: string;
  deleted: boolean;
  recommended: boolean;
  verified: boolean;
};

export type AddDetailsData = {
  leadDetails: Lead;
  persona: ManualEnrichedPersona[];
  organization: ManualEnrichedOrganization[];
};

export enum ContactDetailsPlatforms {
  X = "X",
  LINKEDIN = "linkedin",
  WHATSAPP = "whatsapp",
  EMAIL = "email",
  SLACK = "slack",
}

export enum ReportContactReason {
  UNREACHABLE = "unreachable",
  WRONG_PERSON = "wrong_person",
}

export type BlocklistAccount = {
  name: string | null;
  domain: string | null;
  industry: string | null;
  account_type: BlocklistAccountType;
  blocked_time?: string;
  photo_url?: string;
  linkedin_url?: string | null;
  is_active?: boolean;
};

export enum BlocklistAccountType {
  COMPETITOR = "competitor",
  CUSTOMER = "customer",
}
