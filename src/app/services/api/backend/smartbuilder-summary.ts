import { CampaignAccount } from "@app/types";
import { SmartBuilderStats } from "@app/types/model/smartbuilder-summary";
import backendApi from "@store/api/backend";
import { PaginationMetadata } from "./leads";

type SmartBuilderCampaign = CampaignAccount;
type SmartBuilderCampaignBatch = {
  data: SmartBuilderCampaign[];
  metadata: PaginationMetadata;
  page: number;
};

const campaignSummaryApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    fetchSmartBuilderStats: build.query<SmartBuilderStats, { companyId: string }>({
      query: ({ companyId }) => `/v1/campaign/updates?company=${companyId}`,
      transformResponse: (response: { data: SmartBuilderStats }) => {
        return response.data;
      },
    }),

    fetchSmartBuilderCampaigns: build.query<
      SmartBuilderCampaignBatch,
      { campaignId?: string; page?: number; companyId: string }
    >({
      query: ({ campaignId, page = 1, companyId }) =>
        `v1/campaign/agent-updates?campaign=${campaignId}&page=${page}&company=${companyId}`,
      transformResponse: (response: SmartBuilderCampaignBatch, _, args) => {
        return {
          data: response.data,
          page: args.page ?? 1,
          metadata: response.metadata,
        };
      },
    }),
  }),
});

export const {
  useFetchSmartBuilderStatsQuery,
  useFetchSmartBuilderCampaignsQuery,
  useLazyFetchSmartBuilderCampaignsQuery,
} = campaignSummaryApi;
