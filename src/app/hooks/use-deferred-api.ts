import { useAppSelector } from "@store";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

export const useDeferredApi = () => {
  const location = useLocation();
  const priorityPagesReady = useAppSelector((state) => state.globalLoading.priorityPagesReady);
  const [canFetchSlowApis, setCanFetchSlowApis] = useState(false);

  // Define priority pages that should delay slow APIs (inke alawa saare pages par normal flow rahega)
  const isPriorityPage =
    location.pathname === "/dashboard" ||
    location.pathname === "/dashboard/" ||
    location.pathname === "/dashboard/archive" ||
    location.pathname === "/dashboard/archive/" ||
    location.pathname === "/dashboard/crm" ||
    location.pathname === "/dashboard/crm/" ||
    location.pathname === "/dashboard/watchlist" ||
    location.pathname.startsWith("/dashboard/lead/");

  useEffect(() => {
    if (!isPriorityPage) {
      setCanFetchSlowApis(true);
    } else {
      if (priorityPagesReady) {
        const timer = setTimeout(() => {
          setCanFetchSlowApis(true);
        }, 100);

        return () => clearTimeout(timer);
      } else {
        setCanFetchSlowApis(false);
      }
    }
  }, [priorityPagesReady, isPriorityPage]);

  return canFetchSlowApis;
};

export default useDeferredApi;
