import StatsCard from "@components/StatsCard";
import CampaignPerformance from "./Components/Charts/Performance";
import Graph from "./Components/Charts/Graph";
import Dropdown, { DropdownItem } from "@features/layouts/DashboardLayout/components/BasicDropdown";
import Styles from "./index.module.scss";
import { useFetchSmartBuilderStatsQuery } from "@services/api/backend/smartbuilder-summary";
import EmailSentIcon from "@assets/icons/campaigns/email-sent.svg";
import PeopleIcon from "@app/assets/icons/new/campaign-list/round-people.svg";
import ContactsIcon from "@app/assets/icons/new/campaign-list/contact.svg";
import { SmartBuilderStats } from "@app/types/model/smartbuilder-summary";
import { Campaign, StatWithWeeklyChange } from "@app/types";
import usePaginatedSmartBuilderCampaigns from "@hooks/use-paginated-smartbuilder";
import { useAppDispatch, useAppSelector } from "@store";
import { setSmartBuilderCampaignId, SmartBuilderCampaignId } from "@store/slices/filter";
import { useMemo } from "react";
import CampaignCard from "./Components/Card";
import { useGetCampaignListQuery } from "@services/api/backend/campaign";
import { selectActiveCompany } from "@store/slices/superadmin";
import { formatDateDayMonthTime, getDaysLeft } from "@utils/date";

const SmartBuilderSummary = () => {
  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: smartBuilderStats } = useFetchSmartBuilderStatsQuery(
    {
      companyId: activeCompany?.id ?? "",
    },
    { skip: !activeCompany?.id }
  );
  const dispatch = useAppDispatch();
  const selectedCampaignId = useAppSelector((state) => state.filter.smartBuilderCampaignId);
  const timeDifference = useMemo(() => {
    return smartBuilderStats?.last_login ? getDaysLeft(new Date(smartBuilderStats?.last_login)) : null;
  }, [smartBuilderStats]);

  const {
    data: smartBuilderCampaignsPages,
    hasMore,
    isLoading: isCampaignsLoading,
    ref: loadMoreRef,
  } = usePaginatedSmartBuilderCampaigns();

  const { data: campaigns } = useGetCampaignListQuery(
    { companyId: activeCompany?.id || "" },
    {
      skip: !activeCompany?.id,
    }
  );

  const campaignsList = useMemo(() => {
    return campaigns
      ?.filter((campaign: Campaign) => campaign.type === "automated")
      ?.map((campaign: Campaign, idx: number) => ({
        label: campaign.name,
        value: campaign.id,
        index: idx,
      }));
  }, [campaigns]);

  const statsConfig = [
    {
      key: "new_leads" as keyof SmartBuilderStats,
      title: "New Leads Added",
      icon: PeopleIcon,
    },
    {
      key: "emails_sent" as keyof SmartBuilderStats,
      title: "Emails Sent",
      icon: EmailSentIcon,
    },
    {
      key: "linkedin_sent" as keyof SmartBuilderStats,
      title: "LinkedIn Messages Sent",
      icon: EmailSentIcon,
    },
    {
      key: "email_replies" as keyof SmartBuilderStats,
      title: "Replies Received",
      icon: ContactsIcon,
    },
  ];

  const handleCampaignSelect = (item: DropdownItem) => {
    dispatch(setSmartBuilderCampaignId(item.value as SmartBuilderCampaignId));
  };

  const selectedCampaign = useMemo(() => {
    if (!selectedCampaignId) return null;
    return campaignsList?.find((item) => item.value === selectedCampaignId);
  }, [selectedCampaignId, campaignsList]);

  const dropdownTrigger = selectedCampaign ? selectedCampaign.label : "All Campaign";

  const graphData = useMemo(
    () =>
      smartBuilderStats?.unlocks
        .map((unlock) => {
          return {
            date: formatDateDayMonthTime(unlock.date),
            count: unlock.count,
          };
        })
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) || [],
    [smartBuilderStats?.unlocks]
  );

  return (
    <div className={Styles.smartBuilderSummary}>
      <div className={Styles.smartBuilderSummaryStats}>
        {statsConfig.map(({ key, title, icon }) => {
          const statData = smartBuilderStats?.[key] as StatWithWeeklyChange;
          return (
            <StatsCard
              key={key}
              title={title}
              metric={statData?.total}
              icon={icon}
              timeDifference={timeDifference ? `${Math.abs(timeDifference)} days` : undefined}
            />
          );
        })}
      </div>
      <div className={Styles.smartBuilderSummaryCharts}>
        <CampaignPerformance campaignPerformance={smartBuilderStats?.campaigns || []} timeframe={graphData.length} />
        <Graph data={graphData} title="Lead Curated By Smart Builder " timeframe={`In last ${graphData.length} days`} />
      </div>

      <div className={Styles.campaignSection}>
        <h3 className={Styles.campaignSectionHeading}>Added by Recepto List Builder</h3>

        {campaignsList && (
          <div className={Styles.campaignDropdownContainer}>
            <Dropdown
              trigger={dropdownTrigger}
              items={campaignsList}
              onSelect={handleCampaignSelect}
              width="300px"
              className={Styles.campaignDropdown}
            />
          </div>
        )}
      </div>

      <CampaignCard
        campaignPages={smartBuilderCampaignsPages}
        isLoading={isCampaignsLoading}
        hasMore={hasMore}
        loadMoreRef={loadMoreRef}
      />
    </div>
  );
};

export default SmartBuilderSummary;
