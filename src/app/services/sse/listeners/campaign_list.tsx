import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import { useAppDispatch } from "@store";
import { Campaign } from "@app/types/model/campaign";
import { CampaignStats } from "@app/types";
import { Prettify } from "@utils/type";
import { useFetchUserQuery } from "@services/api";
import campaignApi from "@services/api/backend/campaign";

type CampaignListEventPayload = Prettify<{
  global_stats: CampaignStats;
  campaign_stats: Pick<Campaign, "id" | "accounts" | "emails" | "linkedin" | "open_rate">;
}>;

const SSECampaignListListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { data: user } = useFetchUserQuery();

  const campaignListEventData = useSSE<CampaignListEventPayload | null>("contact_list_stats_updated", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const campaignListHandler = (campaignEventData: CampaignListEventPayload) => {
    if (!user?.company.id) return;
    dispatch(
      campaignApi.util.updateQueryData("getGlobalCampaignStats", { companyId: user.company.id }, (draft) => {
        draft.leads = { ...draft.leads, ...campaignEventData?.global_stats.leads };
        draft.contacts = { ...draft.contacts, ...campaignEventData?.global_stats.contacts };
        draft.credits_per_week = {
          ...draft.credits_per_week,
          ...campaignEventData?.global_stats.credits_per_week,
        };
      })
    );

    dispatch(
      campaignApi.util.updateQueryData("getCampaignList", { companyId: user.company.id }, (draft) => {
        const index = draft.findIndex((campaign) => campaign.id === campaignEventData.campaign_stats.id);
        if (index !== -1) {
          draft[index].accounts = { ...draft[index].accounts, ...campaignEventData?.campaign_stats.accounts };
          draft[index].emails = { ...draft[index].emails, ...campaignEventData?.campaign_stats.emails };
          draft[index].linkedin = { ...draft[index].linkedin, ...campaignEventData?.campaign_stats.linkedin };
          draft[index].open_rate = campaignEventData?.campaign_stats.open_rate ?? 0;
        }
        return draft;
      })
    );
  };

  useEffect(() => {
    if (campaignListEventData) {
      campaignListHandler(campaignListEventData);
    }
  }, [campaignListEventData]);

  return <>{children}</>;
};

export default SSECampaignListListener;
