import { MIXPANEL_TOKEN } from "@utils/constants";
import mixpanel from "mixpanel-browser";

mixpanel.init(MIXPANEL_TOKEN, {
  track_pageview: "url-with-path",
  record_sessions_percent: 10,
});

export const track = (eventName: string, properties?: Record<string, any>) => {
  mixpanel.track(eventName, properties);
};

export const identify = (userId: string) => {
  mixpanel.identify(userId);
};

export const setUserProperties = (properties: Record<string, any>) => {
  mixpanel.people.set_once(properties);
};
