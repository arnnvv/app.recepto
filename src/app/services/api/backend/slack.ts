import backendApi from "@app/store/api/backend";
import { SlackWorkspace } from "@app/types";

import { SlackState, createSlackChannels, updateActivationStatus } from "@store/slices/slack";
import { SLACK_CHANNELS_TAG } from "@utils/constants/api-tags";

type AllowedSlackWorkspacesResponse = {
  message: string;
  data: SlackWorkspace[];
};

type CreateChannelPayload = {
  message: string;
  data: SlackState[];
};

type ExtensionInfo = {
  cookie: string;
  workspaces: SlackWorkspace[];
};

type SlackInfo = ExtensionInfo & {
  allowed_platform_channels: {
    [key: string]: string[];
  };
};

type AllowedPlatformChannels = {
  workspace_id: string;
  allowed_platform_channels: string[];
};

type AllowedPlatformChannelsApiResponse = {
  message: string;
  data: AllowedPlatformChannels[];
};

type SlackSession = {
  channel_id: string;
  cookie: string;
};

const slackApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [SLACK_CHANNELS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      createSlackChannel: build.mutation<SlackState[], SlackInfo>({
        query: (slackInfo) => ({
          url: `/v1/channel/slack/create`,
          method: "POST",
          body: slackInfo,
        }),
        transformResponse: (response: CreateChannelPayload) => response.data,
        onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            dispatch(createSlackChannels(data));
            const allowedPlatformChannels: AllowedPlatformChannels[] = data.map((slack) => {
              return {
                workspace_id: slack.workspace.workspace_id,
                allowed_platform_channels: slack.allowed_platform_channels.map((channel) => channel.channel_id),
              };
            });
            dispatch(slackApi.util.upsertQueryData("fetchAllowedPlatformChannels", undefined, allowedPlatformChannels));
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },

        invalidatesTags: [SLACK_CHANNELS_TAG],
      }),
      createSlackSession: build.mutation<void, SlackSession>({
        query: ({ channel_id, cookie }) => ({
          url: `/v1/channel/slack/create/${channel_id}`,
          method: "POST",
          body: {
            cookie,
          },
        }),

        onQueryStarted: async ({ channel_id }, { dispatch }) => {
          dispatch(updateActivationStatus({ id: channel_id, actived: true }));
        },
      }),
      fetchAllowedWorkspaces: build.query<SlackWorkspace[], void>({
        query: () => "/v1/channel/slack/workspaces",
        transformResponse: (response: AllowedSlackWorkspacesResponse) => response.data,

        providesTags: [SLACK_CHANNELS_TAG],
      }),
      fetchAllowedPlatformChannels: build.query<AllowedPlatformChannels[], void>({
        query: () => `/v1/channel/slack/allowed-platform-channels`,
        transformResponse: (response: AllowedPlatformChannelsApiResponse) => response.data,
      }),
    }),
  });

export const {
  useCreateSlackChannelMutation,
  useFetchAllowedWorkspacesQuery,
  useFetchAllowedPlatformChannelsQuery,
  useCreateSlackSessionMutation,
} = slackApi;
