import StatsCard from "@components/StatsCard";
import Styles from "./index.module.scss";
import { Icon } from "@iconify/react";
import ContactsIcon from "@app/assets/icons/new/campaign-list/contact.svg";
import CorporationIcon from "@app/assets/icons/campaigns/corporation.png";
// import SmartListBuilderCard from "./components/SmartListBuilderCard";
import CampaignTrackerTable from "./components/CampaignTrackerTable";
import { useEffect, useMemo, useState } from "react";
import { Campaign } from "@app/types";
import { useAppDispatch } from "@store";
import {
  useGetCampaignListQuery,
  useGetGlobalCampaignStatsQuery,
  CampaignAccountSearchResult,
  // useUpdateCampaignCreditsMutation,
} from "@services/api/backend/campaign";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
// import { useDebounce } from "@hooks/debounce";
import StatsCardShimmer from "@components/StatsCard/StatsCardShimmer";
// import SmartListBuilderCardShimmer from "./components/SmartListBuilderCard/SmartListBuilderCardShimmer";
import CampaignTableShimmer from "../CampaignTableShimmer";
import EmptyStateIcon from "@app/assets/icons/new/campaign-list/empty-state.svg";
import CampaignIcon from "@app/assets/icons/new/campaign-list/campaign.svg";
import { useNavigate } from "react-router-dom";
import { useCompanyId } from "@hooks/use-company-id";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import { track } from "@services/analytics/mixpanel";
import { CampaignEvents } from "@utils/constants/mixpanel-events";
import AccountSearch from "./components/AccountSearch";
import SearchResultsTable from "./components/AccountSearch/components/SearchResultsTable";
import { openLeadSidebar } from "@store/slices/lead-sidebar";
import { Loader2 } from "lucide-react";

