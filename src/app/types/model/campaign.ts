import { ContactFilterEnum, SalesLeadStatusEnum } from "@utils/constants";
import { LeadContentAuthor } from "./base";

export type StatWithWeeklyChange = {
  total: number;
  change_in_week: {
    value: number;
    is_positive: boolean;
  };
};

export type CountWithNewlyAdded = {
  total: number;
  newly_added: number;
};

export type CampaignStats = {
  leads: StatWithWeeklyChange;
  contacts: StatWithWeeklyChange;
  credits_per_week: {
    current: number;
    max_allowed: number;
  };
};

export type Campaign = {
  id: string;
  name: string;
  status: string;
  accounts: CountWithNewlyAdded;
  emails: CountWithNewlyAdded;
  linkedin: CountWithNewlyAdded;
  qualified?: CountWithNewlyAdded;
  open_rate: number;
  type: "manual" | "automated";
  reachout_channel: Array<"email" | "linkedin" | "phone">;
  outreach_template: {
    id: string;
    name: string;
    description: string;
    category: string;
    outreach_type: "fully_automated" | "semi_automated" | "manual";
  } | null;
  play: {
    id: string;
    title: string;
    description: string;
    updated_at?: string;
    updated_by_users?: Array<{ user_id: string; name: string; updated_at?: string }>;
  } | null;
  automation_config?: {
    auto_qualification_enabled: boolean;
    auto_phone_enrich_enabled: boolean;
  };
};

export type IndividualCampaignStats = {
  total_leads: StatWithWeeklyChange;
  contact_found: StatWithWeeklyChange;
  emails_sent?: StatWithWeeklyChange;
  emails_replied?: StatWithWeeklyChange;
};

export type CampaignConfig = {
  name: string;
  type: Campaign["type"];
  status: string;
  accounts: CountWithNewlyAdded;
  is_campaign_active: boolean;
  reachout_channel: Campaign["reachout_channel"];
  campaign_url?: string;
  play: {
    id: string;
    title: string;
    description: string;
  };
};

export type CampaignAccount = {
  id: string;
  lead_id: string;
  rating: number;
  status: SalesLeadStatusEnum;
  short_code: string;
  intent_author: LeadContentAuthor;
  campaign_status: string | null;
  comments: string | null;
  unlocked_by: {
    name: string;
    photo_url: string;
  };
  is_refunded: boolean;
  cta_overview: {
    [persona_id: string]: {
      phones: number;
      emails: number;
      linkedins: number;
      twitters: number;
      slacks: number;
    };
  };
  enrichment_type: "ctas" | "infuse";
  country: string | null;
  tags?: {
    country: string | null;
    industry: string | null;
    funding: string | null;
    size: number | null;
    designation: string | null;
    community_type: string | null;
  };
  created_at: string;
  updated_at: string;
  content?: {
    message: string;
  };
  campaign?: {
    id: string;
    name: string;
    type: "manual" | "automated";
  };
  cta_unlock_status: {
    email: boolean;
    phone: boolean;
    linkedin: boolean;
  };
  cta_request_status: {
    email: boolean;
    phone: boolean;
    linkedin: boolean;
  };
  cta_enrich_status: {
    email: CTAEnrichStatus;
    phone: CTAEnrichStatus;
    linkedin: CTAEnrichStatus;
  };
  cta_details?: {
    company_details?: { name?: string; images?: string[] };
    personas?: { name: string; images: string[] }[];
  };
};

export enum CTAEnrichStatus {
  NOT_ENRICHED = "not_enriched",
  ENRICHED = "enriched",
  ENRICHING = "enriching",
  FAILED = "failed",
}

export type FetchCampaignAccountsParams = {
  campaignId: string;
  companyId?: string;
  page?: number;
  searchQuery?: string;
  campaignLocationFilter?: string[];
  campaignUserFilter?: string[];
  campaignLeadStatusFilter?: SalesLeadStatusEnum;
  campaignContactFilter?: ContactFilterEnum[];
};

export type CampaignInfo = {
  id: string;
  name: string;
};
