import backendApi from "@store/api/backend";
import { PaginationMetadata } from "@app/services/api/backend/leads";
import { OUTREACH_CONFIG_ASSIGN_TO_PLAY_TAG } from "@utils/constants/api-tags";
import { UniboxItemResponse } from "./unibox";

export type OutreachAutomationMode = "AUTOMATED" | "MANUAL" | "SEMI_AUTOMATED";
export type OutreachNodeType = "ACTION" | "CONDITION" | "END" | "SIMPLE_ADD_BTN";
export type OutreachChannel = "LINKEDIN" | "EMAIL" | "CALL" | "NONE";
export type OutreachHandleType = "success" | "failure";
export type OutreachEdgeType = "default" | OutreachHandleType;
export type OutreachStepType =
  | "Call Task"
  | "Email"
  | "LinkedIn Message"
  | "LinkedIn Connection Request"
  | "LinkedIn View Profile"
  | "LinkedIn InMail"
  | "Condition Check"
  | "End";
export type OutreachConditionType =
  | "connected_on_linkedin"
  | "connection_accepted"
  | "linkedin_replied"
  | "has_linkedin"
  | "profile_viewed"
  | "has_whatsapp"
  | "whatsapp_delivered"
  | "whatsapp_read"
  | "email_opened"
  | "email_clicked"
  | "email_replied"
  | "email_bounced";

type OutreachConditionOperator = "is_true" | "is_false";
// Types for template generation API
export interface TemplateResponseItem {
  key: string;
  template: string;
}

export interface GenerateTemplateRequest {
  company_domain: string;
  variable_values: Record<string, string>;
}

export interface GenerateTemplateResponse {
  company_domain: string;
  template_response: TemplateResponseItem[];
  variable_values: Record<string, string>;
}

// Types for drip node preview API
export interface PreviewNodeVariableOverride {
  variable_name: string;
  display_name: string;
  variable_definition: string;
  source: string;
  generation_prompt: string;
  examples: string[];
  feedbacks: string[];
}

export interface PreviewNodeTemplateConfig {
  template_id: string | null;
  variable_overrides: PreviewNodeVariableOverride[];
}

export interface PreviewNodePosition {
  x: number;
  y: number;
}

export interface PreviewNodeData {
  id: string;
  node_type: OutreachNodeType;
  drip_node_id: string | null;
  channel: OutreachChannel;
  step_type: OutreachStepType;
  automation_mode: OutreachAutomationMode;
  template_config: PreviewNodeTemplateConfig;
  conditions: Condition[];
  position: PreviewNodePosition;
  label: string;
  data: NodeData | null;
}

export interface PreviewDripNodeRequest {
  node_data: PreviewNodeData;
  play_id: string;
  companyId?: string;
}

export interface TemplateStructureItem {
  key: string;
  template: string;
  comments: string;
}

export interface TemplateResponseMappingItem {
  variable_name: string;
  value: string;
}

export interface PreviewDripNodeResponse {
  message: string;
  data: {
    template_response?: TemplateResponseItem[];
    variable_values?: Record<string, string>;
    template_structure?: TemplateStructureItem[];
    template_response_mapping?: TemplateResponseMappingItem[];
  };
}

export interface DripPreviewStreamResponse {
  job_id: string;
  payload: {
    intent: string;
    reason: string;
    company_domain: string;
    play_hypothesis: string;
    persona: {
      first_name: string;
      last_name: string;
      photo_urls: string[];
      current_employment: {
        designation: string;
        organization: {
          name: string;
          description: string;
          industries: string[];
          headquarter_location: unknown;
        };
      };
    };
    fast_mode: boolean;
  };
  status: string;
}

export interface DripPreviewStreamEventPayload {
  job_id: string;
  type: string; // e.g. "node_done"
  payload: DripPreviewGeneratedTemplate;
}

/** Drip preview API: full sequence message generation (v1/outreach/drip/{drip_id}/preview) */
export interface DripPreviewGeneratedTemplate {
  node_id: string;
  node_label: string;
  channel: OutreachChannel;
  step_type: OutreachStepType;
  template_id: string;
  template_response: TemplateResponseItem[];
  variable_values: Array<{ name: string; output: string }>;
  template_structure: TemplateStructureItem[];
  template_response_mapping: TemplateResponseMappingItem[];
}

