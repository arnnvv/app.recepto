import { Lead } from "@app/types";
import leadsApi from "@services/api/backend/leads";
import { FetchLeadsParams } from "@services/api";
import store, { useAppDispatch, useAppSelector } from "@store";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import { parseQueryString } from "@services/api/utils/cache-parser";
import { findFilters, matchPaginationFilters } from "@services/api/utils/lead-utils";
import { selectActiveCompany } from "@store/slices/superadmin";

type LeadsEvent = Lead & { id: string };

const SSELeadsListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();

  const lead = useSSE<LeadsEvent | null>("new_lead", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const activeCompany = useAppSelector(selectActiveCompany);

  const leadHandler = (newLead: LeadsEvent) => {
    // filter of new lead
    const newLeadFilters = findFilters(newLead);

    //  existing queries
    const state = store.getState();
    const allQueries = state[leadsApi.reducerPath]?.queries || {};
    const leadCacheKeys = Object.keys(allQueries);

    // Traverse through all the caches
    const fetchLeadCacheArgs = parseQueryString<FetchLeadsParams>(
      leadCacheKeys,
      "fetchLeads"
    ) as Required<FetchLeadsParams>[];

    // Update matching caches
    fetchLeadCacheArgs.forEach((cacheArgs) => {
      // Check if this cache should be updated
      const shouldUpdate = matchPaginationFilters(
        activeCompany?.id,
        newLeadFilters.scoreFilter,
        newLeadFilters.companyPlayId,
        1,
        cacheArgs
      );

      if (shouldUpdate) {
        dispatch(
          leadsApi.util.updateQueryData("fetchLeads", cacheArgs, (draft) => {
            draft.data?.unshift(newLead);
          })
        );
      }
    });
  };

  useEffect(() => {
    if (lead != null) {
      leadHandler(lead);
    }
  }, [lead]);

  return <>{children}</>;
};

export default SSELeadsListener;
