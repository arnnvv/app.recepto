import React, { createContext, useContext, ReactNode, useCallback, useRef } from "react";

interface LeadsSideBarPageContextType {
  pageUpRef?: React.MutableRefObject<VoidCallback | undefined>;
  pageDownRef?: React.MutableRefObject<VoidCallback | undefined>;
  leadSidebarRef?: React.RefObject<HTMLDivElement>;
  setPageUp?: (callback: VoidFunction) => void;
  setPageDown?: (callback: VoidFunction) => void;
}

const defaultLeadsSideBarPageContext: LeadsSideBarPageContextType = {};

const LeadsSideBarPageContext = createContext<LeadsSideBarPageContextType>(defaultLeadsSideBarPageContext);

interface LeadsSideBarPageProviderProps {
  children: ReactNode;
}

export const LeadsSideBarPageProvider: React.FC<LeadsSideBarPageProviderProps> = ({ children }) => {
  // const [pageUp, setPageUp] = useState<VoidFunction>();
  // const [pageDown, setPageDown] = useState<VoidFunction>();
  const pageUpRef = useRef<VoidFunction>();
  const pageDownRef = useRef<VoidFunction>();
  const leadSidebarRef = useRef<HTMLDivElement>(null);

  // Wrap the setters in useCallback to maintain referential stability
  const handleSetPageUp = useCallback((callback: VoidFunction) => {
    pageUpRef.current = callback;
  }, []);

  const handleSetPageDown = useCallback((callback: VoidFunction) => {
    pageDownRef.current = callback;
  }, []);

  const value: LeadsSideBarPageContextType = {
    pageUpRef,
    pageDownRef,
    setPageUp: handleSetPageUp,
    setPageDown: handleSetPageDown,
    leadSidebarRef,
  };

  return <LeadsSideBarPageContext.Provider value={value}>{children}</LeadsSideBarPageContext.Provider>;
};

export const useLeadsSideBarPage = () => {
  const context = useContext(LeadsSideBarPageContext);
  return context;
};
