import type {
  OutreachActivityProspectBlock,
  OutreachActivityResponse,
  OutreachActivityThreadItem,
} from "@app/types/model/outreach-activity";
import backendApi from "@store/api/backend";

/** Flattens thread_items from all prospect blocks and sorts by created_at descending */
export function getFlattenedThreadItems(blocks: OutreachActivityProspectBlock[]): OutreachActivityThreadItem[] {
  const items = blocks.flatMap((block) => block.thread_items);
  return [...items].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export const leadActivityTimelineApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    /**
     * Outreach activity for the Activity Details tab.
     * GET /v1/lead/:leadId/outreach-activity
     */
    getOutreachActivity: build.query<OutreachActivityProspectBlock[], { leadId: string }>({
      query: ({ leadId }) => ({
        url: `/v1/lead/${leadId}/outreach-activity`,
        method: "GET",
      }),
      transformResponse: (response: OutreachActivityResponse) => response.data,
    }),
  }),
});

export const { useGetOutreachActivityQuery } = leadActivityTimelineApi;
export default leadActivityTimelineApi;
