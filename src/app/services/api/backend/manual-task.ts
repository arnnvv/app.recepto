import backendApi from "@store/api/backend";
import { GroupedManualTask } from "@app/types";

export const manualTaskApi = backendApi.enhanceEndpoints({}).injectEndpoints({
  endpoints: (build) => ({
    getManualTasksGrouped: build.query<GroupedManualTask[], { companyId?: string }>({
      query: ({ companyId }) => `/v1/campaign/manual-tasks/grouped${companyId ? `?company=${companyId}` : ""}`,
      transformResponse: (response: { data: GroupedManualTask[] }) => response.data,
    }),
  }),
});

export const { useGetManualTasksGroupedQuery } = manualTaskApi;
