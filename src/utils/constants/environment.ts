export const BASE_API_URL = import.meta.env.VITE_API_URL;

export const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
export const MIXPANEL_TOKEN = import.meta.env.VITE_MIXPANEL_TOKEN;
export const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID;

// New Relic Configuration
export const NEW_RELIC_LICENSE_KEY = import.meta.env.VITE_NEW_RELIC_LICENSE_KEY;
export const NEW_RELIC_APPLICATION_ID = import.meta.env.VITE_NEW_RELIC_APPLICATION_ID;
export const NEW_RELIC_ACCOUNT_ID = import.meta.env.VITE_NEW_RELIC_ACCOUNT_ID;

export const WATCHLIST_ALLOWED_DOMAINS: Array<string> =
  import.meta.env.VITE_WATCHLIST_ALLOWED_DOMAINS?.split(",")?.map((domain: string) => domain.trim()) ?? [];

export const AI_SDR_ALLOWED_DOMAINS: Array<string> =
  import.meta.env.VITE_AI_SDR_ALLOWED_DOMAINS?.split(",")?.map((domain: string) => domain.trim()) ?? [];

export const CMS_API_URL = import.meta.env.VITE_CMS_API_URL;
export const CMS_API_ACCESS_TOKEN = import.meta.env.VITE_CMS_TOKEN;
