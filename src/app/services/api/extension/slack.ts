import {
  ExtensionPlatform,
  SlackCommands,
  SlackFetchExtensionCommand,
  SlackFetchResponseData,
  SlackLoginResponseData,
  SlackWorkspaceLoginInformation,
} from "@app/types";
import extensionApi from "@store/api/extension";
import { sendCommandToExtension } from "./utils";

const slackExtensionApi = extensionApi.injectEndpoints({
  endpoints: (build) => ({
    fetchExtensionSlackWorkspaces: build.query<SlackFetchResponseData | undefined, void>({
      queryFn: async () => {
        const response = await sendCommandToExtension<SlackFetchResponseData>({
          command: SlackCommands.FETCH,
          platform: ExtensionPlatform.SLACK,
          data: {} as SlackFetchExtensionCommand["data"],
        });
        if (response.error) {
          return { error: response.error };
        } else {
          // populates the is_expired field for each workspace since it's not returned from the extension
          response.data?.workspaces.forEach((workspace) => {
            workspace.workspace.is_expired = false;
          });
          return { data: response.data };
        }
      },
    }),
    loginExtensionSlack: build.mutation<SlackLoginResponseData | undefined, SlackWorkspaceLoginInformation[]>({
      queryFn: async (login_links: SlackWorkspaceLoginInformation[]) => {
        const response = await sendCommandToExtension<SlackLoginResponseData>({
          command: SlackCommands.LOGIN,
          platform: ExtensionPlatform.SLACK,
          data: login_links,
        });

        if (response.error) {
          return { error: response.error };
        } else {
          return { data: response.data };
        }
      },
    }),
  }),
});

export const { useFetchExtensionSlackWorkspacesQuery, useLoginExtensionSlackMutation } = slackExtensionApi;
