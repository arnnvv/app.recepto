import { Link, useNavigate, useLocation, useParams } from "react-router-dom";
import Styles from "./index.module.scss";
import Button from "@components/Button";
import { ArrowLeft, Settings } from "lucide-react";
import { Icon } from "@iconify/react";
import EmailSentIcon from "@assets/icons/campaigns/email-sent.svg";
import EmailOPenRateIcon from "@assets/icons/campaigns/email-open-rate.svg";
import PeopleIcon from "@app/assets/icons/new/campaign-list/round-people.svg";
import ContactsIcon from "@app/assets/icons/new/campaign-list/contact.svg";
import StatsCard from "@components/StatsCard";
import CampaignContactsTable from "./components/ContactsTable";
import { useEffect, useState } from "react";
import { useFetchUserQuery } from "@services/api/backend/auth";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useGetCampaignStatsQuery, useGetCampaignConfigQuery } from "@services/api/backend/campaign";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import StatsCardShimmer from "@components/StatsCard/StatsCardShimmer";
import { track } from "@services/analytics/mixpanel";
import { CampaignEvents } from "@utils/constants/mixpanel-events";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getPlayColorScheme } from "@utils/color-scheme";
import PlayConfigSidebar from "@components/PlayConfigSidebar";
import { Plays, PlayInstance } from "@app/types/model/plays";

type CampaignParams = {
  id: string;
};