export interface DripPreviewResponseData {
  drip_id: string;
  drip_name: string;
  company_domain: string;
  total_nodes: number;
  unique_generations: number;
  generated_count: number;
  error_count: number;
  generated_templates: DripPreviewGeneratedTemplate[];
  errors: unknown;
}

export interface DripPreviewResponse {
  message: string;
  data: DripPreviewResponseData;
  metadata: unknown;
}

// Types for the outreach templates API
export interface TemplateStats {
  reply_rate: number;
  total_time_days: number;
  channels_used: string[];
}
export interface OutreachTemplate {
  template_id: string;
  name: string;
  description: string;
  category: string;
  stats: TemplateStats;
  steps: TemplateStep[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OutreachTemplatesResponse {
  message: string;
  data: OutreachTemplate[];
  metadata: any;
}

// Types for template details API
export interface TemplateStep {
  step_number: number;
  step_name: string;
  channel: string;
  template_name: string;
  template_content: string;
  delay_days: number;
  delay_hours: number;
  subject: string | null;
  is_automated: boolean;
  variables: Record<string, string>;
}

export interface OutreachTemplateDetails {
  template_id: string;
  name: string;
  description: string;
  category: string;
  stats: TemplateStats;
  steps: TemplateStep[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OutreachTemplateDetailsResponse {
  message: string;
  data: OutreachTemplateDetails;
  metadata: any;
}

// Types for channel status API
export interface ChannelMetadata {
  last_sync?: string;
  [key: string]: unknown;
}

export interface ChannelStatus {
  channel_type: string;
  is_active: boolean;
  account_count: number;
  metadata: ChannelMetadata;
}

export interface ChannelsStatusResponse {
  message: string;
  data: {
    channels: ChannelStatus[];
  };
  metadata: any;
}

// Types for play-template-mappings API
export interface DraftPlayInfo {
  id: string;
  title: string;
}

export interface PlayInfo {
  play_id: string;
  play_title: string;
}

export interface TemplateInfo {
  template_id: string;
  template_name: string;
}

export interface PlayTemplateMapping {
  play: PlayInfo;
  template: TemplateInfo | null;
  channels: string[];
  campaign_id: string | null;
  decision_makers: number;
  emails_sent: number;
  linkedins_sent: number;
  created_at: string;
  updated_at: string;
}

/** Stats from v1/play-drip-mappings (used for stat grid; avoids per-play reachout-replies calls). */
export interface PlayDripMappingStatMetric {
  total: number;
  change: { value: number; percentage: number; is_positive: boolean };
  channels: null;
}

export interface PlayDripMappingStatsChannels {
  email: {
    sent: PlayDripMappingStatMetric;
    replied: PlayDripMappingStatMetric;
    response_rate: PlayDripMappingStatMetric;
  };
  linkedin: {
    connections_sent: PlayDripMappingStatMetric;
    messages_sent: PlayDripMappingStatMetric;
    inmails_sent: PlayDripMappingStatMetric;
    messages_replied: PlayDripMappingStatMetric;
    inmails_replied: PlayDripMappingStatMetric;
    response_rate: PlayDripMappingStatMetric;
  };
}

export interface PlayDripMappingStats {
  duration: string;
  play_id: string;
  channels: PlayDripMappingStatsChannels;
}

export interface PlayTemplateDripMapping {
  play: DraftPlayInfo;
  drip_id?: string | null;
  drip_name?: string | null;
  drip?: unknown;
  channels: string[];
  campaign_id: string | null;
  campaign?: { id: string; title: string; status: string };
  status?: string;
  decision_makers: number;
  emails_sent: number;
  linkedins_sent: number;
  /** When present, use for stat grid (emails sent, connections/inmails, response rates) instead of reachout-replies. */
  stats?: PlayDripMappingStats;
  created_at: string;
  updated_at: string;
}

export interface PlayTemplateMappingsResponse {
  message: string;
  data: PlayTemplateMapping[];
  metadata: any;
}

export interface PlayTemplateDripMappingsResponse {
  message: string;
  data: PlayTemplateDripMapping[];
  metadata: any;
}
export interface AssignPlayTemplateRequest {
  data: {
    play_id: string;
    template_id: string;
    template_name: string;
  };
  companyId: string;
}
export interface AssignPlayTemplateDripRequest {
  data: {
    play_id: string;
    drip_id: string;
    drip_name: string;
  };
  companyId: string;
}

export interface DeletePlayTemplateRequest {
  play_id: string;
}

export interface DeletePlayTemplateDripRequest {
  play_id: string;
}

// Types for grouped outbox API
export interface OutboxChannelStep {
  channel: string;
  type: string;
}

export interface OutboxTemplateSummary {
  id: string;
  name: string;
  description: string;
  category: string;
}

export interface OutboxPlaySummary {
  id: string;
  title: string;
  description?: string;
}

export interface GroupedOutboxItem {
  id: string;
  name: string;
  accounts: {
    total: number;
  };
  decision_makers: {
    total: number;
  };
  emails_sent: {
    total: number;
  };
  linkedins_sent: {
    total: number;
  };
  whatsapps_sent: {
    total: number;
  };
  reachout_channel: string[];
  stepwise_channel: OutboxChannelStep[];
  active_template: OutboxTemplateSummary | null;
  all_templates: OutboxTemplateSummary[];
  play: OutboxPlaySummary;
}

export interface GroupedOutboxResponse {
  message: string;
  data: GroupedOutboxItem[];
  metadata: any;
}

// OutboxConversation is now the same as UniboxItemResponse
export type OutboxConversation = UniboxItemResponse;

export interface OutboxConversationsResponse {
  message: string;
  data: UniboxItemResponse[];
  metadata: PaginationMetadata;
}

export type Condition = {
  condition_type: OutreachConditionType;
  field: string | null;
  operator: OutreachConditionOperator;
  expected_value: string | null;
  event_type: string | null;
};

export type NodeData = {
  template_title?: string;
  [key: string]: unknown;
};

export type VariableOverride = {
  variable_name: string;
  display_name: string;
  variable_definition: string;
  source: string;
  generation_prompt: string;
  examples: string[];
};

export type TemplateConfig = {
  template_id: string | null;
  variable_overrides?: VariableOverride[];
};

export type DripNode = {
  id: string;
  node_type: OutreachNodeType;
  channel: OutreachChannel;
  step_type: OutreachStepType;
  automation_mode: OutreachAutomationMode;
  template_config?: TemplateConfig;
  conditions?: Condition[];
  position: {
    x: number;
    y: number;
  };
  label: string;
};

export type DripEdge = {
  id: string;
  source: string;
  target: string;
  source_handle?: OutreachHandleType;
  edge_type: OutreachEdgeType;
  delay: {
    days?: number;
    hours?: number;
    minutes?: number;
  };
  label: string;
};

export type EntryConditions = {
  has_linkedin?: boolean;
  has_email?: boolean;
  has_phone?: boolean;
  has_whatsapp?: boolean;
};

export type CreateDripRequest = {
  name: string;
  description: string;
  entry_node_id: string;
  channels: string[];
  nodes: DripNode[];
  edges: DripEdge[];
  entry_conditions?: EntryConditions;
};

export type ApiNode = {
  id: string;
  node_type: OutreachNodeType;
  drip_node_id: string | null;
  channel: OutreachChannel;
  step_type: OutreachStepType;
  automation_mode: OutreachAutomationMode;
  template_config: TemplateConfig | null;
  conditions: Condition[];
  position: {
    x: number;
    y: number;
  };
  label: string;
  data: NodeData | null;
};

export type ApiEdge = {
  id: string;
  source: string;
  target: string;
  source_handle: OutreachHandleType | null;
  target_handle: OutreachHandleType | null;
  edge_type: OutreachEdgeType;
  delay: {
    days: number;
    hours: number;
    minutes: number;
  };
  label: string;
  animated: boolean;
};

export type TemplateDrip = {
  id: string;
  name: string;
  description: string;
  channels: string[];
  nodes: ApiNode[];
  edges: ApiEdge[];
  entry_node_id: string;
  tag?: string;
  /** Category from API; null maps to "Other" in UI */
  category?: string | null;
  /** When true, show AI Recommends badge */
  is_recommended?: boolean;
  /** Shown when is_recommended is true */
  recommendation_reasoning?: string | null;
};

export type TemplateDripResponse = {
  message: string;
  data: TemplateDrip[];
  metadata: any;
};

// Types for drip templates API
export interface DripTemplateOutputFormat {
  key: string;
  template: string;
  comments: string;
  max_length?: number;
}

export interface DripTemplateVariable {
  variable_name: string;
  display_name: string;
  variable_definition: string;
  source: "llm_generated" | "drip_variable" | "campaign" | "static";
  generation_prompt?: string;
  examples?: string[];
  feedbacks?: string[];
  default_value?: string;
  source_field?: string;
  is_required?: boolean;
}

export interface DripTemplatePlatformConstraints {
  max_subject_length: number | null;
  max_body_length: number | null;
  max_total_length: number | null;
  supports_html: boolean;
  supports_markdown: boolean;
  supports_attachments: boolean;
  supports_rich_media: boolean;
  line_break_handling: string | null;
  custom_constraints: Record<string, unknown>;
}

export interface DripTemplate {
  id: string;
  title: string;
  template_platform: string;
  description: string;
  output_format: DripTemplateOutputFormat[];
  prompt: string;
  variables_used: DripTemplateVariable[];
  platform_constraints: DripTemplatePlatformConstraints;
  tags: string[];
  category: string;
  /** "static" for user-created static templates; "auto" or omitted for AI/auto templates */
  template_type?: string;
  is_default: boolean;
  is_active: boolean;
  version: number;
  parent_template_id: string | null;
  published_by_user: string | null;
  published_by_company: string | null;
  usage_count: number;
  avg_performance_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface DripTemplateResponse {
  message?: string;
  data: DripTemplate[];
  metadata?: unknown;
}

/** Request body for creating a static drip template (POST /v1/outreach/templates) */
export interface CreateDripTemplateRequest {
  title: string;
  template_platform: string;
  description: string;
  output_format: Array<{ key: string; template: string; comments?: string }>;
  template_type: "static";
  tags?: string[];
  category?: string;
}

const PLAY_TEMPLATE_MAPPINGS_TAG = "PlayTemplateMappings";
const DRIP_TEMPLATES_LIST_TAG = "DripTemplatesList";
const PLAY_TEMPLATE_DRIP_MAPPINGS_TAG = "PlayTemplateDripMappings";

export interface UpdatePlayOutreachConfigAssignmentsRequest {
  play_id: string;
  companyId?: string;
  outreach_config_ids: string[];
}

// Reachout replies response – single type for the full payload
export interface ReachoutRepliesChange {
  value: number;
  percentage: number;
  is_positive: boolean;
}

export interface ReachoutRepliesMetric {
  total: number;
  change: ReachoutRepliesChange;
  channels: null;
}

export interface ReachoutRepliesResponse {
  duration: string;
  play_id: string;
  channels: {
    email: {
      sent: ReachoutRepliesMetric;
      replied: ReachoutRepliesMetric;
      response_rate: ReachoutRepliesMetric;
    };
    linkedin: {
      connections_sent: ReachoutRepliesMetric;
      messages_sent: ReachoutRepliesMetric;
      inmails_sent: ReachoutRepliesMetric;
      messages_replied: ReachoutRepliesMetric;
      inmails_replied: ReachoutRepliesMetric;
      response_rate: ReachoutRepliesMetric;
    };
    total: {
      sent: ReachoutRepliesMetric;
      replied: ReachoutRepliesMetric;
      response_rate: ReachoutRepliesMetric;
    };
  };
}

export interface LeadBreakdownSkipped {
  total: number;
  manual: number;
  automatic: number;
}

export interface LeadBreakdownResponse {
  play_id: string;
  in_sequence: number;
  completed: number;
  skipped: LeadBreakdownSkipped;
  not_started: number;
  total_leads: number;
}

export interface ActivityOverviewSeriesEmail {
  sent: number;
  replies: number;
}

export interface ActivityOverviewSeriesLinkedIn {
  connections: number;
  inmails: number;
  messages: number;
  message_replies: number;
  inmail_replies: number;
  profile_views: number;
  post_likes: number;
  post_comments: number;
}

export interface ActivityOverviewSeriesItem {
  date: string;
  email: ActivityOverviewSeriesEmail;
  linkedin: ActivityOverviewSeriesLinkedIn;
}

export interface ActivityOverviewResponse {
  duration: string;
  play_id: string;
  series: ActivityOverviewSeriesItem[];
}

export const outreachApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [
      PLAY_TEMPLATE_MAPPINGS_TAG,
      PLAY_TEMPLATE_DRIP_MAPPINGS_TAG,
      DRIP_TEMPLATES_LIST_TAG,
      OUTREACH_CONFIG_ASSIGN_TO_PLAY_TAG,
    ],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      getOutreachTemplates: build.query<OutreachTemplate[], { companyId?: string }>({
        query: ({ companyId }) => `/v1/outreach/templates${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: OutreachTemplatesResponse) => response.data,
      }),
      getChannelsStatus: build.query<ChannelStatus[], { companyId: string }>({
        query: ({ companyId }) => `/v1/outreach/channels/status${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: ChannelsStatusResponse) => response.data.channels,
      }),
      getPlayTemplateMappings: build.query<PlayTemplateMapping[], { companyId: string }>({
        query: ({ companyId }) => `/v1/play-template-mappings${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: PlayTemplateMappingsResponse) => response.data,
        providesTags: [PLAY_TEMPLATE_MAPPINGS_TAG],
      }),

      getPlayTemplateDripMappings: build.query<PlayTemplateDripMapping[], { companyId: string }>({
        query: ({ companyId }) => `/v1/play-drip-mappings${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: PlayTemplateDripMappingsResponse) => response.data,
        providesTags: [PLAY_TEMPLATE_DRIP_MAPPINGS_TAG],
      }),
      assignPlayTemplate: build.mutation<PlayTemplateMapping, AssignPlayTemplateRequest>({
        query: ({ companyId, data: { play_id, template_id } }) => ({
          url: `/v1/play-template-mapping?${companyId ? `company=${companyId}` : ""}`,
          method: "POST",
          body: { play_id, template_id },
        }),
        onQueryStarted: async (
          { companyId, data: { play_id, template_id, template_name } },
          { dispatch, queryFulfilled }
        ) => {
          const patchPlayTemplateMappings = dispatch(
            outreachApi.util.updateQueryData("getPlayTemplateMappings", { companyId: companyId }, (draft) => {
              const playIndex = draft.findIndex((play) => play.play.play_id === play_id);
              if (playIndex !== -1) {
                draft[playIndex].template = {
                  template_id: template_id,
                  template_name: template_name,
                };
              } else {
                draft.push({
                  play: {
                    play_id: play_id,
                    play_title: "",
                  },
                  template: {
                    template_id: template_id,
                    template_name: template_name,
                  },
                  channels: [],
                  campaign_id: null,
                  decision_makers: 0,
                  emails_sent: 0,
                  linkedins_sent: 0,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                });
              }
              return draft;
            })
          );
          try {
            await queryFulfilled;
          } catch (_error) {
            patchPlayTemplateMappings?.undo();
          }
        },
        transformResponse: (response: { message: string; data: PlayTemplateMapping; metadata: unknown }) =>
          response.data,
      }),

      assignPlayTemplateDrip: build.mutation<PlayTemplateMapping, AssignPlayTemplateDripRequest>({
        query: ({ companyId, data: { play_id, drip_id } }) => ({
          url: `/v1/play-drip-mappings?${companyId ? `company=${companyId}` : ""}`,
          method: "POST",
          body: { play_id, drip_id },
        }),
        onQueryStarted: async (
          { companyId, data: { play_id, drip_id, drip_name: _drip_name } },
          { dispatch, queryFulfilled }
        ) => {
          const patchPlayTemplateMappings = dispatch(
            outreachApi.util.updateQueryData("getPlayTemplateDripMappings", { companyId: companyId }, (draft) => {
              const playIndex = draft.findIndex(
                (m) => m.play?.id === play_id || (m.play as { play_id?: string })?.play_id === play_id
              );
              if (playIndex !== -1) {
                draft[playIndex].drip_id = drip_id;
                draft[playIndex].drip_name = _drip_name ?? draft[playIndex].drip_name;
              } else {
                draft.push({
                  play: {
                    id: play_id,
                    title: "",
                  },
                  drip_id: drip_id,
                  drip_name: _drip_name,
                  channels: [],
                  campaign_id: null,
                  decision_makers: 0,
                  emails_sent: 0,
                  linkedins_sent: 0,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                });
              }
              return draft;
            })
          );
          try {
            await queryFulfilled;
          } catch (_error) {
            patchPlayTemplateMappings?.undo();
          }
        },
        transformResponse: (response: { message: string; data: PlayTemplateMapping; metadata: unknown }) =>
          response.data,
      }),

      deletePlayTemplateDrip: build.mutation<void, DeletePlayTemplateDripRequest>({
        query: ({ play_id }) => ({
          url: `/v1/play-drip-mappings`,
          method: "DELETE",
          body: { play_id },
        }),
        invalidatesTags: [PLAY_TEMPLATE_DRIP_MAPPINGS_TAG],
      }),

      deletePlayTemplate: build.mutation<void, DeletePlayTemplateRequest>({
        query: ({ play_id }) => ({
          url: `/v1/play-template-mapping`,
          method: "DELETE",
          body: { play_id },
        }),
        invalidatesTags: [PLAY_TEMPLATE_MAPPINGS_TAG],
      }),

      updatePlayOutreachConfigAssignments: build.mutation<void, UpdatePlayOutreachConfigAssignmentsRequest>({
        query: (body) => ({
          url: "/v1/play-outreach-config-assignments",
          method: "PUT",
          body,
        }),
        // onQueryStarted: async ({ companyId, play_id, outreach_config_ids }, { dispatch, queryFulfilled }) => {
        //   const result = await dispatch(outreachConfigApi.endpoints.fetchOutreachConfigs.initiate({ companyId }));
        //   const outreachConfigs = result.data;
        //   // find the outreach configs and add them to the draft
        //   const outreachConfigsToAdd = outreachConfigs?.filter((config) => outreach_config_ids.includes(config.id)) ?? [];
        //   const patchResult = dispatch(outreachConfigApi.util.updateQueryData("fetchOutreachConfigAssignToPlay", { companyId, playId: play_id }, (draft: OutreachConfig[]) => {
        //     draft = outreachConfigsToAdd;
        //     return draft;
        //   }));
        //   try {
        //     await queryFulfilled;
        //   } catch {
        //     patchResult.undo();
        //   }
        // },
        invalidatesTags: (_result, _error, { play_id }) => [{ type: OUTREACH_CONFIG_ASSIGN_TO_PLAY_TAG, id: play_id }],
      }),

      getGroupedOutbox: build.query<GroupedOutboxItem[], { companyId?: string; play_id?: string }>({
        query: ({ companyId, play_id }) => {
          const params = new URLSearchParams();
          if (companyId) {
            params.append("company", companyId);
          }
          if (play_id) {
            params.append("play_id", play_id);
          }
          const qs = params.toString();
          return `/v1/outreach/outbox/grouped${qs ? `?${qs}` : ""}`;
        },
        transformResponse: (response: GroupedOutboxResponse) => response.data,
      }),
      getOutboxCampaignConversations: build.query<
        OutboxConversationsResponse,
        { campaignId: string; page?: number; companyId?: string; play_id?: string }
      >({
        query: ({ campaignId, page = 1, companyId, play_id }) => {
          const params = new URLSearchParams();
          params.append("page", page.toString());
          if (companyId) {
            params.append("company", companyId);
          }
          if (play_id) {
            params.append("play_id", play_id);
          }
          const qs = params.toString();
          return `/v1/outreach/outbox/${campaignId}/conversations${qs ? `?${qs}` : ""}`;
        },
      }),
      fetchTemplateDrip: build.query<TemplateDrip[], { companyId?: string }>({
        query: ({ companyId }) => `/v1/outreach/drips${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: TemplateDripResponse) => response.data,
      }),
      fetchDripTemplate: build.query<DripTemplate[], { companyId?: string }>({
        query: ({ companyId }) => `/v1/outreach/templates${companyId ? `?company=${companyId}` : ""}`,
        transformResponse: (response: DripTemplateResponse) => response.data,
        providesTags: [DRIP_TEMPLATES_LIST_TAG],
      }),
      createDripTemplate: build.mutation<DripTemplate, { companyId: string; data: CreateDripTemplateRequest }>({
        query: ({ companyId, data }) => ({
          url: `/v1/outreach/templates${companyId ? `?company=${companyId}` : ""}`,
          method: "POST",
          body: data,
        }),
        transformResponse: (response: { message?: string; data: DripTemplate; metadata?: unknown }) => response.data,
        invalidatesTags: [DRIP_TEMPLATES_LIST_TAG],
      }),
      createDrip: build.mutation<TemplateDrip, { companyId: string; drip: CreateDripRequest }>({
        query: ({ companyId, drip }) => ({
          url: `/v1/outreach/drips${companyId ? `?company=${companyId}` : ""}`,
          method: "POST",
          body: drip,
        }),
        transformResponse: (response: { message: string; data: TemplateDrip; metadata: unknown }) => response.data,
        onQueryStarted: async ({ companyId }, { dispatch, queryFulfilled }) => {
          try {
            const { data: newDrip } = await queryFulfilled;
            dispatch(
              outreachApi.util.updateQueryData("fetchTemplateDrip", { companyId }, (draft) => {
                draft.push(newDrip);
              })
            );
          } catch {
            // Handle error silently
          }
        },
      }),
      updateDrip: build.mutation<TemplateDrip, { companyId: string; drip: TemplateDrip }>({
        query: ({ companyId, drip }) => ({
          url: `/v1/outreach/drips/${drip.id}${companyId ? `?company=${companyId}` : ""}`,
          method: "PUT",
          body: drip,
        }),
        transformResponse: (response: { message: string; data: TemplateDrip; metadata: unknown }) => response.data,
        onQueryStarted: async ({ companyId, drip }, { dispatch, queryFulfilled }) => {
          const patchResult = dispatch(
            outreachApi.util.updateQueryData("fetchTemplateDrip", { companyId }, (draft) => {
              const index = draft.findIndex((d) => d.id === drip.id);
              if (index !== -1) {
                draft[index] = drip;
              }
            })
          );
          try {
            const { data: updatedDrip } = await queryFulfilled;
            dispatch(
              outreachApi.util.updateQueryData("fetchTemplateDrip", { companyId }, (draft) => {
                const index = draft.findIndex((d) => d.id === drip.id);
                if (index !== -1) {
                  draft[index] = updatedDrip;
                }
              })
            );
          } catch {
            patchResult.undo();
          }
        },
      }),
      previewDripNode: build.query<PreviewDripNodeResponse["data"], PreviewDripNodeRequest>({
        query: (payload) => {
          const { companyId, ...body } = payload;
          const url = `/v1/outreach/drip/node/preview${companyId ? `?company=${companyId}` : ""}`;
          return {
            url,
            method: "POST",
            body,
          };
        },
        transformResponse: (response: PreviewDripNodeResponse) => response.data,
        // Cache key only by fields that affect the generated preview (template + variables + channel).
        // Omits node id, position, label, conditions so cache is reused across nodes/slots.
        serializeQueryArgs: ({ queryArgs }: { queryArgs: PreviewDripNodeRequest }) => {
          const { node_data, play_id, companyId } = queryArgs;
          return JSON.stringify({
            play_id,
            companyId,
            channel: node_data.channel,
            step_type: node_data.step_type,
            template_config: node_data.template_config,
          });
        },
      }),
      fetchDripPreview: build.query<DripPreviewResponseData, { drip_id: string; companyId?: string }>({
        query: ({ drip_id, companyId }) => {
          const params = companyId ? `?company=${encodeURIComponent(companyId)}` : "";
          return `v1/outreach/drip/${encodeURIComponent(drip_id)}/preview${params}`;
        },
        transformResponse: (response: DripPreviewResponse) => response.data,
      }),
      startDripPreviewStream: build.mutation<
        DripPreviewStreamResponse,
        { drip_id: string; play_id: string; companyId?: string }
      >({
        query: ({ drip_id, play_id, companyId }) => {
          const params = new URLSearchParams({ play_id });
          if (companyId) params.append("company", companyId);
          return {
            url: `v2/outreach/drip/${encodeURIComponent(drip_id)}/preview/stream?${params.toString()}`,
            method: "GET",
          };
        },
      }),
      fetchReachoutReplies: build.query<
        ReachoutRepliesResponse,
        { play_id: string; duration: string; companyId?: string }
      >({
        query: ({ play_id, duration, companyId }) => {
          const params = new URLSearchParams({ play_id, duration });
          if (companyId) {
            params.append("company", companyId);
          }
          const qs = params.toString();
          return `v1/analytics/reachout-replies${qs ? `?${qs}` : ""}`;
        },
        transformResponse: (response: { data?: ReachoutRepliesResponse } & ReachoutRepliesResponse) =>
          response.data ?? response,
      }),

      fetchLeadBreakDown: build.query<LeadBreakdownResponse, { play_id: string; duration: string; companyId?: string }>(
        {
          query: ({ play_id, duration, companyId }) => {
            const params = new URLSearchParams({ play_id, duration });
            if (companyId) {
              params.append("company", companyId);
            }
            const qs = params.toString();
            return `/v1/analytics/lead-breakdown${qs ? `?${qs}` : ""}`;
          },
          transformResponse: (response: { data?: LeadBreakdownResponse } & LeadBreakdownResponse) =>
            response.data ?? response,
        }
      ),
      fetchActivityOverview: build.query<
        ActivityOverviewResponse,
        {
          play_id: string;
          duration: string;
          companyId?: string;
          outreach_config_id?: string;
          /** Optional list of metric names to include; when present, backend may filter. Pass visible metrics so toggling checkboxes triggers refetch. */
          metrics?: string[];
        }
      >({
        query: ({ play_id, duration, companyId, outreach_config_id, metrics }) => {
          const params = new URLSearchParams({ play_id, duration });
          if (companyId) {
            params.append("company", companyId);
          }
          if (outreach_config_id) {
            params.append("outreach_config_id", outreach_config_id);
          }
          if (metrics && metrics.length > 0) {
            metrics.forEach((m) => params.append("metrics", m));
          }
          const qs = params.toString();
          return `/v1/analytics/activity-over-lead${qs ? `?${qs}` : ""}`;
        },
        transformResponse: (response: { data?: ActivityOverviewResponse } & ActivityOverviewResponse) =>
          response.data ?? response,
      }),
    }),
  });

export const {
  useGetOutreachTemplatesQuery,
  useGetChannelsStatusQuery,
  useGetPlayTemplateMappingsQuery,
  useAssignPlayTemplateMutation,
  useDeletePlayTemplateMutation,
  useGetGroupedOutboxQuery,
  useGetOutboxCampaignConversationsQuery,
  useLazyGetOutboxCampaignConversationsQuery,
  useFetchTemplateDripQuery,
  useGetPlayTemplateDripMappingsQuery,
  useAssignPlayTemplateDripMutation,
  useDeletePlayTemplateDripMutation,
  useUpdatePlayOutreachConfigAssignmentsMutation,
  useFetchDripTemplateQuery,
  useCreateDripTemplateMutation,
  useCreateDripMutation,
  useUpdateDripMutation,
  usePreviewDripNodeQuery,
  useFetchDripPreviewQuery,
  useStartDripPreviewStreamMutation,
  useFetchReachoutRepliesQuery,
  useFetchLeadBreakDownQuery,
  useFetchActivityOverviewQuery,
  useLazyFetchActivityOverviewQuery,
} = outreachApi;
