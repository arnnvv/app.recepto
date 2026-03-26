import { track } from "@services/analytics/mixpanel";
import { EXTENSION_URL } from "@utils/constants";
import { PlatformEvent } from "@utils/constants/mixpanel-events";

const useExtensionInstallation = () => {
  const handleAddToChrome = () => {
    track(PlatformEvent.ChromeExtensionInstall, {
      source: "platform_slack_page",
      platform: "slack",
    });
    window.open(EXTENSION_URL, "_blank");
  };

  return { handleAddToChrome };
};

export { useExtensionInstallation };
