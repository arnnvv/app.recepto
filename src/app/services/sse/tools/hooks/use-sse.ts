import { useContext, useEffect, useState } from "react";
import { SSEContext } from "../sse-context";
import type { EventSourceMessage } from "@microsoft/fetch-event-source";

export type SSEConsumerOptions<T> = {
  parser: (data: any) => T;
};

export const useSSE = <T>(eventName: string, defaultValue: T, options: SSEConsumerOptions<T>) => {
  const { source, abortController } = useContext(SSEContext);
  const { parser } = options;
  const [data, setData] = useState<T>(defaultValue);

  useEffect(() => {
    if (!source) {
      console.error("SSE: Not adding listener because source is not defined");
      return;
    }

    const eventListener = (event: EventSourceMessage) => {
      console.log(`SSE: Received event ${eventName}: event: ${event.id} with data ${event.data}`);
      const data = parser(event.data);
      setData(data);
    };

    source.addListener(eventName, eventListener);

    return () => {
      source.removeListener(eventName, eventListener);
    };
  }, [source, abortController, eventName]);

  return data;
};
