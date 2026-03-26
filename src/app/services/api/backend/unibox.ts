import backendApi from "@app/store/api/backend";
import type { ConditionPaths } from "@app/types/model/outreach-activity";

// API response types matching the provided sample
export interface UniboxProspect {
  id: string;
  name: string;
  company: string;
  company_photo_url: string | null;
  designation: string;
  photo_url: string | null;
  emails: string[];
  linkedins: string[];
  phones: string[];
}

export interface UniboxPlay {
  id: string;
  title: string;
  description: string;
}

export interface UniboxSequenceStatus {
  status: string;
  steps_completed: number;
  steps_total: number;
}

export interface UniboxItemResponse {
  id: string;
  prospect: UniboxProspect;
  short_code: string;
  channel: Array<"linkedin" | "whatsapp" | "email" | "slack">;
  reply_received_on: "linkedin" | "whatsapp" | "email" | "slack";
  label:
    | "Interested"
    | "Not interested"
    | "Hard no"
    | "Introduction"
    | "Not the right person"
    | "Forwarded to the right person"
    | "Asked to circle back later"
    | "Out of the office"
    | "Meeting booked"
    | "Unclassified"
    | null;
  subject: string | null;
  content: string;
  play: UniboxPlay;
  sequence_step: number;
  country: string | null;
  sequence_status: UniboxSequenceStatus;
  created_at: string;
  updated_at: string;
}

export interface UniboxMetadata {
  total: number;
  count: number;
  page: number;
  total_page: number;
}

export interface UniboxResponse {
  message: string;
  data: UniboxItemResponse[];
  metadata: UniboxMetadata;
}

// Thread/Inbox API response types
export interface ThreadItemResponse {
  id: string;
  thread_id: string;
  user_id: string;
  item_type: "activity" | "reply" | "scheduled" | "scheduled_condition";
  created_at: string;
  activity_type?: string;
  activity_type_label?: string;
  description?: string | null;
  metadata?: Record<string, unknown>;
  subject?: string | null;
  content?: string;
  /** HTML body when present; prefer over content for rich display (e.g. tables) */
  body?: string | null;
  is_reply?: boolean;
  message_sent?: string;
  condition_paths?: ConditionPaths | null;
}

export interface ThreadProspect {
  id: string;
  name: string;
  designation: string;
  photo_url: string | null;
  emails: string[];
  linkedins: string[];
  phones: string[];
}

export interface ThreadResponse {
  message: string;
  data: {
    prospect: ThreadProspect;
    thread_items: ThreadItemResponse[];
    activities_by_cta: Record<string, unknown>;
    created_at?: string;
    updated_at?: string;
  };
  metadata: unknown;
}

export interface FetchUniboxParams {
  page?: number;
  limit?: number;
  channel?: string;
  label?: string;
  companyId?: string;
  play_id?: string;
  outreach_config_id?: string;
}

// Outbox Prospect API response types
export interface OutboxProspectResponse {
  id: string;
  prospect: UniboxProspect;
  short_code: string;
  channel: Array<"linkedin" | "whatsapp" | "email" | "slack">;
  reply_received_on: string | null;
  label: string | null;
  subject: string | null;
  content: string | null;
  play: UniboxPlay | null;
  template: {
    id: string;
    name: string;
  } | null;
  sequence_step: number;
  country: string | null;
  sequence_status: UniboxSequenceStatus;
  created_at: string;
  updated_at: string;
}

export interface OutboxProspectMetadata {
  total: number;
  count: number;
  page: number;
  total_page: number;
}

export interface OutboxProspectResponseData {
  message: string;
  data: OutboxProspectResponse[];
  metadata: OutboxProspectMetadata;
}

export interface FetchOutboxProspectsParams {
  page?: number;
  limit?: number;
  companyId?: string;
  play_id?: string;
  outreach_config_id?: string;
}

// Search API response types (same structure as OutboxProspectResponseData)
export interface UniboxSearchResponse {
  message: string;
  data: OutboxProspectResponse[];
  metadata: OutboxProspectMetadata;
}

export interface FetchSearchProspectsParams {
  q: string;
  company?: string;
  campaign?: string;
  page?: number;
  limit?: number;
  play_id?: string;
  outreach_config_id?: string;
}

// API tag for cache invalidation
export const UNIBOX_TAG = "Unibox";
export const THREAD_TAG = "Thread";
export const OUTBOX_PROSPECT_TAG = "OutboxProspect";
export const UNIBOX_SEARCH_TAG = "UniboxSearch";

const uniboxApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [UNIBOX_TAG, THREAD_TAG, OUTBOX_PROSPECT_TAG, UNIBOX_SEARCH_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchUnibox: build.query<UniboxResponse, FetchUniboxParams>({
        query: ({ page = 1, limit = 10, channel, label, companyId, play_id, outreach_config_id }) => {
          const params = new URLSearchParams();
          params.append("page", page.toString());
          params.append("limit", limit.toString());

          if (channel) {
            params.append("channel", channel);
          }

          if (label) {
            params.append("label", label);
          }

          if (companyId) {
            params.append("company", companyId);
          }

          if (play_id) {
            params.append("play_id", play_id);
          }

          if (outreach_config_id) {
            params.append("outreach_config_id", outreach_config_id);
          }

          return `v1/outreach/unibox?${params.toString()}`;
        },
        providesTags: [UNIBOX_TAG],
      }),
      fetchThread: build.query<ThreadResponse, { id: string }>({
        query: ({ id }) => `v1/outreach/prospect/inbox/${id}`,
        providesTags: (_result, _error, { id }) => [{ type: THREAD_TAG, id }],
      }),
      fetchOutboxProspects: build.query<OutboxProspectResponseData, FetchOutboxProspectsParams>({
        query: ({ page = 1, limit = 25, companyId, play_id, outreach_config_id }) => {
          const params = new URLSearchParams();
          params.append("page", page.toString());
          params.append("limit", limit.toString());

          if (companyId) {
            params.append("company", companyId);
          }

          if (play_id) {
            params.append("play_id", play_id);
          }

          if (outreach_config_id) {
            params.append("outreach_config_id", outreach_config_id);
          }

          return `v1/outreach/prospect?${params.toString()}`;
        },
        providesTags: [OUTBOX_PROSPECT_TAG],
      }),
      searchProspects: build.query<UniboxSearchResponse, FetchSearchProspectsParams>({
        query: ({ q, company, campaign, page = 1, limit = 25, play_id, outreach_config_id }) => {
          const params = new URLSearchParams();
          params.append("q", q);
          params.append("page", page.toString());
          params.append("limit", limit.toString());

          if (company) {
            params.append("company", company);
          }

          if (campaign) {
            params.append("campaign", campaign);
          }

          if (play_id) {
            params.append("play_id", play_id);
          }

          if (outreach_config_id) {
            params.append("outreach_config_id", outreach_config_id);
          }

          return `v1/outreach/prospect/search?${params.toString()}`;
        },
        providesTags: [UNIBOX_SEARCH_TAG],
      }),
    }),
  });

export const {
  useFetchUniboxQuery,
  useLazyFetchUniboxQuery,
  useFetchThreadQuery,
  useLazyFetchThreadQuery,
  useFetchOutboxProspectsQuery,
  useLazyFetchOutboxProspectsQuery,
  useLazySearchProspectsQuery,
} = uniboxApi;

export default uniboxApi;
