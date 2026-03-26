import { type EventSourceMessage, type FetchEventSourceInit, fetchEventSource } from "@microsoft/fetch-event-source";

/** Minimal browser-compatible EventEmitter (Node's "events" is not available in browser bundles). */
class SimpleEventEmitter {
  private listeners: Map<string | symbol, Array<(...args: unknown[]) => void>> = new Map();

  addListener(event: string | symbol, listener: (...args: unknown[]) => void) {
    const list = this.listeners.get(event) ?? [];
    list.push(listener);
    this.listeners.set(event, list);
  }

  removeListener(event: string | symbol, listener: (...args: unknown[]) => void) {
    const list = this.listeners.get(event);
    if (!list) return;
    const i = list.indexOf(listener);
    if (i !== -1) list.splice(i, 1);
  }

  removeAllListeners(event?: string | symbol) {
    if (event !== undefined) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  emit(event: string | symbol, ...args: unknown[]) {
    const list = this.listeners.get(event);
    if (!list) return false;
    list.forEach((fn) => fn(...args));
    return true;
  }
}

interface ServerSentEventMap {
  message: EventSourceMessage[];
  open: Response[];
  error: unknown[];
  close: [];
}

class ServerSentEventEmitter {
  private emitter = new SimpleEventEmitter();

  public addListener<K extends keyof ServerSentEventMap | string>(
    event: K,
    listener: K extends keyof ServerSentEventMap
      ? (event: ServerSentEventMap[K]) => void
      : (event: EventSourceMessage) => void
  ) {
    this.emitter.addListener(event, listener);
  }

  public removeListener<K extends keyof ServerSentEventMap | string>(
    event: K,
    listener: K extends keyof ServerSentEventMap
      ? (event: ServerSentEventMap[K]) => void
      : (event: EventSourceMessage) => void
  ) {
    this.emitter.removeListener(event, listener);
  }

  public removeAllListeners<K extends keyof ServerSentEventMap | string>(event?: K) {
    this.emitter.removeAllListeners(event);
  }

  public emit<K extends keyof ServerSentEventMap | string>(
    event: K,
    ...value: K extends keyof ServerSentEventMap ? ServerSentEventMap[K] : [EventSourceMessage]
  ) {
    this.emitter.emit(event, ...value);
  }
}

export type SSEState = {
  source: ServerSentEventEmitter;
  abortController: AbortController;
};

export const sseFactory = (endpoint: string, options?: FetchEventSourceInit): SSEState => {
  const sseEmitter = new ServerSentEventEmitter();
  const abortController = new AbortController();

  fetchEventSource(endpoint, {
    onmessage: (event) => {
      console.log(`SSE Fetch: message recieved: ${JSON.stringify(event)}`);
      if (event.event != null) {
        sseEmitter.emit(event.event, event);
      }
    },
    onopen: async (response) => {
      console.log(`SSE Fetch: connection opened: ${JSON.stringify(response)}`);
      sseEmitter.emit("open", response);
    },
    onclose: () => {
      console.log("SSE Fetch: closing connection");
      sseEmitter.emit("close");
    },
    onerror: (error) => {
      console.log(`SSE Fetch: error occurred: `, error);
      sseEmitter.emit("error", error);
    },
    signal: abortController.signal,
    ...options,
    keepalive: true,
    openWhenHidden: true,
  });

  return {
    source: sseEmitter,
    abortController,
  };
};

export const sseCleanup = (state: SSEState) => {
  state.source.removeAllListeners(); // it will remove all sse listeners
  state.abortController.abort(); // it will close the sse connection
};
