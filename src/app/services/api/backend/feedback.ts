import backendApi from "@/app/store/api/backend";

type FeedbackParams = {
  feedback: string;
};

const feedbackApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    generalFeedback: build.mutation<void, FeedbackParams>({
      query: ({ feedback }) => ({
        url: "/v1/user/feedback",
        method: "POST",
        body: {
          feedback: feedback,
        },
      }),
    }),
    leadFeedback: build.mutation<void, FeedbackParams>({
      query: ({ feedback }) => ({
        url: "/docs",
        method: "PATCH",
        body: {
          feedback: feedback,
        },
      }),
    }),
  }),
});

export const { useGeneralFeedbackMutation, useLeadFeedbackMutation } = feedbackApi;
export default feedbackApi;
