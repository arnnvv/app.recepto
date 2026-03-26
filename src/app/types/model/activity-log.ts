export type PlatformType = "email" | "linkedin" | "whatsapp";

export type ActivityType = "email_sent" | "email_replied" | "linkedin_sent" | "whatsapp_sent";

export type Prospect = {
  id: string;
  name: string;
  designation: string;
  photo_url: string;
  emails: string[];
  linkedins: string[];
  phones: string[];
};

export type OutreachActivityMetadata = {
  triggered_by?: string;
  [key: string]: unknown;
};

export type OutreachActivity = {
  id: string;
  campaign_prospect_id: string;
  title: string;
  description: string;
  created_at: string;
  activity_type: ActivityType;
  platform: PlatformType;
  triggered_by?: string;
  metadata?: OutreachActivityMetadata;
};

export type ActivityLogResponse = {
  prospect: Prospect;
  outreach_activities: OutreachActivity[];
};

// New API shape for outreach-activity-log (per-prospect blocks with logs)
export type DripLog = {
  step_type: string;
  channel: string;
  executed_at: string;
  status: string;
  message: string | null;
  error_message: string | null;
};

export type ProspectOutreach = {
  id: string;
  name: string;
  emails: string[];
  linkedins: string[];
  phone_numbers: string[];
  company?: string;
  position?: string;
  location?: string;
  photo_urls: string[];
  status?: string;
  created_at?: string;
  updated_at?: string;
  total_activities?: number;
  latest_activity_at?: string;
  activity_counts?: Record<string, unknown>;
  has_unread?: boolean;
};

export type ProspectActivityLogEntry = {
  prospect: ProspectOutreach;
  logs: DripLog[];
  total_count: number;
  page: number;
  limit: number;
  has_more: boolean;
};
