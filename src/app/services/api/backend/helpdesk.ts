import backendApi from "@/app/store/api/backend";

import { HELPDESK_CHATS_TAG } from "@utils/constants/api-tags";

export type HelpdeskMessageParams = {
  message: string;
};

export type HelpdeskMessage = {
  message: string;
  user_sent: boolean;
};

type HelpdeskMessageResponse = {
  data: HelpdeskMessage[];
  message: string;
};

const helpdeskApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [HELPDESK_CHATS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchHelpdeskHistory: build.query<HelpdeskMessage[], void>({
        query: () => "/v1/helpdesk/history",
        transformResponse: (response: HelpdeskMessageResponse) => response.data,

        providesTags: [HELPDESK_CHATS_TAG],
      }),
      postHelpdeskMessage: build.mutation<void, HelpdeskMessageParams>({
        query: ({ message }) => ({
          url: "/v1/helpdesk/message",
          method: "POST",
          body: {
            message,
          },
        }),

        // onQueryStarted: async (args, { dispatch, queryFulfilled }) => {
        //   const { message } = args;
        //   const patchResult = dispatch(
        //     helpdeskApi.util.updateQueryData("fetchHelpdeskHistory", undefined, (history) => {
        //       const userMessage: HelpdeskMessage = {
        //         message,
        //         user_sent: true,
        //       };
        //       history.push(userMessage);
        //     })
        //   );
        //   try {
        //     await queryFulfilled;
        //   } catch (error) {
        //     patchResult.undo();
        //   }
        // },
      }),
    }),
  });

export const { useFetchHelpdeskHistoryQuery, usePostHelpdeskMessageMutation } = helpdeskApi;
export default helpdeskApi;
