import { PropsWithChildren, useEffect, useMemo, useState } from "react";
import { SSEContext } from "./sse-context";
import { sseCleanup, sseFactory, type SSEState } from "./sse-state";
import { useAppSelector } from "@store";
import { safeJsonStringify } from "@utils/data-utils";
export type SSEProviderProps = {
  endpoint: string;
};

export const SSEProvider: React.FC<PropsWithChildren<SSEProviderProps>> = ({ children, endpoint }) => {
  const token = useAppSelector((state) => state.auth.accessToken);

  const streamBody = {
    Token: token,
  };

  let fetchCancelled = false;
  const customFetch: typeof fetch = (input, init) => {
    init?.signal?.addEventListener("abort", () => {
      fetchCancelled = true;
    });
    return fetch(input, init);
  };

  const defaultState: SSEState = useMemo(
    () =>
      sseFactory(endpoint, {
        method: "POST",
        body: JSON.stringify(streamBody),
        fetch: customFetch,
      }),
    [endpoint]
  );
  // should not create a new source on every render ( create only when endpoint changes )
  const [state, setState] = useState(defaultState);

  useEffect(() => {
    state.source.addListener("open", () => {
      console.log("SSE: Connection opened");
      if (fetchCancelled) {
        console.log("SSE: Retry APIs after page regain focus");
        fetchCancelled = false;
      }
    });

    state.source.addListener("error", (errors) => {
      const serializableErrors = safeJsonStringify(errors);

      console.error(`SSE: Error: `, JSON.stringify(serializableErrors));
      fetchCancelled = false;
      setState((currentSseState) => {
        sseCleanup(currentSseState);
        return sseFactory(endpoint, {
          method: "POST",
          body: JSON.stringify(streamBody),
          fetch: customFetch,
        });
      });
    });

    return () => {
      console.log("SSE: Closing connection");
      sseCleanup(state);
    };
  }, [state]);

  return <SSEContext.Provider value={state}>{children}</SSEContext.Provider>;
};
