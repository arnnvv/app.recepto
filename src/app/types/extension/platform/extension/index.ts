import { ExtensionPlatform } from "@app/types";

export enum ExtensionCommands {
  PING = "PING",
}

type PlatformExtensionCommand = {
  platform: ExtensionPlatform.EXTENSION;
};

export type ExtensionPingCommand = PlatformExtensionCommand & {
  command: ExtensionCommands.PING;
  data: never;
};

export type ExtensionCommand = ExtensionPingCommand;

export enum ExtensionErrorCode {}
