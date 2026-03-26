import { useParams, useNavigate, Link } from "react-router-dom";
import {
  useFetchUserQuery,
  useLeadLinkQuery,
  useRequestContactMutation,
  useUpdateSalesLeadMutation,
} from "@services/api";
import { useAppDispatch } from "@store";
import { formatRelativeDate, formatUnlockedDate, handleLeadTime } from "@utils/date";
import { useMemo, useEffect, useState, useCallback, type MouseEvent } from "react";
import BackIcon from "@assets/icons/new/back.svg";
import LeadCardSkeleton from "../components/LeadCard/LeadCardShimmer";
import ContentShimmer from "@app/components/ContentShimmer";
import Styles from "./index.module.scss";
import infuseApi, { useFetchInfusedContactsQuery } from "@services/api/backend/infuse";
import { getDisplayName, mapOrganizationToCardProps } from "@utils/data-utils/leads";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { EnrichedPersona, LeadFeedback, LeadTags, User } from "@app/types";
import { MINUTE } from "@utils/constants/time";
import CrmBanner from "@components/EnrichementStatusBanner";
import { setPriorityPagesReady } from "@store/slices/global-loading";
import { FeedbackType } from "@utils/constants/enums";
import { MoveUpRightIcon, ChevronLeft, ChevronRight } from "lucide-react";
import Tooltip from "@components/Tooltip";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import FeedbackModal from "@features/layouts/DashboardLayout/components/FeedbackModal";
import { checkEnrichmentTimedOut, checkManualEnrichmentTimeout } from "@utils/data-utils/enrichmentTime";
import { track } from "@services/analytics/mixpanel";
import { NavigationEvent, LeadActionEvent } from "@utils/constants/mixpanel-events";
import ContactIcon from "@assets/icons/campaigns/contact.svg";
import CopyLinkIcon from "@app/assets/icons/lead-link/copy-link-blue.svg";
import FeedbackIcon from "@app/assets/icons/lead-link/feedback-blue.svg";
import DomainIcon from "@assets/icons/leadsidebar/domain.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import EmployeesIcon from "@assets/icons/lead-link/employees.svg";
import RaisedIcon from "@assets/icons/lead-link/raised.svg";
import LocationIcon from "@assets/icons/lead-link/location.svg";
import Avatar from "@components/Avatar";
import LeadLinkProfile from "./components/LeadLinkProfile";
import ColorDropdown from "@components/ColorDropdown";
import { SalesLeadStatusEnum, statusItems } from "@utils/constants/data";
import { useFetchCommentsQuery } from "@services/api/backend/comment";
import Comment from "./components/Comment";
import ProfileSkeleton from "@features/pages/Dashboard/Components/ProfileSkeleton";
import LockIcon from "@assets/icons/lead-link/lock.svg";
import UnlockButton from "@components/UnlockButton";
import BreadCrumb from "@components/BreadCrumbNav";
import Summary from "@features/pages/LeadSideBar/components/SidebarContent/Summary";
import ActivityLog from "@features/pages/LeadSideBar/components/SidebarContent/ActivityLog";
import ActivityDetailsTimeline from "@features/pages/LeadSideBar/components/SidebarContent/ActivityDetailsTimeline";
import SequenceStepsGrid from "@features/pages/LeadSideBar/components/SidebarContent/SequenceStepsGrid";
import SenderAccounts from "@features/pages/LeadSideBar/components/SidebarContent/SenderAccounts";
import IndustryIcon from "@assets/icons/new/industry.svg";
import { getIconForPlay } from "@utils/data-utils/playIcon";

type LeadLinkCardProps = {
  leadId: string;
  userId?: string;
  time: Date;
  tags?: LeadTags;
  isRipple: boolean;
  rating: number;
  contacted: boolean;
  message: string;
  feedback?: LeadFeedback;
  short_code: string;
  shortlisted_status: "initial" | "liked" | "disliked";
  sourceSlackWorkspace?: string;
  leadAgents?: User[];
};

type LeadParams = {
  id: string;
};

type DetailTabId = "leadOverview" | "activityDetails" | "activityLog" | "sequenceDetails" | "senderAccounts";

