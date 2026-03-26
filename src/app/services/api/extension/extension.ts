import extensionApi from "@store/api/extension";
import { sendCommandToExtension } from "./utils";
import { ExtensionCommands, ExtensionPlatform } from "@app/types";

const extensionOperationsApi = extensionApi.injectEndpoints({
  endpoints: (build) => ({
    pingExtension: build.query<string, void>({
      queryFn: async () => {
        const response = await sendCommandToExtension<string>({
          command: ExtensionCommands.PING,
          platform: ExtensionPlatform.EXTENSION,
          data: {} as never,
        });

        if (response.error) {
          return { error: response.error };
        }
        return { data: response.data };
      },
    }),
  }),
});

export const { usePingExtensionQuery, useLazyPingExtensionQuery } = extensionOperationsApi;
export default extensionOperationsApi;
