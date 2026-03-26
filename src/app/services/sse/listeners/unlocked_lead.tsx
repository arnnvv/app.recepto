import { CampaignAccount, FetchCampaignAccountsParams } from "@app/types";
import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import campaignApi from "@services/api/backend/campaign";
import store, { useAppDispatch } from "@store";
import { parseQueryString } from "@services/api/utils/cache-parser";
import { useFetchUserQuery } from "@services/api";
type UnlockedLeadEvent = CampaignAccount;

const SSEUnlockedLeadsListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const { data: user } = useFetchUserQuery();
  const dispatch = useAppDispatch();
  const unlockedLead = useSSE<UnlockedLeadEvent | null>("new_unlocked_lead", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const unlockedLeadHandler = (unlockedLead: UnlockedLeadEvent) => {
    const state = store.getState();
    const allQueries = state[campaignApi.reducerPath]?.queries || {};
    const campaignAccountsCacheKeys = Object.keys(allQueries);

    const fetchCampaignAccountsCacheArgs = parseQueryString<FetchCampaignAccountsParams>(
      campaignAccountsCacheKeys,
      "getCampaignAccountsList"
    ) as Required<FetchCampaignAccountsParams>[];
    const companyId = user?.company?.id;

    fetchCampaignAccountsCacheArgs.forEach((cacheArgs) => {
      if (!companyId) return;
      const shouldUpdate = cacheArgs.page === 1 && (cacheArgs.companyId === companyId || !cacheArgs.companyId);

      if (shouldUpdate) {
        dispatch(
          campaignApi.util.updateQueryData("getCampaignAccountsList", cacheArgs, (draft) => {
            draft.data?.unshift(unlockedLead);
          })
        );
      }
    });
  };

  useEffect(() => {
    if (unlockedLead != null) {
      unlockedLeadHandler(unlockedLead);
    }
  }, [unlockedLead]);

  return <>{children}</>;
};

export default SSEUnlockedLeadsListener;
