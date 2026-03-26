/**
 * @deprecated Do NOT re-enable this prefetcher.
 * Mutual connections API (get-mutual-connections-by-company) is ON-DEMAND only.
 * It must be triggered when the user clicks "Find mutuals" in the sidebar, not on lead open.
 * See SidebarContent index.tsx for the on-demand flow via MutualConnectionsModal.
 */
import { useEffect, useRef } from "react";
import { useStore } from "react-redux";
import { useAppDispatch } from "@store";
import { setMutualConnectionsForLead } from "@store/slices/mutual-connections";
import mutualConnectionsApi, {
  useLazyGetMutualConnectionsByCompanyQuery,
  type MutualConnectionsResult,
} from "@services/api/backend/mutual-connections";
import { mergeResultsByConfig } from "./MutualConnectionsModal";

type MutualConnectionsPrefetcherProps = {
  leadId: string;
  linkedinUsernames: string[];
};

/** Prefetches mutual connections and stores in Redux so the count is available for the banner. */
const MutualConnectionsPrefetcher = ({ leadId, linkedinUsernames }: MutualConnectionsPrefetcherProps) => {
  const dispatch = useAppDispatch();
  const store = useStore();
  const [trigger] = useLazyGetMutualConnectionsByCompanyQuery();
  const hasDispatched = useRef(false);

  useEffect(() => {
    if (linkedinUsernames.length === 0) return;
    hasDispatched.current = false;

    const allResults: MutualConnectionsResult[][] = Array.from({ length: linkedinUsernames.length }, () => []);
    let completed = 0;
    let cancelled = false;

    const getCountForResults = (results: MutualConnectionsResult[]) =>
      results.reduce((sum, r) => sum + (r.mutual_connections?.length ?? 0), 0);

    const checkAndDispatch = () => {
      if (cancelled || completed < linkedinUsernames.length) return;
      if (hasDispatched.current) return;
      hasDispatched.current = true;
      const countByUsername: Record<string, number> = {};
      linkedinUsernames.forEach((username, i) => {
        countByUsername[username] = getCountForResults(allResults[i] ?? []);
      });
      dispatch(
        setMutualConnectionsForLead({
          leadId,
          data: mergeResultsByConfig(allResults),
          countByUsername,
        })
      );
    };

    linkedinUsernames.forEach((username, index) => {
      const state = store.getState();
      const selectCached = mutualConnectionsApi.endpoints.getMutualConnectionsByCompany.select({
        linkedin_username: username,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cached = selectCached(state as any);
      const cachedResults = cached?.data?.results;

      if (cached?.isSuccess && cachedResults != null) {
        allResults[index] = cachedResults;
        completed++;
        checkAndDispatch();
        return;
      }

      trigger({ linkedin_username: username })
        .unwrap()
        .then((data) => {
          if (cancelled) return;
          allResults[index] = data?.results ?? [];
          completed++;
          checkAndDispatch();
        })
        .catch(() => {
          if (!cancelled) {
            completed++;
            checkAndDispatch();
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [leadId, linkedinUsernames.join(","), dispatch, store, trigger]);

  return null;
};

export default MutualConnectionsPrefetcher;
