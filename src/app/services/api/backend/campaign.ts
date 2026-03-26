import {
  Campaign,
  CampaignStats,
  IndividualCampaignStats,
  CampaignConfig,
  CampaignAccount,
  FetchCampaignAccountsParams,
  Plays,
} from "@app/types";
import { PaginationMetadata } from "@app/services/api/backend/leads";
import backendApi from "@store/api/backend";
import userApi from "./auth";
import playsApi from "./plays";
import { outreachApi } from "./outreach";
import { SalesLeadStatusEnum } from "@utils/constants";

/** Response data from PATCH /v1/campaign-status */
export type CampaignStatusUpdateData = {
  id: string;
  status: "active" | "inactive";
  name?: string;
  client_id?: string;
  outreach_template_id?: string | null;
  backend_campaign_mapper_id?: string;
  outreach_config_ids?: string[];
  metrics?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
};

export type OrgUser = {
  id: string;
  name: string;
  role: string;
  disabled: boolean;
  is_active: boolean;
  photo_url: string | null;
};

export type CampaignAccountBatch = {
  data: CampaignAccount[];
  page: number;
  metadata: PaginationMetadata;
};

export type ManualTaskApiResponse = {
  id: string;
  task: string;
  play: {
    company: string;
    /** Play instance ID - use for play color generation */
    id?: string;
    priority: "low" | "medium" | "high";
  };
  priority: "low" | "medium" | "high";
  leads: number;
  total_leads: number;
  completed_leads: number;
  due_since: string;
  sequence: number;
  channel: "linkedin" | "phone" | "email" | "sms";
};

export type ManualTasksBatch = {
  data: ManualTaskApiResponse[];
  metadata: PaginationMetadata;
};

export type TaskProspectApiResponse = {
  id: string;
  name: string;
  company: string;
  title: string;
  lead_short_code: string;
  task_status: "pending" | "completed" | "skipped";
  emails?: string[];
  linkedins?: string[];
  phone_numbers?: string[];
  linkedin_url: string;
  notes?: string;
  latest_activity_at: string;
  photo_url: string | null;
  completed_by: { id: string; name: string; photo_url: string | null };
  due_date?: string;
};

export type TaskProspectsBatch = {
  data: TaskProspectApiResponse[];
  metadata: PaginationMetadata;
};

export type UpdateTaskProspectStatusRequest = {
  prospectId: string;
  status?: "pending" | "completed" | "skipped";
  notes?: string;
  taskId?: string;
};

export type CampaignAccountSearchResult = {
  company_details: {
    name: string;
    description: string;
    images?: string[];
    is_matched: boolean;
  };
  personas: Array<{
    name: string;
    images: string[];
    is_matched: boolean;
  }>;
  campaign_name?: string;
  /** Campaign ID (1:1 with play instance) - use for play color generation */
  campaign_id?: string;
  short_code: string;
};

export type CampaignAccountSearchResponse = {
  data: CampaignAccountSearchResult[];
  metadata: PaginationMetadata;
};

export type CampaignUpdatesResponse = {
  emails_sent: {
    total: number;
    change: {
      value: number;
      is_positive: boolean;
    };
  };
  email_replies: {
    total: number;
    change: {
      value: number;
      is_positive: boolean;
    };
  };
  linkedin_message_sent: {
    total: number;
    change: {
      value: number;
      is_positive: boolean;
    };
  };
  linkedin_connection_sent: {
    total: number;
    change: {
      value: number;
      is_positive: boolean;
    };
  };
  linkedin_replies: {
    total: number;
    change: {
      value: number;
      is_positive: boolean;
    };
  };
};

const campaignApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    getGlobalCampaignStats: build.query<CampaignStats, { companyId: string }>({
      query: ({ companyId }) => `/v1/campaign/stats?company=${companyId}`,

      transformResponse: (response: { data: CampaignStats }) => response.data,
    }),
    updateCampaignCredits: build.mutation<void, { companyId: string; credit: number }>({
      query: ({ companyId, credit }) => ({
        url: `/v1/campaign?company=${companyId}`,
        method: "PATCH",
        body: { updated_credit_commitment: credit },
      }),
      onQueryStarted: async ({ companyId, credit }, { queryFulfilled, dispatch }) => {
        const patchResult = dispatch(
          campaignApi.util.updateQueryData("getGlobalCampaignStats", { companyId }, (draft) => {
            draft.credits_per_week.current = credit;
          })
        );
        try {
          await queryFulfilled;
        } catch (error) {
          console.error(error);
          patchResult.undo();
        }
      },
    }),
    getCampaignList: build.query<Campaign[], { companyId: string }>({
      query: ({ companyId }) => `/v1/campaign?company=${companyId}`,

      transformResponse: (response: { data: Campaign[] }) => response.data,
    }),
    getCampaignStats: build.query<IndividualCampaignStats, { campaignId: string; companyId?: string }>({
      query: ({ campaignId, companyId }) => {
        const params = companyId ? `?company=${companyId}` : "";
        return `/v1/campaign/${campaignId}/stats${params}`;
      },
      transformResponse: (response: { data: IndividualCampaignStats }) => response.data,
    }),
    getCampaignConfig: build.query<CampaignConfig, { campaignId: string; companyId?: string }>({
      query: ({ campaignId, companyId }) => {
        const params = companyId ? `?company=${companyId}` : "";
        return `/v1/campaign/${campaignId}/config${params}`;
      },
      transformResponse: (response: { data: CampaignConfig }) => response.data,
    }),
    getCampaignAccountsList: build.query<CampaignAccountBatch, FetchCampaignAccountsParams>({
      query: ({
        campaignId,
        companyId,
        page = 1,
        searchQuery = "",
        campaignLocationFilter,
        campaignUserFilter,
        campaignLeadStatusFilter,
        campaignContactFilter,
      }) => {
        const params = new URLSearchParams();
        if (companyId) {
          params.append("company", companyId);
        }
        if (page) {
          params.append("page", page.toString());
        }
        if (searchQuery) {
          params.append("query", searchQuery);
        }
        if (campaignLocationFilter && campaignLocationFilter.length > 0) {
          params.append("locations", campaignLocationFilter.join(","));
        }
        if (campaignUserFilter && campaignUserFilter.length > 0) {
          params.append("unlocked_by_ids", campaignUserFilter.join(","));
        }
        if (campaignLeadStatusFilter && campaignLeadStatusFilter !== SalesLeadStatusEnum.ALL) {
          params.append("status", campaignLeadStatusFilter);
        }
        if (campaignContactFilter && campaignContactFilter.length > 0) {
          params.append("has_cta", campaignContactFilter.join(","));
        }
        const queryString = params.toString();
        return `/v1/campaign/${campaignId}/accounts${queryString ? `?${queryString}` : ""}`;
      },

      transformResponse: (response: { data: CampaignAccount[]; metadata: PaginationMetadata }, _, args) => ({
        data: response.data,
        metadata: response.metadata,
        page: args.page ?? 1,
      }),
    }),
    chatWithAI: build.mutation<Campaign, { message: { query: string; reply: string }[] }>({
      query: ({ message }) => ({
        url: `/v1/chatbot/response`,
        method: "POST",
        body: { responses: message },
      }),
      transformResponse: (response: { data: Campaign }) => response.data,

      onQueryStarted: async (_, { queryFulfilled, dispatch, getState }) => {
        const { data: campaign } = await queryFulfilled;
        const user = userApi.endpoints.fetchUser.select()(getState());
        if (!user.data?.company?.id) return;
        dispatch(
          campaignApi.util.updateQueryData("getCampaignList", { companyId: user.data?.company?.id }, (draft) => {
            draft.push(campaign);
          })
        );
      },
    }),
    fetchOrgUsers: build.query<OrgUser[], void>({
      query: () => "/v1/company/team",
      transformResponse: (response: { data: OrgUser[] }) => response.data,
    }),
    getManualTasks: build.query<ManualTasksBatch, { page?: number; company_id?: string }>({
      query: ({ page = 1, company_id }) => {
        const params = new URLSearchParams();
        params.append("page", page.toString());
        if (company_id) {
          params.append("company", company_id);
        }
        const queryString = params.toString();
        return `/v1/campaign/manual-tasks?${queryString}`;
      },
      transformResponse: (response: { data: ManualTaskApiResponse[]; metadata: PaginationMetadata }) => ({
        data: response.data,
        metadata: response.metadata,
      }),
    }),
    getTaskProspects: build.query<TaskProspectsBatch, { taskId: string; page?: number }>({
      query: ({ taskId }) => {
        return `/v1/campaign/manual-tasks/${taskId}/prospects`;
      },
      transformResponse: (response: { data: TaskProspectApiResponse[]; metadata: PaginationMetadata }) => ({
        data: response.data,
        metadata: response.metadata,
      }),
    }),
    updateTaskProspectStatus: build.mutation<void, UpdateTaskProspectStatusRequest>({
      query: ({ prospectId, status, notes, taskId }) => {
        const body: {
          prospect_id: string;
          status?: "pending" | "completed" | "skipped";
          task_id?: string;
          notes?: string;
        } = {
          prospect_id: prospectId,
        };

        if (status) {
          body.status = status;
        }

        if (taskId) {
          body.task_id = taskId;
        }

        if (notes && notes.trim()) {
          body.notes = notes;
        }

        return {
          url: `/v1/campaign/manual-tasks/prospects/status`,
          method: "PATCH",
          body,
        };
      },
      async onQueryStarted({ taskId, prospectId, status, notes }, { dispatch, queryFulfilled }) {
        let patchResult: { undo: () => void } | undefined;
        if (taskId) {
          patchResult = dispatch(
            campaignApi.util.updateQueryData("getTaskProspects", { taskId }, (draft) => {
              const idx = draft.data.findIndex((p) => p.id === prospectId);
              if (idx !== -1) {
                if (status) {
                  draft.data[idx].task_status = status;
                }
                if (notes !== undefined) {
                  draft.data[idx].notes = notes || undefined;
                }
              }
              return draft;
            })
          );
        }

        try {
          await queryFulfilled;
        } catch (_e) {
          if (patchResult) patchResult.undo();
        }
      },
    }),
    assignCampaignTemplate: build.mutation<void, { templateId: string; campaignId: string }>({
      query: ({ templateId, campaignId }) => ({
        url: `/v1/campaign/template`,
        method: "POST",
        body: {
          template_id: templateId,
          campaign_id: campaignId,
        },
      }),
      // Cache updates are handled in the component via manual refetch
    }),
    searchCampaignAccounts: build.query<CampaignAccountSearchResponse, { search: string; companyId: string }>({
      query: ({ search, companyId }) => {
        const params = new URLSearchParams();
        params.append("search", search);
        params.append("company", companyId);
        return `/v1/campaign/accounts?${params.toString()}`;
      },
      transformResponse: (response: {
        message: string;
        data: CampaignAccountSearchResult[];
        metadata: PaginationMetadata;
      }) => ({
        data: response.data,
        metadata: response.metadata,
      }),
    }),
    getCampaignUpdates: build.query<CampaignUpdatesResponse, { companyId: string }>({
      query: ({ companyId }) => `/v1/campaign/updates?company=${companyId}`,
      transformResponse: (response: { data?: CampaignUpdatesResponse } | CampaignUpdatesResponse) => {
        // Handle both wrapped and direct response formats
        if ("data" in response && response.data) {
          return response.data;
        }
        return response as CampaignUpdatesResponse;
      },
    }),
    updateCampaignStatus: build.mutation<
      CampaignStatusUpdateData,
      { play_id: string; status: string; companyId?: string }
    >({
      query: ({ play_id, status }) => ({
        url: "/v1/campaign-status",
        method: "PATCH",
        body: { play_id, status },
      }),
      transformResponse: (response: { message?: string; data: CampaignStatusUpdateData }) => response.data,
      onQueryStarted: async (arg, { dispatch, queryFulfilled }) => {
        let patchResults: Array<{ undo: () => void }> = [];
        try {
          const { data } = await queryFulfilled;
          const isActive = data.status === "active";
          const instanceId = data.id ?? arg.play_id;
          if (arg.companyId) {
            const activeStates: (undefined | boolean)[] = [undefined, true];
            patchResults = activeStates.map((activeState) =>
              dispatch(
                playsApi.util.updateQueryData(
                  "getCompanyPlays",
                  { companyId: arg.companyId, active: activeState },
                  (draft: Plays[]) => {
                    const playIndex = draft.findIndex((play) =>
                      play.instances?.some((instance) => instance.id === instanceId || instance.id === arg.play_id)
                    );
                    if (playIndex !== -1 && draft[playIndex].instances) {
                      draft[playIndex].instances.forEach((instance) => {
                        if (instance.id === instanceId || instance.id === arg.play_id) {
                          instance.is_active = isActive;
                        }
                      });
                    }
                    return draft;
                  }
                )
              )
            );
            const patchPlays = dispatch(
              playsApi.util.updateQueryData("getPlays", { companyId: arg.companyId }, (draft: Plays[]) => {
                const playIndex = draft.findIndex((play) =>
                  play.instances?.some((instance) => instance.id === instanceId || instance.id === arg.play_id)
                );
                if (playIndex !== -1 && draft[playIndex].instances) {
                  draft[playIndex].instances.forEach((instance) => {
                    if (instance.id === instanceId || instance.id === arg.play_id) {
                      instance.is_active = isActive;
                    }
                  });
                }
                return draft;
              })
            );
            patchResults = [patchPlays, ...patchResults];
          } else {
            dispatch(playsApi.util.invalidateTags(["Plays"]));
          }
          if (arg.companyId) {
            const patchDripMappings = dispatch(
              outreachApi.util.updateQueryData("getPlayTemplateDripMappings", { companyId: arg.companyId }, (draft) => {
                const mapping = draft.find((m) => m.play.id === arg.play_id);
                if (mapping) {
                  mapping.status = data.status;
                }
              })
            );
            patchResults.push(patchDripMappings);
          } else {
            dispatch(outreachApi.util.invalidateTags(["PlayTemplateDripMappings"]));
          }
        } catch {
          patchResults.forEach((pr) => pr?.undo());
        }
      },
    }),
  }),
});

export const {
  useGetGlobalCampaignStatsQuery,
  useUpdateCampaignCreditsMutation,
  useGetCampaignListQuery,
  useGetCampaignStatsQuery,
  useGetCampaignConfigQuery,
  useGetCampaignAccountsListQuery,
  useLazyGetCampaignAccountsListQuery,
  useChatWithAIMutation,
  useFetchOrgUsersQuery,
  useGetManualTasksQuery,
  useGetTaskProspectsQuery,
  useUpdateTaskProspectStatusMutation,
  useAssignCampaignTemplateMutation,
  useSearchCampaignAccountsQuery,
  useLazySearchCampaignAccountsQuery,
  useGetCampaignUpdatesQuery,
  useUpdateCampaignStatusMutation,
} = campaignApi;
export default campaignApi;
