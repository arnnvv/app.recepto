import React, { createContext, useContext } from "react";

/**
 * Provides playId and companyId to the flow so action nodes can look up the preview cache
 * without prop drilling. Used when showing "preview snippet" on nodes that have a cached
 * AI-generated preview (from the template drawer's "Generate Preview").
 */
export interface PlayPreviewContextValue {
  playId: string | null;
  companyId: string;
}

const PlayPreviewContext = createContext<PlayPreviewContextValue>({
  playId: null,
  companyId: "",
});

export const PlayPreviewProvider: React.FC<{ playId: string | null; companyId: string; children: React.ReactNode }> = ({
  playId,
  companyId,
  children,
}) => <PlayPreviewContext.Provider value={{ playId, companyId }}>{children}</PlayPreviewContext.Provider>;

export function usePlayPreviewContext(): PlayPreviewContextValue {
  return useContext(PlayPreviewContext);
}