const Campaign = () => {
  const { id } = useParams<CampaignParams>();
  const { data: user } = useFetchUserQuery();
  const location = useLocation();
  const play = (location.state as { play?: { id: string; title: string; description: string } } | null)?.play;
  const activeCompany = useAppSelector(selectActiveCompany);
  const navigate = useNavigate();
  const colorScheme = getPlayColorScheme(play?.id || "");
  const PlayIcon = getIconForPlay(play?.title || "");

  const companyId =
    user?.company?.id && activeCompany
      ? activeCompany.id === user.company.id
        ? user.company.id
        : activeCompany.id
      : (user?.company?.id ?? activeCompany?.id ?? null);

  const { data: campaignStatsData, isLoading: isCampaignStatsLoading } = useGetCampaignStatsQuery(
    {
      campaignId: id!,
      companyId: companyId || undefined,
    },
    {
      skip: !id || !companyId,
    }
  );

  const { data: campaignConfigData } = useGetCampaignConfigQuery(
    {
      campaignId: id!,
      companyId: companyId || undefined,
    },
    {
      skip: !id || !companyId,
    }
  );

  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: companyId || "", active: true },
    { skip: !companyId }
  );

  const playInstanceId = play?.id ?? campaignConfigData?.play?.id;

  const selectedPlayForConfig =
    !playInstanceId || !companyPlays
      ? null
      : ((companyPlays.find((p) => p.instances?.some((inst) => inst.id === playInstanceId)) as Plays) ?? null);

  const selectedInstanceForConfig =
    !playInstanceId || !selectedPlayForConfig?.instances
      ? null
      : (selectedPlayForConfig.instances.find((inst) => inst.id === playInstanceId) ?? null);

  const [showEditSidebar, setShowEditSidebar] = useState(false);
  const [openWithConfigureTab, setOpenWithConfigureTab] = useState(false);
  const [selectedInstanceForEdit, setSelectedInstanceForEdit] = useState<{
    playData: Plays;
    companyPlayId: string;
    selectedInstanceId: string;
  } | null>(null);

  const handleHeaderConfigureClick = () => {
    if (!selectedPlayForConfig || !selectedInstanceForConfig) return;
    setOpenWithConfigureTab(true);
    setSelectedInstanceForEdit({
      playData: selectedPlayForConfig,
      companyPlayId: selectedInstanceForConfig.id,
      selectedInstanceId: selectedInstanceForConfig.id,
    });
    setShowEditSidebar(true);
  };

  const handleCloseEditSidebar = () => {
    setShowEditSidebar(false);
    setOpenWithConfigureTab(false);
    setSelectedInstanceForEdit(null);
  };

  // Track page view when component mounts and data is loaded
  useEffect(() => {
    if (!isCampaignStatsLoading && id && companyId && campaignConfigData) {
      track(CampaignEvents.CampaignDetailViewed, {
        companyId,
        campaignId: id,
        campaignName: campaignConfigData.name,
        campaignType: campaignConfigData.type,
        isActive: campaignConfigData.is_campaign_active,
        hasStats: !!campaignStatsData,
      });
    }
  }, [isCampaignStatsLoading, id, companyId, campaignConfigData, campaignStatsData]);

  const createCampaignStats = (statsData: typeof campaignStatsData) => {
    if (!statsData) return [];
    const formatTitle = (key: string) => {
      return key
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
    };
    const icons = [PeopleIcon, ContactsIcon, EmailSentIcon, EmailOPenRateIcon];

    return Object.entries(statsData)
      .filter(([key]) => key !== "emails_sent" && key !== "emails_replied")
      .map(([key, value], index) => ({
        title: formatTitle(key),
        metric: value?.total ?? 0,
        weeklyChange: value.change_in_week.is_positive
          ? value?.change_in_week?.value
          : ((value?.change_in_week?.value && -value?.change_in_week?.value) ?? 0),
        icon: icons[index % icons.length],
      }));
  };

  const campaignStats = createCampaignStats(campaignStatsData);
  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
    track(CampaignEvents.CampaignBackClicked, {
      companyId,
      campaignId: id,
    });
  };
  // const handleOnClickCampaignReady = () => {
  //   if (campaignConfigData?.campaign_url) {
  //     window.open(campaignConfigData.campaign_url, "_blank");
  //   }
  //   track(CampaignEvents.CampaignReadyClicked, {
  //     companyId,
  //     campaignId: id,
  //   });
  // };

  // const handleSequenceTypeSelect = (type: "ai-assisted" | "templates" | "scratch") => {
  //   // Example navigation based on type, including campaign context
  //   switch (type) {
  //     case "ai-assisted":
  //       navigate(`/dashboard/crm/campaign/create?mode=ai-assisted&campaignId=${id}`);
  //       break;
  //     case "templates":
  //       navigate(`/dashboard/crm/campaign/create?mode=templates&campaignId=${id}`);
  //       break;
  //     case "scratch":
  //       navigate(`/dashboard/crm/campaign/create?mode=scratch&campaignId=${id}`);
  //       break;
  //     default:
  //       navigate(`/dashboard/crm/campaign/create?campaignId=${id}`);
  //   }

  //   // Track analytics
  //   track(CampaignEvents.CampaignListRowClicked, {
  //     companyId,
  //     campaignId: id,
  //     sequenceType: type,
  //     source: "campaign-detail-page",
  //   });
  // };

  return (
    <div className={Styles.campaignPage}>
      <div className={Styles.campaignPageTopBar}>
        <div className={Styles.campaignPageTopBarCampaignInfo}>
          <Button
            variant="whiteOutline"
            onClick={handleBack}
            style={{ borderRadius: "12px" }}
            title="Back to Contact Lists"
          >
            <ArrowLeft />
          </Button>
          <div className={Styles.campaignPageTopBarCampaignInfoContainer}>
            <Link to="/dashboard/crm" className={Styles.campaignPageTopBarCampaignInfoContainerBreadcrumb}>
              <span>
                <Icon icon="f7:building-2" width="20" height="20" />
              </span>
              Accounts
            </Link>
            <span>/</span>
            <div className={Styles.campaignPageTopBarCampaignInfoContainerBreadcrumb}>
              <span
                className={Styles.campaignPageTopBarCampaignInfoContainerBreadcrumbIconBadge}
                style={{ backgroundColor: colorScheme.primary }}
              >
                <PlayIcon
                  className={Styles.campaignPageTopBarCampaignInfoContainerBreadcrumbIcon}
                  size={17}
                  strokeWidth={2.5}
                  color="white"
                />
              </span>
              {play?.title || campaignConfigData?.play?.title || "Campaign"}
            </div>
            {selectedPlayForConfig && selectedInstanceForConfig && (
              <button
                type="button"
                className={Styles.campaignPageTopBarCampaignInfoContainerConfigureButton}
                onClick={handleHeaderConfigureClick}
              >
                <Settings className={Styles.campaignPageTopBarCampaignInfoContainerConfigureButtonIcon} size={16} />
                <span className={Styles.campaignPageTopBarCampaignInfoContainerConfigureButtonText}>Configure</span>
              </button>
            )}
          </div>
        </div>
        {/* Campaign type check removed - outreach template determines if it's automated or manual */}
        {/* <div className={Styles.campaignPageTopBarCampaignOptions}>
          {campaignConfigData?.is_campaign_active ? (
            <div className={Styles.CampaignStatusActive}>
              <Megaphone size={14} strokeWidth={2} /> Campaign is Active
            </div>
          ) : (
            <div className={Styles.CampaignStatusInactive}>
              <Megaphone size={14} strokeWidth={2} /> Campaign is Inactive
            </div>
          )}
          {campaignConfigData?.campaign_url && (
            <Button variant="whiteOutline" className={Styles.CampaignReady} onClick={handleOnClickCampaignReady}>
              <img src={CampaignReadyIcon} alt="Campaign Ready" />
              Campaign Ready
              <img src={CampaignReadyArrowIcon} alt="link" />
            </Button>
          )}
          <CreateSequenceButton
            variant="primary"
            size="medium"
            onSequenceTypeSelect={handleSequenceTypeSelect}
            campaignId={id}
          />
        </div> */}
      </div>

      <div className={Styles.campaignPageStats}>
        {!campaignStats || isCampaignStatsLoading
          ? Array.from({ length: 4 }).map((_, index) => <StatsCardShimmer key={index} />)
          : campaignStats.map((stat) => (
              <StatsCard
                key={stat.title}
                title={stat.title}
                metric={stat.metric}
                weeklyChange={stat.weeklyChange}
                icon={stat.icon}
              />
            ))}
      </div>

      <CampaignContactsTable campaignId={id} type={campaignConfigData?.type} />

      {showEditSidebar && selectedInstanceForEdit && (
        <PlayConfigSidebar
          mode="edit"
          playData={selectedInstanceForEdit.playData as never}
          companyPlayId={selectedInstanceForEdit.companyPlayId}
          selectedInstanceId={selectedInstanceForEdit.selectedInstanceId}
          isRecommended={
            selectedInstanceForEdit.playData.instances?.find(
              (i: PlayInstance) => i.id === selectedInstanceForEdit.selectedInstanceId
            )?.recommended
          }
          onClose={handleCloseEditSidebar}
          initialTab={openWithConfigureTab ? "configure" : undefined}
        />
      )}
    </div>
  );
};

export default Campaign;
