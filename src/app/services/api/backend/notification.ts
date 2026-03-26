import backendApi from "@app/store/api/backend";
import { DailyMetrics } from "@app/types";

const notificationApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    fetchDailyMetrics: build.query<DailyMetrics, void>({
      query: () => "/v1/analytics/daily-metrics",
      transformResponse: (response: { data: DailyMetrics }) => response.data,
    }),
  }),
});

export const { useFetchDailyMetricsQuery } = notificationApi;
