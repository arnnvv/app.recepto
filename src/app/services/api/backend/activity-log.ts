import { ProspectActivityLogEntry } from "@app/types/model/activity-log";
import backendApi from "@store/api/backend";

export const activityLogApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    getActivityLog: build.query<ProspectActivityLogEntry[], { leadId: string }>({
      query: ({ leadId }) => ({
        url: `/v1/lead/${leadId}/outreach-activity-log`,
        method: "GET",
      }),
      transformResponse: (response: { data: ProspectActivityLogEntry[] }) => response.data,
    }),
  }),
});

export const { useGetActivityLogQuery } = activityLogApi;
export default activityLogApi;
