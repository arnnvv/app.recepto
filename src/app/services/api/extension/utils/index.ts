import {
  ExtensionCommandError,
  ExtensionGenericErrorCode,
  ExtensionPlatform,
  ExtensionPlatformCommand,
  ExtensionPlatformCommandResponse,
} from "@app/types";
import { Message } from "@utils/classes";
import { APP_PAGE, EXTENSION_ID, SERVICE_WORKER } from "@utils/constants";

const handleExtensionPlatformError = (error: ExtensionCommandError, platform: ExtensionPlatform) => {
  console.error(`Error from ${platform} extension ${error.code} - ${error.message} - ${JSON.stringify(error.data)}`);
  return error.code;
};

const handleExtensionError = <T>(message: ExtensionPlatformCommandResponse<T>) => {
  if (!message.ok && message.error != null) {
    return handleExtensionPlatformError(message.error, message.platform);
  } else {
    // handle unknown error
    console.error("Unknown Extension Error", message);
    return ExtensionGenericErrorCode.UNKNOW_ERROR;
  }
};

const handleExtensionResponse = <T>(message: ExtensionPlatformCommandResponse<T>) => {
  return message.data;
};

export const sendCommandToExtension = async <T>(command: ExtensionPlatformCommand) => {
  let errorCode, data;
  try {
    if (chrome?.runtime?.sendMessage) {
      const response: Message<ExtensionPlatformCommandResponse<T>> = await chrome.runtime.sendMessage(
        EXTENSION_ID,
        Message.create<ExtensionPlatformCommand>({
          data: command,
          sourcePage: APP_PAGE,
          destinationPage: SERVICE_WORKER,
        })
      );
      if (!response.data.ok || response.data.error != null) {
        errorCode = handleExtensionError(response.data);
      } else {
        data = handleExtensionResponse(response.data);
      }
    } else {
      errorCode = ExtensionGenericErrorCode.UNAVAILABLE;
    }
  } catch (error) {
    if (error instanceof Error && error.message === "Could not establish connection. Receiving end does not exist.") {
      errorCode = ExtensionGenericErrorCode.UNAVAILABLE;
    } else {
      errorCode = ExtensionGenericErrorCode.INTERNAL_ERROR;
    }
  }
  return { error: errorCode, data };
};
