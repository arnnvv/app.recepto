import { ExtensionPlatform, SlackWorkspaceLoginInformation } from "@app/types";

export enum SlackCommands {
  FETCH = "fetch",
  LOGIN = "login",
}

type SlackPlatformCommand = {
  platform: ExtensionPlatform.SLACK;
};

export type SlackFetchExtensionCommand = SlackPlatformCommand & {
  command: SlackCommands.FETCH;
  data: never;
};

export type SlackLoginExtensionCommand = SlackPlatformCommand & {
  command: SlackCommands.LOGIN;
  data: SlackWorkspaceLoginInformation[];
};

export type SlackExtensionCommand = SlackLoginExtensionCommand | SlackFetchExtensionCommand;

export enum ExtensionSlackErrorCode {
  LOGGED_OUT = "SLACK_LOGGED_OUT",
  API_ERROR = "SLACK_API_ERROR",

  // Internal Error, Should not be sent to the client
  TOKEN_NOT_FOUND = "SLACK_TOKEN_NOT_FOUND",
}
