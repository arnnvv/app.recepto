import { createContext, useCallback, useContext, useState } from "react";

type TooltipSingletonContextValue = {
  activeTooltipId: string | null;
  registerTooltipOpen: (id: string) => void;
  registerTooltipClose: (id: string) => void;
};

const defaultValue: TooltipSingletonContextValue = {
  activeTooltipId: null,
  registerTooltipOpen: () => {},
  registerTooltipClose: () => {},
};

const TooltipSingletonContext = createContext<TooltipSingletonContextValue>(defaultValue);

export const TooltipSingletonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);

  const registerTooltipOpen = useCallback((id: string) => {
    setActiveTooltipId(id);
  }, []);

  const registerTooltipClose = useCallback((id: string) => {
    setActiveTooltipId((prev) => (prev === id ? null : prev));
  }, []);

  const value: TooltipSingletonContextValue = {
    activeTooltipId,
    registerTooltipOpen,
    registerTooltipClose,
  };

  return <TooltipSingletonContext.Provider value={value}>{children}</TooltipSingletonContext.Provider>;
};

export const useTooltipSingleton = () => useContext(TooltipSingletonContext);
