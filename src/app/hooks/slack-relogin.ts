import { useEffect } from "react";
import { useAppSelector } from "@store";
import { useCreateSlackSessionMutation } from "@services/api";
import { PlatformStatus } from "@utils/constants/enums";
import { useFetchExtensionSlackWorkspacesQuery } from "@services/api";
import { SlackState } from "@store/slices/slack";

export const useSlackRelogin = () => {
  const { isLoading: isExtensionLoading, data: slackFetchResponse } = useFetchExtensionSlackWorkspacesQuery();

  const slackChannels = useAppSelector((state) => state.slack);
  const [createSlackSession] = useCreateSlackSessionMutation();

  useEffect(() => {
    async function createSession() {
      const inActiveChannels = slackChannels.filter(
        (channel: SlackState) => channel.state === PlatformStatus.INACTIVE && !!!channel.actived
      );
      if (inActiveChannels.length > 0 && slackFetchResponse != null) {
        const createSessions = inActiveChannels.map((channel: SlackState) =>
          createSlackSession({
            channel_id: channel.id,
            cookie: slackFetchResponse.cookie || "",
          })
        );
        await Promise.all(createSessions);
      }
    }

    if (slackFetchResponse != null && !isExtensionLoading) {
      createSession();
    }
  }, [slackChannels, slackFetchResponse, isExtensionLoading]);
};
