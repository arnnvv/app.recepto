import { Company, Group } from "@app/types";
import backendApi from "@app/store/api/backend";
import { setAllowedGroups } from "@store/slices/whatsapp";

import { ALLOWED_GROUPS_TAG, GROUPS_TAG } from "@utils/constants/api-tags";

type GroupResponse = {
  message: string;
  data: Group[];
};

type SetAllowedGroupPayload = {
  groups: string[];
  channelId: string;
};

type FetchGroupParams = {
  channelId: string;
  activeCompany?: Company;
};

const groupsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [ALLOWED_GROUPS_TAG, GROUPS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchGroups: build.query<Group[], string>({
        query: (channelId: string) => `/v1/channel/whatsapp/${channelId}/all_groups`,
        transformResponse: (response: GroupResponse) => response.data,
        onQueryStarted: async (channelId, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            dispatch(
              setAllowedGroups({
                id: channelId,
                allowedGroups: data,
              })
            );
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },
        providesTags: [GROUPS_TAG],
      }),
      fetchAllowedGroups: build.query<Group[], FetchGroupParams>({
        query: ({ channelId, activeCompany }) => {
          if (activeCompany) return `/v1/channel/whatsapp/allowed_groups?company=${activeCompany?.id}`;
          return `/v1/channel/whatsapp/${channelId}/allowed_groups`;
        },
        transformResponse: (response: GroupResponse) => response.data,
        onQueryStarted: async ({ channelId }, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            dispatch(
              setAllowedGroups({
                id: channelId,
                allowedGroups: data,
              })
            );
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },

        providesTags: [ALLOWED_GROUPS_TAG],
      }),
      setAllowedGroups: build.mutation<void, SetAllowedGroupPayload>({
        query: ({ groups, channelId }) => ({
          url: `/v1/channel/whatsapp/${channelId}/allowed_groups`,
          method: "PUT",
          body: { group_id: groups },
        }),

        invalidatesTags: [ALLOWED_GROUPS_TAG],
      }),
    }),
  });

export const { useFetchGroupsQuery, useSetAllowedGroupsMutation, useFetchAllowedGroupsQuery } = groupsApi;
export default groupsApi;