const CampaignList = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const companyId = useCompanyId();
  const [searchResults, setSearchResults] = useState<CampaignAccountSearchResult[] | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);

  const {
    data: campaignList,
    isFetching: isCampaignListFetching,
    isLoading: isCampaignListLoading,
  } = useGetCampaignListQuery(
    {
      companyId: companyId ?? "",
    },
    {
      skip: !companyId,
    }
  );

  const {
    data: campaignStatsDetails,
    isFetching: isCampaignStatsFetching,
    isLoading: isCampaignStatsLoading,
  } = useGetGlobalCampaignStatsQuery({ companyId: companyId ?? "" }, { skip: !companyId });

  const { data: companyPlays } = useGetCompanyPlaysQuery({ companyId: companyId ?? "" }, { skip: !companyId });

  const playMetadataByCompanyPlayId = useMemo(() => {
    const map: Record<
      string,
      { updated_at?: string; updated_by_users?: Array<{ user_id: string; name: string; updated_at?: string }> }
    > = {};
    if (!companyPlays) return map;
    for (const play of companyPlays) {
      for (const instance of play.instances ?? []) {
        map[instance.id] = {
          updated_at: instance.updated_at,
          updated_by_users: instance.updated_by_users,
        };
      }
    }
    return map;
  }, [companyPlays]);

  const playInstanceIsActiveByInstanceId = useMemo(() => {
    const map: Record<string, boolean> = {};
    if (!companyPlays) return map;
    for (const play of companyPlays) {
      for (const instance of play.instances ?? []) {
        map[instance.id] = instance.is_active;
      }
    }
    return map;
  }, [companyPlays]);

  useEffect(() => {
    dispatch(setPriorityPagesReady(!isCampaignListFetching || !isCampaignStatsFetching));
  }, [isCampaignListFetching, isCampaignStatsFetching, dispatch]);

  // const [credits, setCredits] = useState(campaignStatsDetails?.credits_per_week.current);

  // useEffect(() => {
  //   if (campaignStatsDetails?.credits_per_week.current) {
  //     setCredits(campaignStatsDetails.credits_per_week.current);
  //   }
  // }, [campaignStatsDetails]);

  useEffect(() => {
    if (!isCampaignListLoading && !isCampaignStatsLoading && companyId) {
      track(CampaignEvents.CampaignListViewed, {
        companyId,
        totalCampaigns: campaignList?.length || 0,
        hasData: (campaignList?.length || 0) > 0,
      });
    }
  }, [isCampaignListLoading, isCampaignStatsLoading, companyId, campaignList?.length]);

  // const [updateCampaignCredits] = useUpdateCampaignCreditsMutation();

  // const debouncedUpdateCampaignCredits = useDebounce(async (credit: number) => {
  //   await updateCampaignCredits({ companyId: superAdminState.active_company?.id ?? "", credit });
  // }, 500);

  // const handleCreditChange = (credit: number) => {
  //   const previousCredit = credits;
  //   setCredits(credit);
  //   debouncedUpdateCampaignCredits(credit);

  //   track(CampaignEvents.SmartListBuilderCreditChanged, {
  //     companyId,
  //     previousCredit,
  //     newCredit: credit,
  //     maxCredit: campaignStatsDetails?.credits_per_week.max_allowed || 0,
  //   });
  // };

  const campaignStats = [
    {
      title: "Accounts Qualified",
      metric: campaignStatsDetails?.leads.total ?? 0,
      weeklyChange: campaignStatsDetails?.leads.change_in_week.value ?? 0,
      icon: <Icon icon="lsicon:building-filled" width="24" height="24" />,
    },
    {
      title: "Contacts Data Enriched",
      metric: campaignStatsDetails?.contacts.total ?? 0,
      weeklyChange: campaignStatsDetails?.contacts.change_in_week.value ?? 0,
      icon: ContactsIcon,
    },
  ];

  const handleCampaignRowClick = (campaign: Campaign, rowIndex: number) => {
    if (campaign.id) {
      navigate(`/dashboard/crm/campaign/${campaign.id}`, {
        state: { campaign, rowIndex, play: campaign.play },
      });
      track(CampaignEvents.CampaignListRowClicked, {
        companyId,
        campaignId: campaign.id,
        campaignName: campaign.name,
        rowIndex,
      });
    }
  };

  const handleAddFirstLeadClick = () => {
    track(CampaignEvents.AddFirstLeadClicked, {
      companyId,
    });
    navigate("/");
  };

  const handleSearchResultsChange = (results: CampaignAccountSearchResult[] | null, query: string) => {
    setSearchResults(results);
    setSearchQuery(query);
  };

  const handleSearchRowClick = (shortCode: string) => {
    dispatch(openLeadSidebar({ leadShortCode: shortCode }));
  };

  return (
    <div className={Styles.campaignList}>
      <div className={Styles.campaignListHeader}>
        {!campaignStatsDetails || isCampaignStatsLoading
          ? Array.from({ length: 2 }).map((_, index) => <StatsCardShimmer key={index} />)
          : campaignStats.map((stat) => (
              <StatsCard
                key={stat.title}
                title={stat.title}
                metric={stat.metric}
                weeklyChange={stat.weeklyChange}
                icon={stat.icon}
              />
            ))}

        {/* {!campaignStatsDetails || isCampaignStatsLoading ? (
          <SmartListBuilderCardShimmer />
        ) : (
          <SmartListBuilderCard
            credit={credits ?? 0}
            maxCredit={campaignStatsDetails?.credits_per_week.max_allowed ?? 0}
            per="week"
            onCreditChange={handleCreditChange}
          />
        )} */}
      </div>

      {!campaignList || isCampaignListLoading ? (
        <CampaignTableShimmer />
      ) : (
        <div className={Styles.campaignListTable}>
          <div className={Styles.campaignListTableHeader}>
            <div className={Styles.headerLeft}>
              <img className={Styles.headerIcon} src={CorporationIcon} alt="Corporation Icon" />
              <div className={Styles.headerText}>
                <h1 className={Styles.headerTitle}>Qualified Accounts & Contacts</h1>
                <p className={Styles.headerSubtitle}>View Leads, Export Data, Analyze Buying Journeys</p>
              </div>
            </div>
            <div className={Styles.headerRight}>
              {companyId && (
                <AccountSearch
                  companyId={companyId}
                  onSearchResultsChange={handleSearchResultsChange}
                  onSearchingChange={setIsSearching}
                  onSearchErrorChange={setSearchError}
                />
              )}

              {/*  TODO: Create a new campaign button omitted for now : Chatbot to be added when play creation flow is made */}
              {/* <button
                className={Styles.createButton}
                onClick={() => {
                  navigate("/dashboard/crm/campaign/create");
                }}
              >
                <img className={Styles.createButtonIcon} src={CampaignIcon} alt="Campaign Icon" />
                Create A New List
              </button> */}
            </div>
          </div>

          {searchQuery && searchQuery.trim().length >= 2 ? (
            isSearching ? (
              <div className={Styles.searchLoading}>
                <Loader2 className={Styles.searchLoadingSpinner} size={24} />
                <span>Searching...</span>
              </div>
            ) : searchError || searchResults === null ? (
              <div className={Styles.searchEmpty}>
                <span>Search failed. Please try again later.</span>
              </div>
            ) : searchResults.length > 0 ? (
              <SearchResultsTable results={searchResults} query={searchQuery} onRowClick={handleSearchRowClick} />
            ) : (
              <div className={Styles.searchEmpty}>
                <span>No results found for "{searchQuery}"</span>
              </div>
            )
          ) : campaignList.length === 0 ? (
            <div className={Styles.emptyState}>
              <img className={Styles.emptyStateIcon} src={EmptyStateIcon} alt="empty state" />

              <div className={Styles.emptyStateContent}>
                <div className={Styles.emptyStateContentText}>
                  <h3 className={Styles.emptyStateContentTextTitle}>No Contacts Yet</h3>
                  <p className={Styles.emptyStateContentTextSubtitle}>
                    Start building your pipeline by adding leads from your feed
                  </p>
                </div>
                <button className={Styles.emptyStatePrimaryButton} onClick={handleAddFirstLeadClick}>
                  <img className={Styles.emptyStatePrimaryButtonIcon} src={CampaignIcon} alt="Campaign Icon" />
                  <span className={Styles.emptyStatePrimaryButtonText}>Add Your First Lead</span>
                </button>
              </div>
            </div>
          ) : (
            <CampaignTrackerTable
              data={campaignList ?? []}
              handleRowClick={handleCampaignRowClick}
              playMetadataByCompanyPlayId={playMetadataByCompanyPlayId}
              playInstanceIsActiveByInstanceId={playInstanceIsActiveByInstanceId}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default CampaignList;
