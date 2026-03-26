const originalFetch = window.fetch;

interface FetchExclusionConfig {
  ignoredEndpoints: string[];
  ignoredHeaders?: string[];
}

export const buildFetchWithNewrelicExclusions = (config: FetchExclusionConfig): typeof originalFetch => {
  const overridenFetch: typeof originalFetch = async (input, init) => {
    const newOptions = { ...init };
    const ignoreHeadersList = config.ignoredHeaders || ["newrelic", "tracestate", "traceparent"];

    let url: URL;

    if (typeof input === "string") {
      url = new URL(input, window.location.origin);
    } else if (input instanceof Request) {
      url = new URL(input.url, window.location.origin);
    } else {
      url = input;
    }

    const shouldIgnore = config.ignoredEndpoints.includes(url.pathname);

    if (shouldIgnore && newOptions.headers) {
      if (Array.isArray(newOptions.headers)) {
        newOptions.headers = newOptions.headers.filter((header) => !(header[0].toLowerCase() in ignoreHeadersList));
      } else if (newOptions.headers instanceof Headers) {
        for (const header of ignoreHeadersList) {
          newOptions.headers.delete(header);
        }
      } else {
        for (const ignoredHeader of ignoreHeadersList) {
          delete newOptions.headers[ignoredHeader];
        }
      }
    }

    return originalFetch.apply(window, [input, newOptions]);
  };
  return overridenFetch;
};
