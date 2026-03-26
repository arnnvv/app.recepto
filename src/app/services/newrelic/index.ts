import { BrowserAgent } from "@newrelic/browser-agent";
import { AgentOptions } from "@newrelic/browser-agent/src/loaders/agent.js";
import { buildFetchWithNewrelicExclusions } from "./utils";
import { NEW_RELIC_LICENSE_KEY, NEW_RELIC_APPLICATION_ID, NEW_RELIC_ACCOUNT_ID, BASE_API_URL } from "@utils/constants";

// New Relic Browser Agent Configuration
const newRelicConfig: AgentOptions = {
  init: {
    distributed_tracing: {
      enabled: true,
      cors_use_tracecontext_headers: true,
      allowed_origins: [BASE_API_URL],
    },
    privacy: {
      cookies_enabled: true,
    },
    ajax: {
      deny_list: ["bam.nr-data.net", "sentry.io", "mixpanel.com"],
    },
  },
  info: {
    beacon: "bam.nr-data.net",
    errorBeacon: "bam.nr-data.net",
    licenseKey: NEW_RELIC_LICENSE_KEY,
    applicationID: NEW_RELIC_APPLICATION_ID,
    sa: 1,
  },
  loader_config: {
    accountID: NEW_RELIC_ACCOUNT_ID,
    trustKey: NEW_RELIC_ACCOUNT_ID,
    agentID: NEW_RELIC_APPLICATION_ID,
    applicationID: NEW_RELIC_APPLICATION_ID,
    licenseKey: NEW_RELIC_LICENSE_KEY,
  },
};

let browserAgent: BrowserAgent | null = null;
const shouldInitializeNewRelic =
  import.meta.env.PROD && Boolean(NEW_RELIC_LICENSE_KEY && NEW_RELIC_APPLICATION_ID && NEW_RELIC_ACCOUNT_ID);

// Initialize New Relic only if license key is provided
if (shouldInitializeNewRelic) {
  try {
    window.fetch = buildFetchWithNewrelicExclusions({
      ignoredEndpoints: ["/v1/events"],
    });
    browserAgent = new BrowserAgent(newRelicConfig);
    console.log("New Relic Browser Agent initialized successfully");
  } catch (error) {
    console.error("Failed to initialize New Relic Browser Agent:", error);
  }
} else if (import.meta.env.PROD) {
  console.warn(
    "New Relic configuration incomplete. Please set VITE_NEW_RELIC_LICENSE_KEY, VITE_NEW_RELIC_APPLICATION_ID, and VITE_NEW_RELIC_ACCOUNT_ID environment variables."
  );
}

// Type-safe access to New Relic global
const getNewRelic = () => {
  if (typeof window !== "undefined") {
    return (window as any).newrelic;
  }
  return null;
};

// Export functions for custom tracking
export const addPageAction = (actionName: string, attributes?: Record<string, any>) => {
  const newrelic = getNewRelic();
  if (browserAgent && newrelic) {
    newrelic.addPageAction(actionName, attributes);
  }
};

export const setCustomAttribute = (name: string, value: string | number | boolean) => {
  const newrelic = getNewRelic();
  if (browserAgent && newrelic) {
    newrelic.setCustomAttribute(name, value);
  }
};

export const setUserId = (userId: string) => {
  const newrelic = getNewRelic();
  if (browserAgent && newrelic) {
    newrelic.setUserId(userId);
  }
};

export const noticeError = (error: Error, customAttributes?: Record<string, any>) => {
  const newrelic = getNewRelic();
  if (browserAgent && newrelic) {
    newrelic.noticeError(error, customAttributes);
  }
};

export const setApplicationVersion = (version: string) => {
  const newrelic = getNewRelic();
  if (browserAgent && newrelic) {
    newrelic.setApplicationVersion(version);
  }
};

export const recordMetric = (name: string, value: number) => {
  const newrelic = getNewRelic();
  if (browserAgent && newrelic) {
    newrelic.recordMetric(name, value);
  }
};

export default browserAgent;