const DETAIL_TABS: { id: DetailTabId; label: string }[] = [
  { id: "leadOverview", label: "Lead Overview" },
  { id: "activityDetails", label: "Outreach Timeline" },
  { id: "activityLog", label: "Activity Log" },
  { id: "sequenceDetails", label: "Sequence Details" },
  { id: "senderAccounts", label: "Sender Accounts" },
];

const VISIBLE_TAB_COUNT = 4;
const MAX_DETAIL_TAB_OFFSET = Math.max(0, DETAIL_TABS.length - VISIBLE_TAB_COUNT);

type companyDescription = {
  icon: string;
  title: string;
  value: string | number;
};

const getFullName = (profile?: EnrichedPersona["profile"]): string => {
  if (!profile) return "Unknown Person";

  const { first_name, middle_name, last_name } = profile;
  if (!first_name && !middle_name && !last_name) return "Unknown Person";

  return `${first_name ? first_name : ""} ${middle_name ? middle_name + " " : ""}${last_name ? last_name : ""}`.trim();
};

const LeadLink = () => {
  const { id } = useParams<LeadParams>();
  const navigate = useNavigate();
  const activeCompany = useAppSelector(selectActiveCompany);
  const dispatch = useAppDispatch();
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackModalType, setFeedbackModalType] = useState<FeedbackType>(FeedbackType.GENERAL);
  const { copyToClipboard } = useCopyToClipboard();
  const [copyActive, setCopyActive] = useState(false);
  const [shouldFetchWithDelay, setShouldFetchWithDelay] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<DetailTabId>("leadOverview");
  const [detailTabOffset, setDetailTabOffset] = useState(0);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const visibleDetailTabs = useMemo(
    () => DETAIL_TABS.slice(detailTabOffset, detailTabOffset + VISIBLE_TAB_COUNT),
    [detailTabOffset]
  );

  const detailPanelPaddedClassName = [
    Styles.leadLinkPageContentDetailPanel,
    Styles.leadLinkPageContentDetailPanelPadded,
  ].join(" ");

  const setActiveDetailTabWithDirection = useCallback((newTabId: DetailTabId) => {
    setActiveDetailTab(newTabId);
  }, []);

  const handleDetailTabsMoveLeft = useCallback(() => {
    if (detailTabOffset <= 0) return;
    const prevOffset = detailTabOffset - 1;
    setDetailTabOffset(prevOffset);
    setActiveDetailTab(DETAIL_TABS[prevOffset].id);
  }, [detailTabOffset]);

  const handleDetailTabsMoveRight = useCallback(() => {
    if (detailTabOffset >= MAX_DETAIL_TAB_OFFSET) return;
    const nextOffset = detailTabOffset + 1;
    setDetailTabOffset(nextOffset);
    const lastVisibleIndex = Math.min(nextOffset + VISIBLE_TAB_COUNT - 1, DETAIL_TABS.length - 1);
    setActiveDetailTab(DETAIL_TABS[lastVisibleIndex].id);
  }, [detailTabOffset]);

  useEffect(() => {
    if (!id) {
      navigate("/dashboard");
    } else {
      dispatch(setPriorityPagesReady(false));
    }
  }, [id, navigate]);

  if (!id) {
    return (
      <div className={Styles.leadLinkPageLoading}>
        <ContentShimmer variant="generic" rows={3} ariaLabel="Loading" />
      </div>
    );
  }

  const {
    data: lead,
    isLoading: isLeadLoading,
    isSuccess: isLeadSuccess,
    isFetching: isLeadFetching,
  } = useLeadLinkQuery({
    short_code: id,
  });

  const { data: user } = useFetchUserQuery();
  const [sendRequestContact] = useRequestContactMutation();

  const [updateLeadStatus] = useUpdateSalesLeadMutation();

  const PlayIcon = getIconForPlay(lead?.play?.title || "");
  const isPlayAssigned = Boolean(lead?.is_contacted && lead?.campaign?.name);
  const shouldFetchInfusedContacts =
    isLeadSuccess && lead?.is_contacted && (lead?.enrichment_type === "infuse" || lead?.enrichment_type === "ctas");

  // Check if unlocked_at differs by 2 seconds before calling API
  useEffect(() => {
    if (shouldFetchInfusedContacts && lead?.unlocked_at) {
      const unlockedTime = handleLeadTime(lead.unlocked_at);
      const currentTime = new Date();
      const timeDifference = currentTime.getTime() - unlockedTime.getTime();

      if (timeDifference >= 2000) {
        // 2 seconds = 2000 milliseconds
        setShouldFetchWithDelay(true);
      } else {
        const remainingDelay = 2000 - timeDifference;
        const timer = setTimeout(() => {
          setShouldFetchWithDelay(true);
        }, remainingDelay);

        return () => clearTimeout(timer);
      }
    } else {
      setShouldFetchWithDelay(false);
    }
  }, [shouldFetchInfusedContacts, lead?.unlocked_at]);

  const { data: EnrichedDetailsResponse, isFetching: isFetchingInfusedContacts } = useFetchInfusedContactsQuery(
    { leadId: lead?.id ?? "" },
    {
      skip: !shouldFetchWithDelay,
      refetchOnMountOrArgChange: true,
    }
  );

  const { data: comments } = useFetchCommentsQuery(
    { leadId: lead?.id ?? "" },
    {
      skip: !lead?.id || !lead?.is_contacted,
    }
  );

  const EnrichedDetails = useMemo(() => EnrichedDetailsResponse?.data, [EnrichedDetailsResponse]);

  useEffect(() => {
    const updateEnrichmentTimeout = () => {
      if (checkEnrichmentTimedOut({ lead })) {
        dispatch(
          infuseApi.util.updateQueryData("fetchInfusedContacts", { leadId: lead?.id ?? "" }, (draft) => {
            draft.data.persona.forEach((person) => {
              person.is_enrichment_pending = false;
            });
            return draft;
          })
        );
        return true;
      }
      return false;
    };

    if (!updateEnrichmentTimeout()) {
      const interval = setInterval(() => {
        if (updateEnrichmentTimeout()) {
          clearInterval(interval);
        }
      }, MINUTE);
    }
  }, [lead, EnrichedDetails]);

  const manualEnrichmentTimeout = useMemo(() => {
    return checkManualEnrichmentTimeout({ lead });
  }, [lead]);

  const showCreditRefundBanner = useMemo(() => {
    let bannerRequired = false;
    if (lead && lead.is_contacted) {
      if (lead.enrichment_type === "infuse") {
        const enrichedPersona = EnrichedDetails?.persona?.slice(0, 3);
        bannerRequired = !!(
          enrichedPersona?.every((person) => !person.is_enrichment_pending) &&
          enrichedPersona?.every((person) => !person.is_cta_available)
        );
      } else if (lead.enrichment_type === "ctas") {
        const persona_ctas = lead?.ctas?.filter((ctas) => ctas.type === "people")?.slice(0, 3);
        bannerRequired = !!(
          persona_ctas?.every((cta) => !cta.is_enrichment_pending) &&
          persona_ctas?.every((cta) => !cta.is_cta_available)
        );
      }
    }
    return bannerRequired;
  }, [lead, EnrichedDetails]);
  const showEnrichmentBanner = showCreditRefundBanner && !manualEnrichmentTimeout;

  const handleCopyContact = () => {
    track(LeadActionEvent.CopyLeadLink, {
      leadId: id,
      source: "lead_link_page",
    });
    setCopyActive(true);
    const domain = window.location.origin;
    const shareLink = `${domain}/dashboard/lead/${id}`;
    copyToClipboard(shareLink);
    const timeout = setTimeout(() => {
      setCopyActive(false);
      clearTimeout(timeout);
    }, 2000);
  };

  const handleShowFeedback = () => {
    track(LeadActionEvent.ShowFeedback, {
      leadId: id,
      source: "lead_link_page",
    });
    setFeedbackModalType(FeedbackType.GENERAL);
    setShowFeedbackModal(true);
  };

  const handleExternalLinkClick = useCallback((event: MouseEvent<HTMLAnchorElement>, url: string) => {
    event.preventDefault();
    const shouldContinue = window.confirm(
      `You are about to open an external link:\n${url}\n\nDo you want to continue?`
    );
    if (!shouldContinue) {
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const leadCard = useMemo((): LeadLinkCardProps | null => {
    if (!lead) return null;

    return {
      leadId: lead.id,
      userId: user?.email,
      image: lead.content.author?.photo_url,
      time: handleLeadTime(lead.created_at),
      tags: lead.tags,
      isRipple: lead.network === "ripple",
      rating: lead.rating,
      contacted: lead.is_contacted,
      message: lead.content.message,
      feedback: lead.feedback,
      short_code: lead.short_code,
      shortlisted_status: lead.shortlisted_status,
      sourceSlackWorkspace: lead.source === "slack" ? lead.content.source?.workspace_name : undefined,
      leadAgents: lead.users,
    } as LeadLinkCardProps;
  }, [lead, user]);

  const companyInfo = useMemo(() => {
    if (!leadCard) return null;

    if (lead?.enrichment_type === "infuse" && lead.is_contacted) {
      const defaultName = getFullName(EnrichedDetails?.persona[0]?.profile);
      const orgProfile =
        EnrichedDetails?.organization[0]?.profile ||
        EnrichedDetails?.persona[0]?.profile.current_employment?.organization;

      return {
        ...mapOrganizationToCardProps(orgProfile ?? undefined),
        description: orgProfile?.description ?? lead?.company_details?.description ?? undefined,
        leadId: leadCard?.leadId,
        location: lead?.tags?.country,
        campanyPhotoUrl: EnrichedDetails?.organization[0]?.profile?.logo_images?.[0] ?? null,
        userName: defaultName,
        status: lead?.status,
        isContacted: lead?.is_contacted,
        reason: lead?.reason,
      };
    }

    const ctaCompany = (lead?.ctas ?? []).filter((ctas) => ctas.type === "company").at(0);

    const ctaPerson = (lead?.ctas ?? []).filter((ctas) => ctas.type === "people").at(0);

    const defaultName = getDisplayName({
      first_name: ctaPerson?.name,
      linkedin: ctaPerson?.linkedin,
    });

    return {
      name: ctaCompany?.name,
      description:
        ctaCompany?.description ??
        EnrichedDetails?.organization[0]?.profile?.description ??
        lead?.company_details?.description ??
        undefined,
      domain: ctaCompany?.domain,
      linkedin: ctaCompany?.linkedin,
      email: ctaCompany?.email?.at(0),
      phone: ctaCompany?.phone?.at(0),
      campanyPhotoUrl: EnrichedDetails?.organization[0]?.profile?.logo_images?.[0] ?? null,
      number_of_employees: leadCard?.tags?.size,
      funding_round: leadCard?.tags?.funding,
      industry_tag: leadCard.tags?.industry,
      location: leadCard.tags?.country,
      leadId: leadCard?.leadId,
      userName: defaultName,
      isContacted: lead?.is_contacted,
      status: lead?.status,
      reason: lead?.reason,
    };
  }, [leadCard, lead, EnrichedDetails]);

  useEffect(() => {
    if (!isLeadFetching) {
      if (!leadCard?.contacted) dispatch(setPriorityPagesReady(true));
      else if (leadCard?.contacted && !isFetchingInfusedContacts) dispatch(setPriorityPagesReady(true));
    }
  }, [isLeadFetching, isFetchingInfusedContacts]);

  if (isLeadLoading) {
    return (
      <div className={Styles.leadLinkPageLoading}>
        {Array.from({ length: 9 }, (_, index) => (
          <LeadCardSkeleton key={index} isLeadLinkView />
        ))}
      </div>
    );
  }

  const handleBack = () => {
    track(NavigationEvent.BackNavigation, {
      source: "lead_link_page",
      leadId: id,
    });
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
  };

  const companyDescription: companyDescription[] = [
    {
      icon: EmployeesIcon,
      title: "Employees",
      value: companyInfo?.number_of_employees ? companyInfo?.number_of_employees : "~",
    },
    {
      icon: RaisedIcon,
      title: "Raised",
      value: companyInfo?.funding_round ? companyInfo?.funding_round : "~",
    },
    {
      icon: LocationIcon,
      title: "Location",
      value: companyInfo?.location ? companyInfo?.location : "Undisclosed",
    },
    {
      icon: IndustryIcon,
      title: "Industry",
      value: companyInfo?.industry_tag ? companyInfo?.industry_tag : "~",
    },
  ];

  const renderKeyDecisionMakers = () => {
    if (lead?.is_contacted) {
      if (lead?.enrichment_type === "infuse") {
        return (
          <LeadLinkProfile
            enrichmentType={lead?.enrichment_type}
            enrichedContacts={EnrichedDetails?.persona}
            shortCode={lead?.short_code ?? ""}
            leadId={lead?.id ?? ""}
            isContacted={lead?.is_contacted}
            credits={lead?.credits}
            sourceSlackWorkspace={lead?.source === "slack" ? lead?.content?.source?.workspace_name : ""}
            lead={lead}
            enrichedDetails={EnrichedDetails ?? undefined}
            companyInfo={companyInfo}
          />
        );
      } else if (lead?.enrichment_type === "ctas") {
        return (
          <LeadLinkProfile
            enrichmentType={lead?.enrichment_type}
            ctas={lead?.ctas?.filter((ctas) => ctas.type === "people")}
            leadId={lead?.id ?? ""}
            shortCode={lead?.short_code ?? ""}
            isContacted={lead?.is_contacted}
            credits={lead?.credits}
            sourceSlackWorkspace={lead?.source === "slack" ? lead?.content?.source?.workspace_name : ""}
            lead={lead}
            enrichedDetails={EnrichedDetails ?? undefined}
            companyInfo={companyInfo}
          />
        );
      }
    } else {
      return (
        <LeadLinkProfile
          enrichmentType={lead?.enrichment_type}
          ctas={lead?.ctas?.filter((ctas) => ctas.type === "people")}
          leadId={lead?.id ?? ""}
          shortCode={lead?.short_code ?? ""}
          isContacted={lead?.is_contacted}
          credits={lead?.credits}
          sourceSlackWorkspace={lead?.source === "slack" ? lead?.content?.source?.workspace_name : undefined}
          lead={lead ?? undefined}
          enrichedDetails={EnrichedDetails ?? undefined}
          companyInfo={companyInfo}
        />
      );
    }

    return <ProfileSkeleton />;
  };

  const handleStatusChange = (status: SalesLeadStatusEnum, leadId: string) => {
    updateLeadStatus({
      id: leadId,
      status,
    });
  };

  const MAX_DESCRIPTION_LENGTH = 350;
  const companyAboutDescription = companyInfo?.description;
  const shouldShowReadMore =
    Boolean(companyAboutDescription) && (companyAboutDescription?.length ?? 0) > MAX_DESCRIPTION_LENGTH;
  const displayAboutDescription = isDescriptionExpanded
    ? companyAboutDescription
    : companyAboutDescription?.substring(0, MAX_DESCRIPTION_LENGTH);

  return (
    <div className={Styles.leadLinkPageMain}>
      {showEnrichmentBanner && (
        <CrmBanner
          type={showEnrichmentBanner ? "enriching" : "refunded"}
          text={
            showEnrichmentBanner
              ? "Gathering contact details. If not found within 3 hours, no credits will be deducted."
              : "This lead contacts took longer to process. No credits were deducted."
          }
        />
      )}
      <div className={Styles.leadLinkPageHeader}>
        <div className={Styles.leadLinkPageHeaderBackContainer}>
          <div className={Styles.leadLinkPageHeaderBack} onClick={handleBack}>
            <img className={Styles.leadLinkPageHeaderBackIcon} src={BackIcon} alt="Back" />
          </div>
          <BreadCrumb
            items={[
              {
                name: "Accounts",
                onClick: () => navigate("/dashboard/crm"),
                icon: ContactIcon,
              },
              {
                name: lead?.play?.title ?? "Unknown Campaign",
                id: lead?.play?.id,
                icon: (
                  <PlayIcon
                    className={Styles.leadLinkPageHeaderBreadcrumbIcon}
                    size={17}
                    strokeWidth={2.5}
                    color="white"
                  />
                ),
                onClick: () => navigate(`/dashboard/crm/campaign/${lead?.campaign?.id}`),
              },
            ]}
          />
        </div>
        <div className={Styles.leadLinkPageHeaderRight}>
          <Tooltip
            content={
              copyActive ? (
                <div className={Styles.leadLinkPageHeaderActionsContent}>Link Copied</div>
              ) : (
                <div className={Styles.leadLinkPageHeaderActionsContent}>Copy Link</div>
              )
            }
            placement="top"
          >
            <div className={Styles.leadLinkPageHeaderCopyLink} onClick={handleCopyContact}>
              <img src={CopyLinkIcon} alt="copy" className={Styles.leadLinkPageHeaderCopyLinkIcon} />
            </div>
          </Tooltip>
          <div onClick={handleShowFeedback} className={Styles.leadLinkPageHeaderFeedback}>
            <img className={Styles.leadLinkPageHeaderFeedbackIcon} src={FeedbackIcon} alt="feedback" />
            <p className={Styles.leadLinkPageHeaderFeedbackText}>Give Feedback</p>
          </div>
        </div>
      </div>

      <div className={Styles.leadLinkPage}>
        <div className={Styles.leadLinkPageContent}>
          <div className={Styles.leadLinkPageContentCompanyProfile}>
            <div className={Styles.leadLinkPageContentCompanyProfileDetails}>
              <div className={Styles.leadLinkPageContentCompanyProfileDetailsItem}>
                {companyInfo?.campanyPhotoUrl ? (
                  <img
                    src={companyInfo?.campanyPhotoUrl}
                    alt="company"
                    className={Styles.leadLinkPageContentCompanyProfileDetailsItemImage}
                  />
                ) : (
                  <Avatar name={companyInfo?.name || "Unknown Company"} size="md" />
                )}
                <div className={Styles.leadLinkPageContentCompanyProfileDetailsItemText}>
                  <span className={Styles.leadLinkPageContentCompanyProfileDetailsItemTitle}>
                    {companyInfo?.name || "Unknown Company"}
                  </span>
                </div>
              </div>
              <div className={Styles.leadLinkPageContentCompanyProfileLinks}>
                {!lead?.is_contacted && (
                  <UnlockButton
                    leadId={lead?.id ?? ""}
                    credits={lead?.credits}
                    source="lead_page"
                    sendRequestContact={sendRequestContact}
                    position="bottom"
                  />
                )}
                {companyInfo?.domain && lead?.is_contacted && (
                  <Link
                    to={companyInfo?.domain}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={Styles.leadLinkPageContentCompanyProfileLinksItem}
                    onClick={(event) => handleExternalLinkClick(event, companyInfo.domain ?? "")}
                  >
                    <img
                      className={Styles.leadLinkPageContentCompanyProfileLinksItemIcon}
                      src={DomainIcon}
                      alt="website"
                    />
                    <span className={Styles.leadLinkPageContentCompanyProfileLinksItemText}>Website</span>
                  </Link>
                )}
                {companyInfo?.linkedin && lead?.is_contacted && (
                  <Link
                    to={companyInfo?.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={Styles.leadLinkPageContentCompanyProfileLinksItem}
                    onClick={(event) => handleExternalLinkClick(event, companyInfo.linkedin ?? "")}
                  >
                    <img
                      className={Styles.leadLinkPageContentCompanyProfileLinksItemIcon}
                      src={LinkedInIcon}
                      alt="linkedin"
                    />
                    <span className={Styles.leadLinkPageContentCompanyProfileLinksItemText}>Linkedin</span>
                  </Link>
                )}

                {!lead?.is_contacted && (
                  <>
                    <div className={Styles.leadLinkPageContentCompanyProfileLinksItem}>
                      <img
                        className={Styles.leadLinkPageContentCompanyProfileLinksItemIcon}
                        src={DomainIcon}
                        alt="website"
                      />
                      <span className={Styles.leadLinkPageContentCompanyProfileLinksItemText}>Website</span>

                      <img
                        src={LockIcon}
                        alt="lock"
                        className={Styles.leadLinkPageContentCompanyProfileLinksItemIcon}
                      />
                    </div>

                    <div className={Styles.leadLinkPageContentCompanyProfileLinksItem}>
                      <img
                        className={Styles.leadLinkPageContentCompanyProfileLinksItemIcon}
                        src={LinkedInIcon}
                        alt="linkedin"
                      />
                      <span className={Styles.leadLinkPageContentCompanyProfileLinksItemText}>Linkedin</span>
                      <img
                        src={LockIcon}
                        alt="lock"
                        className={Styles.leadLinkPageContentCompanyProfileLinksItemIcon}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {companyAboutDescription && (
              <div className={Styles.leadLinkPageContentCompanyProfileAbout}>
                <p className={Styles.leadLinkPageContentCompanyProfileAboutText}>
                  {displayAboutDescription}
                  {!isDescriptionExpanded && shouldShowReadMore && "..."}
                  {shouldShowReadMore && (
                    <button
                      type="button"
                      className={Styles.leadLinkPageContentCompanyProfileAboutReadMore}
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    >
                      {isDescriptionExpanded ? " Read less" : " Read more"}
                    </button>
                  )}
                </p>
              </div>
            )}
          </div>
          <div className={Styles.leadLinkPageContentCompanyDescription}>
            {companyDescription.map((item) => {
              return (
                <div className={Styles.leadLinkPageContentCompanyDescriptionItem} key={`${item.title}-${item.value}`}>
                  <img
                    className={Styles.leadLinkPageContentCompanyDescriptionItemIcon}
                    src={item.icon}
                    alt={item.title}
                  />
                  <div className={Styles.leadLinkPageContentCompanyDescriptionItemTextContainer}>
                    <span className={Styles.leadLinkPageContentCompanyDescriptionItemText}>{item.title}</span>
                    <span className={Styles.leadLinkPageContentCompanyDescriptionItemValue}>{item.value}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={Styles.leadLinkPageContentContainer}>
            <div className={Styles.leadLinkPageContentLeft}>
              {isFetchingInfusedContacts ||
              (lead?.is_contacted && !shouldFetchWithDelay && lead?.enrichment_type === "infuse") ? (
                <ProfileSkeleton />
              ) : (
                renderKeyDecisionMakers()
              )}
            </div>

            <div className={Styles.leadLinkPageContentRight}>
              <div className={Styles.leadLinkPageContentDetailTabs}>
                <div className={Styles.leadLinkPageContentDetailTabsRow}>
                  {detailTabOffset > 0 && (
                    <button
                      type="button"
                      className={Styles.leadLinkPageContentDetailTabsArrow}
                      onClick={handleDetailTabsMoveLeft}
                      aria-label="Show previous tabs"
                    >
                      <ChevronLeft size={18} strokeWidth={2.5} />
                    </button>
                  )}
                  <div className={Styles.leadLinkPageContentDetailTabsContent} role="tablist">
                    {visibleDetailTabs.map((tab) => {
                      const isActive = activeDetailTab === tab.id;
                      const tabClassName = [
                        Styles.leadLinkPageContentDetailTab,
                        isActive ? Styles.leadLinkPageContentDetailTabActive : "",
                      ]
                        .filter(Boolean)
                        .join(" ");
                      return (
                        <div
                          key={tab.id}
                          className={tabClassName}
                          role="tab"
                          tabIndex={isActive ? 0 : -1}
                          aria-selected={isActive}
                          onClick={() => setActiveDetailTabWithDirection(tab.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setActiveDetailTabWithDirection(tab.id);
                            }
                          }}
                        >
                          <div className={Styles.leadLinkPageContentDetailTabContent}>
                            <div className={Styles.leadLinkPageContentDetailTabLabel}>{tab.label}</div>
                            <div className={Styles.leadLinkPageContentDetailTabIndicator} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {detailTabOffset < MAX_DETAIL_TAB_OFFSET && (
                    <button
                      type="button"
                      className={Styles.leadLinkPageContentDetailTabsArrow}
                      onClick={handleDetailTabsMoveRight}
                      aria-label="Show next tabs"
                    >
                      <ChevronRight size={18} strokeWidth={2.5} />
                    </button>
                  )}
                </div>
              </div>

              <div className={Styles.leadLinkPageContentDetailPanelWrap}>
                {activeDetailTab === "leadOverview" && (
                  <div className={Styles.leadLinkPageContentLeftContainer}>
                    <div className={Styles.leadLinkPageContentHeader}>
                      <div className={Styles.leadLinkPageContentHeaderTitleContainer}>
                        <h2 className={Styles.leadLinkPageContentHeaderTitle}>Lead Overview</h2>
                        <span className={Styles.leadLinkPageContentHeaderDescription}>
                          Contact summary, status, and campaign details
                        </span>
                      </div>

                      {lead?.is_contacted && (
                        <ColorDropdown
                          defaultValue={lead?.status || SalesLeadStatusEnum.UNLOCKED}
                          items={statusItems}
                          position="left"
                          onSelect={(item) => {
                            handleStatusChange(item.label, lead?.id || "");
                          }}
                        />
                      )}
                    </div>
                    <Summary
                      intentSummary={lead?.content?.message || ""}
                      rating={lead?.rating || 0}
                      source={lead?.is_contacted ? lead?.content?.source : undefined}
                      whyThisLead={lead?.reason || ""}
                      leadParameters={lead?.intent_parameters || null}
                      showFullIntentSummary={true}
                    />
                    <div className={Styles.leadLinkPageContentOverview}>
                      <div className={Styles.leadLinkPageContentOverviewItem}>
                        <span className={Styles.leadLinkPageContentOverviewItemTitle}>Added by</span>
                        <div className={Styles.leadLinkPageContentOverviewItemValue}>
                          {lead?.is_contacted && (
                            <>
                              <Avatar
                                name={lead?.unlocked_by?.name ?? "Unknown User"}
                                src={lead?.unlocked_by?.photo_url}
                                size="sm"
                                className={Styles.leadLinkPageContentOverviewItemValueIcon}
                              />
                            </>
                          )}
                          <span className={Styles.leadLinkPageContentOverviewItemValueText}>
                            {lead?.is_contacted ? lead?.unlocked_by?.name : "Not Added Yet"}
                          </span>
                        </div>
                      </div>

                      <div className={Styles.leadLinkPageContentOverviewItem}>
                        <span className={Styles.leadLinkPageContentOverviewItemTitle}>Added On</span>
                        <div className={Styles.leadLinkPageContentOverviewItemValue}>
                          <span className={Styles.leadLinkPageContentOverviewItemValueText}>
                            {lead?.is_contacted
                              ? formatUnlockedDate(lead?.unlocked_at ?? "")
                              : formatRelativeDate(handleLeadTime(lead?.created_at ?? ""))}
                          </span>
                        </div>
                      </div>

                      <div className={Styles.leadLinkPageContentOverviewItem}>
                        <span className={Styles.leadLinkPageContentOverviewItemTitle}>Play Name</span>
                        <div className={Styles.leadLinkPageContentOverviewItemValue}>
                          <span className={Styles.leadLinkPageContentOverviewItemValueInlineGroup}>
                            {isPlayAssigned && (
                              <span className={Styles.leadLinkPageContentOverviewItemValuePlayIconBadge}>
                                <PlayIcon
                                  className={Styles.leadLinkPageContentOverviewItemValuePlayIcon}
                                  size={13}
                                  strokeWidth={2.5}
                                  color="white"
                                />
                              </span>
                            )}
                            <span className={Styles.leadLinkPageContentOverviewItemValueText}>
                              {lead?.is_contacted ? lead?.campaign?.name : "Not Added Yet"}
                            </span>
                            {lead?.is_contacted && (
                              <span
                                className={Styles.leadLinkPageContentOverviewItemValueLink}
                                onClick={() => navigate(`/dashboard/crm/campaign/${lead?.campaign?.id}`)}
                              >
                                View <MoveUpRightIcon size={14} />
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeDetailTab === "leadOverview" && lead?.is_contacted && (
                  <div className={Styles.leadLinkPageContentComments}>
                    <Comment
                      comments={comments ?? []}
                      leadId={lead?.id ?? ""}
                      userName={user?.name ?? ""}
                      photoUrl={user?.photo_url ?? ""}
                    />
                  </div>
                )}

                {activeDetailTab === "activityDetails" && lead?.id && (
                  <div className={detailPanelPaddedClassName}>
                    <ActivityDetailsTimeline leadId={lead.id} />
                  </div>
                )}

                {activeDetailTab === "activityLog" && lead?.id && lead?.short_code && (
                  <div className={detailPanelPaddedClassName}>
                    <ActivityLog leadId={lead.id} leadShortCode={lead.short_code} />
                  </div>
                )}

                {activeDetailTab === "sequenceDetails" && lead?.play?.id && activeCompany?.id && (
                  <div className={detailPanelPaddedClassName}>
                    <SequenceStepsGrid companyId={activeCompany.id} playId={lead.play.id} />
                  </div>
                )}

                {activeDetailTab === "senderAccounts" && lead?.play?.id && activeCompany?.id && (
                  <div className={detailPanelPaddedClassName}>
                    <SenderAccounts playId={lead.play.id} companyId={activeCompany.id} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showFeedbackModal && lead?.id && (
        <FeedbackModal
          onClose={() => setShowFeedbackModal(false)}
          type={feedbackModalType}
          companyId={activeCompany?.id}
          leadId={lead.id}
          feedback={lead.feedback ?? undefined}
        />
      )}
    </div>
  );
};

export default LeadLink;
