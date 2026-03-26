/// <reference types="vite/client" />

// New Relic Browser Agent types
interface NewRelicBrowserAgent {
  addPageAction(name: string, attributes?: Record<string, any>): void;
  setCustomAttribute(name: string, value: string | number | boolean): void;
  setUserId(userId: string): void;
  noticeError(error: Error, customAttributes?: Record<string, any>): void;
  setApplicationVersion(version: string): void;
  recordMetric(name: string, value: number): void;
  finished: boolean;
}

declare global {
  interface Window {
    newrelic?: NewRelicBrowserAgent;
  }
}

export {};
