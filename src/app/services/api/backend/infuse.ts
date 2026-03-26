import { EnrichedContactsResponse, ManualEnrichedOrganization, ManualEnrichedPersona } from "@app/types";
import backendApi from "@store/api/backend";

import { populateInfusedPersonas } from "../utils/lead-cta-utils";
import { UPDATE_LEADS_TAG } from "@utils/constants/api-tags";
import { INFUSE_TAG } from "@utils/constants/api-tags";
import leadsApi from "./leads";

type FetchInfusedContactsResponse = {
  message: string;
  data: EnrichedContactsResponse;
};

type AddLeadCtaBody = {
  persona: ManualEnrichedPersona[];
  organization: ManualEnrichedOrganization[];
};

const infuseApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [INFUSE_TAG, UPDATE_LEADS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchInfusedContacts: build.query<EnrichedContactsResponse, { leadId: string }, FetchInfusedContactsResponse>({
        query: ({ leadId }) => `/v1/lead/unlocked/${leadId}/contacts`,

        providesTags: (_, __, { leadId }) => [{ type: INFUSE_TAG, id: leadId }],
        transformResponse: (response) => {
          response.data.data.persona = populateInfusedPersonas(response.data.data.persona);
          return response.data;
        },
      }),
      addLeadCta: build.mutation<void, { leadId: string; cta: AddLeadCtaBody; short_code: string }>({
        query: ({ leadId, cta }) => ({
          url: `/v1/leads/unlocked/${leadId}/cta`,
          method: "POST",
          body: cta,
        }),

        onQueryStarted: async ({ leadId }, { dispatch, queryFulfilled }) => {
          try {
            await queryFulfilled;
            dispatch(leadsApi.util.invalidateTags([{ type: UPDATE_LEADS_TAG, id: leadId }]));
          } catch {}
        },
        invalidatesTags: (_, __, { leadId }) => [{ type: INFUSE_TAG, id: leadId }],
      }),
    }),
  });

export const { useFetchInfusedContactsQuery, useAddLeadCtaMutation } = infuseApi;
export default infuseApi;
