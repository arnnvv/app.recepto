import { SlackWorkspaceLoginInformationResponse, SlackWorkspaceWithChannels } from "@app/types/model";

export type SlackFetchResponseData = {
  workspaces: Pick<SlackWorkspaceWithChannels, "workspace" | "all_platform_channels">[];
  cookie: string;
};

export type SlackLoginResponseData = {
  information: SlackWorkspaceLoginInformationResponse[];
  cookie?: string;
};
