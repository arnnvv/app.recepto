import { ExtensionSlackErrorCode, SlackExtensionCommand } from "../platform/slack";
import { ExtensionCommand, ExtensionErrorCode } from "../platform/extension";
import { ExtensionPlatform } from "./entities";

export enum ExtensionGenericErrorCode {
  INVALID_COMMAND = "INVALID_COMMAND",
  INTERNAL_ERROR = "INTERNAL_ERROR",
  INVALID_DESTINATION = "INVALID_DESTINATION",
  UNAVAILABLE = "UNAVAILABLE",
  UNKNOW_ERROR = "UNKNOW_ERROR",
}

export type ExtensionCommandErrorCode = ExtensionGenericErrorCode | ExtensionSlackErrorCode | ExtensionErrorCode;

export type ExtensionPlatformCommand = SlackExtensionCommand | ExtensionCommand;

export type ExtensionCommandError = {
  code: ExtensionCommandErrorCode;
  message: string;
  data?: any;
};

export type ExtensionPlatformCommandResponse<T = undefined> = {
  command: ExtensionPlatformCommand["command"];
  platform: ExtensionPlatform;
  ok: boolean;
  data?: T;
  error?: ExtensionCommandError;
};
