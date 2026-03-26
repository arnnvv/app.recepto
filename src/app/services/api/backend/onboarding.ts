import backendApi from "@/app/store/api/backend";

import userApi from "./auth";

type Intent = {
  icp_definition?: string;
  // business_name?: string; // currently not present in the API
  // business_domain?: string;
  signals?: string[];
  keywords?: string[];
  _id?: string;
};

type OnBoardParams = {
  channel_id: string;
} & Intent;

type IntentResponse = {
  data: OnBoardParams[];
  message: string;
};

const onBoardingApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    onBoardUser: build.mutation<void, OnBoardParams>({
      query: ({ channel_id, icp_definition, signals, keywords }) => ({
        url: "/v1/intent",
        method: "POST",
        body: {
          channel_id,
          icp_definition: icp_definition ?? "Early stage saas founder, professional services company",
          signals: signals ?? [],
          keywords: keywords ?? [],
        },
      }),

      onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
        const patchResult = dispatch(
          userApi.util.updateQueryData("fetchUser", undefined, (user) => {
            // user.is_onboarded = true;
            return user;
          })
        );
        try {
          await queryFulfilled;
        } catch (error) {
          patchResult.undo();
        }
      },
    }),
    updateIntent: build.mutation<void, Intent>({
      query: ({ _id: intent_id, icp_definition, signals, keywords }) => ({
        url: `/v1/intent/${intent_id}`,
        method: "PUT",
        body: {
          icp_definition: icp_definition ?? "Early stage saas founder, professional services company",
          signals: signals ?? [],
          keywords: keywords ?? [],
        },
      }),

      onQueryStarted: async (args, { dispatch, queryFulfilled }): Promise<void> => {
        const { _id, icp_definition, signals, keywords } = args;
        const patchResult = dispatch(
          onBoardingApi.util.updateQueryData("fetchIntent", undefined, (draft) => {
            const index = draft.findIndex((l) => l._id === _id);
            if (index !== -1) {
              draft[index].icp_definition = icp_definition ?? draft[index].icp_definition;
              draft[index].signals = signals ?? draft[index].signals;
              draft[index].keywords = keywords ?? draft[index].keywords;
            }
            return draft;
          })
        );
        try {
          await queryFulfilled;
        } catch (error) {
          patchResult.undo();
        }
      },
    }),
    fetchIntent: build.query<OnBoardParams[], void>({
      query: () => "/v1/intent",
      transformResponse: (response: IntentResponse) => response.data,
    }),
  }),
});

export const { useOnBoardUserMutation, useFetchIntentQuery, useUpdateIntentMutation } = onBoardingApi;
export default onBoardingApi;
