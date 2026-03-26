import { Comment, FetchCampaignAccountsParams } from "@app/types";
import backendApi from "@store/api/backend";
import userApi from "./auth";
import campaignApi from "./campaign";
import { updateCampaignAccount } from "@store/slices/campaign-accounts";
import { parseQueryString } from "../utils";
import { AppState } from "@store";

type CommentParams = {
  leadId: string;
  comment: string;
  commentId: string;
};

const commentApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    fetchComments: build.query<Comment[], { leadId: string }>({
      query: ({ leadId }) => `/v1/lead/unlocked/${leadId}/comment`,

      transformResponse: (response: { data: Comment[] }) => response.data,
    }),
    addComment: build.mutation<Comment, CommentParams, { data: Comment }>({
      query: ({ leadId, comment }) => ({
        url: `/v1/lead/unlocked/comment`,
        method: "POST",
        body: { comment, lead_id: leadId, comment_id: "" },
      }),

      onQueryStarted: async (args, { queryFulfilled, dispatch, getState }) => {
        const user = userApi.endpoints.fetchUser.select()(getState());
        const state = getState() as AppState;
        const allCampaignsQueries = state[campaignApi.reducerPath]?.queries || {};
        const campaignCacheKeys = Object.keys(allCampaignsQueries);
        const campaignCacheArgs = parseQueryString<FetchCampaignAccountsParams>(
          campaignCacheKeys,
          "getCampaignAccountsList"
        );

        dispatch(updateCampaignAccount({ lead_id: args.leadId, comments: args.comment }));

        const { data } = await queryFulfilled;

        const patchResult = dispatch(
          commentApi.util.updateQueryData("fetchComments", { leadId: args.leadId }, (draft) => {
            draft.unshift({
              id: data.id,
              comment: args.comment,
              author: {
                name: user.data?.name ?? "Unknown User",
                photo_url: user.data?.photo_url ?? "",
              },
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });
          })
        );

        const campaignPatchResults = campaignCacheArgs.map((cachecArg) => {
          return dispatch(
            campaignApi.util.updateQueryData("getCampaignAccountsList", cachecArg, (draft) => {
              const index = draft.data.findIndex((c) => c.lead_id === args.leadId);
              if (index !== -1) {
                draft.data[index].comments = args.comment ?? draft.data[index].comments;
              }
              return draft;
            })
          );
        });
        try {
          await queryFulfilled;
        } catch (_error) {
          patchResult.undo();
          campaignPatchResults.forEach((patchResult) => patchResult?.undo());
        }
      },

      transformResponse: (response: { data: Comment }) => response.data,
    }),
    updateComment: build.mutation<void, CommentParams>({
      query: ({ leadId, comment, commentId }) => ({
        url: `/v1/lead/unlocked/comment`,
        method: "PATCH",
        body: { comment, lead_id: leadId, comment_id: commentId },
      }),

      onQueryStarted: async (args, { queryFulfilled, dispatch }) => {
        const patchResult = dispatch(
          commentApi.util.updateQueryData("fetchComments", { leadId: args.leadId }, (draft) => {
            const index = draft.findIndex((comment) => comment.id === args.commentId);

            if (index !== -1) {
              draft[index].comment = args.comment;
              draft[index].updated_at = new Date().toISOString();
            }
          })
        );
        try {
          await queryFulfilled;
        } catch (_error) {
          patchResult.undo();
        }
      },
    }),
  }),
});

export const { useFetchCommentsQuery, useAddCommentMutation, useUpdateCommentMutation } = commentApi;
