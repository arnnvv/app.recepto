import { PropsWithChildren, useEffect } from "react";
import { useSSE } from "../tools";
import { useAppDispatch } from "@store";
import { IndividualCampaignStats } from "@app/types/model/campaign";
import { useFetchUserQuery } from "@services/api";
import campaignApi from "@services/api/backend/campaign";

type CampaignEventPayload = IndividualCampaignStats & { id: string };

const SSECampaignListener: React.FC<PropsWithChildren<Record<never, never>>> = ({ children }) => {
  const dispatch = useAppDispatch();
  const { data: user } = useFetchUserQuery();

  const campaignEventData = useSSE<CampaignEventPayload | null>("campaign_stats_updated", null, {
    parser: (data) => {
      return JSON.parse(data);
    },
  });

  const campaignHandler = (campaignEventData: CampaignEventPayload) => {
    if (!user?.company.id) return;
    dispatch(
      campaignApi.util.upsertQueryData(
        "getCampaignStats",
        { campaignId: campaignEventData.id, companyId: user.company.id },
        campaignEventData
      )
    );
  };

  useEffect(() => {
    if (campaignEventData) {
      campaignHandler(campaignEventData);
    }
  }, [campaignEventData]);

  return <>{children}</>;
};

export default SSECampaignListener;
