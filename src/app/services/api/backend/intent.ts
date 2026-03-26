import backendApi from "@/app/store/api/backend";

export type IntentICPDefinition = {
  funding_stage: string[];
  icp_comp_size: string[];
  industries: string[];
  buyer_roles: string[];
};

export type SignalItem = {
  signal: string;
  classified_by: "user" | "ai";
  sub_category: string;
  confidence: number;
};

export type SignalClassification = {
  active_buying?: SignalItem[];
  problem_and_need?: SignalItem[];
  vendor_dissatisfaction?: SignalItem[];
};

export type Intent = {
  icp_definition?: IntentICPDefinition;
  signal_classification?: SignalClassification;
  signals?: string[];
  keywords?: string[];
  triggers?: string[];
  deep_triggers?: string[];
  allowed_triggers?: string[];
  allowed_industries?: string[];
  allowed_buyer_roles?: string[];
  allowed_funding?: string[];
  allowed_sizes?: string[];
  _id?: string;
};

type IntentResponse = {
  data: Intent;
  message: string;
};

type UpdateIntentParams = Intent & { companyId?: string };

const intentgApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    updateIntentData: build.mutation<void, UpdateIntentParams>({
      query: ({ keywords, signal_classification, companyId }) => {
        const body: Partial<Intent> = {};

        if (signal_classification !== undefined) {
          body.signal_classification = signal_classification;
        }
        if (keywords !== undefined) {
          body.keywords = keywords;
        }
        return {
          url: `/v1/intent${companyId ? `?company=${companyId}` : ""}`,
          method: "PATCH",
          body,
        };
      },

      onQueryStarted: async (args, { dispatch, queryFulfilled }): Promise<void> => {
        const { icp_definition, signal_classification, signals, keywords, triggers, deep_triggers, companyId } = args;
        const patchResult = dispatch(
          intentgApi.util.updateQueryData("fetchIntentData", companyId, (draft) => {
            if (icp_definition !== undefined) {
              draft.icp_definition = icp_definition;
            }
            if (signal_classification !== undefined) {
              draft.signal_classification = signal_classification;
            }
            if (signals !== undefined) {
              draft.signals = signals;
            }
            if (keywords !== undefined) {
              draft.keywords = keywords;
            }
            if (triggers !== undefined) {
              draft.triggers = triggers;
            }
            if (deep_triggers !== undefined) {
              draft.deep_triggers = deep_triggers;
            }
            return draft;
          })
        );
        try {
          await queryFulfilled;
        } catch (_error) {
          patchResult.undo();
        }
      },
    }),
    fetchIntentData: build.query<Intent, string | undefined>({
      query: (companyId?: string) => `/v1/intent${companyId ? `?company=${companyId}` : ""}`,
      transformResponse: (response: IntentResponse) => response.data,
    }),
  }),
});

export const { useFetchIntentDataQuery, useUpdateIntentDataMutation } = intentgApi;
export default intentgApi;
