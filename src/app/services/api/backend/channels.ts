import backendApi from "@app/store/api/backend";

import { updateSlackChannel, SlackState } from "@store/slices/slack";
import { updateWhatsappChannel, WhatsappState, clearQr, updateQr } from "@store/slices/whatsapp";
import { CHANNELS_TAG } from "@utils/constants/api-tags";
import { Platform } from "@utils/constants/enums";

type ChannelApiResponse = {
  message: string;
  data: WhatsappState[];
};

type CreateChannelPayload = {
  message: string;
  data: WhatsappState;
};

type WhatsappQrResponse = {
  message: string;
  data: {
    qr: string;
  };
};

const channelsApi = backendApi
  .enhanceEndpoints({
    addTagTypes: [CHANNELS_TAG],
  })
  .injectEndpoints({
    endpoints: (build) => ({
      fetchChannels: build.query<(WhatsappState | SlackState)[], { companyId: string }>({
        query: ({ companyId }) => `/v1/channels${companyId ? "?company=" + companyId : ""}`,
        onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            data.forEach((channel) => {
              if (channel.type === Platform.WHATSAPP) {
                dispatch(updateWhatsappChannel(channel));
              } else if (channel.type === Platform.SLACK) {
                dispatch(updateSlackChannel(channel as SlackState));
              }
            });
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },
        transformResponse: (response: ChannelApiResponse) => response.data,

        providesTags: [{ type: CHANNELS_TAG }],
      }),
      createChannel: build.mutation<WhatsappState, Platform>({
        extraOptions: { showToast: false },
        query: (platform) => ({
          url: `/v1/channel/${platform}/create`,
          method: "GET",
        }),
        transformResponse: (response: CreateChannelPayload) => response.data,
        onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            dispatch(updateWhatsappChannel(data));
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },

        invalidatesTags: [CHANNELS_TAG],
      }),
      streamWhatsappQr: build.query<void, string>({
        extraOptions: { showToast: false },
        query: (channelId: string) => ({
          url: `/v1/channel/whatsapp/qr/${channelId}`,
          method: "POST",
        }),

        onQueryStarted: (channelId, { dispatch }) => {
          // when streaming starts then the previous qr will be invalidated
          dispatch(clearQr(channelId));
        },
      }),
      getWhatsappQr: build.mutation<string, string>({
        extraOptions: { showToast: false },
        query: (channelId: string) => ({
          url: `/v1/channel/whatsapp/qr/${channelId}`,
          method: "GET",
        }),
        onQueryStarted: async (channelId, { dispatch, queryFulfilled }) => {
          try {
            const { data } = await queryFulfilled;
            dispatch(
              updateQr({
                id: channelId,
                qrCode: data,
              })
            );
          } catch (error) {
            console.error(JSON.stringify(error));
          }
        },
        transformResponse: (response: WhatsappQrResponse) => response.data.qr,
      }),
    }),
  });

export const {
  useFetchChannelsQuery,
  useLazyFetchChannelsQuery,
  useCreateChannelMutation,
  useStreamWhatsappQrQuery,
  useGetWhatsappQrMutation,
} = channelsApi;
export default channelsApi;
