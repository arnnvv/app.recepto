import { useCallback } from "react";
import {
  addPageAction,
  setCustomAttribute,
  setUserId,
  noticeError,
  setApplicationVersion,
  recordMetric,
} from "@services/newrelic";

/**
 * Custom hook for New Relic Browser Agent interactions
 * Provides easy-to-use methods for tracking user actions and errors
 */
export const useNewRelic = () => {
  // Track custom page actions
  const trackPageAction = useCallback((actionName: string, attributes?: Record<string, any>) => {
    addPageAction(actionName, attributes);
  }, []);

  // Set custom attributes for the current page view
  const setCustomPageAttribute = useCallback((name: string, value: string | number | boolean) => {
    setCustomAttribute(name, value);
  }, []);

  // Set user identifier for session tracking
  const identifyUser = useCallback((userId: string) => {
    setUserId(userId);
  }, []);

  // Report errors to New Relic
  const reportError = useCallback((error: Error, customAttributes?: Record<string, any>) => {
    noticeError(error, customAttributes);
  }, []);

  // Set application version
  const setAppVersion = useCallback((version: string) => {
    setApplicationVersion(version);
  }, []);

  // Record custom metrics
  const trackMetric = useCallback((name: string, value: number) => {
    recordMetric(name, value);
  }, []);

  // Track button clicks
  const trackButtonClick = useCallback(
    (buttonName: string, additionalData?: Record<string, any>) => {
      trackPageAction("button_click", {
        button_name: buttonName,
        timestamp: new Date().toISOString(),
        ...additionalData,
      });
    },
    [trackPageAction]
  );

  // Track form submissions
  const trackFormSubmission = useCallback(
    (formName: string, additionalData?: Record<string, any>) => {
      trackPageAction("form_submission", {
        form_name: formName,
        timestamp: new Date().toISOString(),
        ...additionalData,
      });
    },
    [trackPageAction]
  );

  // Track page views (for SPA navigation)
  const trackPageView = useCallback(
    (pageName: string, additionalData?: Record<string, any>) => {
      trackPageAction("page_view", {
        page_name: pageName,
        timestamp: new Date().toISOString(),
        ...additionalData,
      });
    },
    [trackPageAction]
  );

  // Track API call performance
  const trackApiCall = useCallback(
    (endpoint: string, duration: number, status: number) => {
      trackPageAction("api_call", {
        endpoint,
        duration_ms: duration,
        status_code: status,
        timestamp: new Date().toISOString(),
      });
    },
    [trackPageAction]
  );

  return {
    trackPageAction,
    setCustomPageAttribute,
    identifyUser,
    reportError,
    setAppVersion,
    trackMetric,
    trackButtonClick,
    trackFormSubmission,
    trackPageView,
    trackApiCall,
  };
};

export default useNewRelic;
