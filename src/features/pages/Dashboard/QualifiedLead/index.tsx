import Styles from "./index.module.scss";
import { QualifiedLeadCard, QualifiedLeadCardProps } from "./Card";
import { PlayFilter } from "@components/PlayFilter";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Lottie from "lottie-react";
import { Icon } from "@iconify/react";
import { Settings } from "lucide-react";
import { BookOpen } from "lucide-react";
import MoreLeadLoadingAnimation from "@assets/animations/more-lead-loading.json";
import UniversalLoaderAnimation from "@assets/animations/universal-loader.json";
import EmptyStateImage from "@assets/images/emptystate.png";
import usePaginatedLeads from "@hooks/use-paginated-leads";
import ManualScoreFilter from "./ManualScore";
import { leadFilterMap, LeadFilterOptionsEnum, QualifiedLeadViewEnum } from "@utils/constants";
import {
  selectLeadFilterOptions,
  selectQualifiedLeadViewFilter,
  setQualifiedLeadViewFilter,
} from "@store/slices/filter";
import { setSelectedPlayId } from "@store/slices/leads";
import { useAppDispatch, useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchDailyMetricsQuery } from "@services/api/backend/notification";
import { useGetCompanyPlaysQuery, useGetCompanyPlayVolumeQuery } from "@services/api/backend/plays";
import { selectLeadsFilters } from "@store/slices/leads";
import { useNavigate } from "react-router-dom";
import ModalWrapper from "@components/Modal";
import { PlayIconHeader } from "./PlayIcon";
import QueueModalHeader from "./QueueModal/QueueHeader";
import QueueModalContent from "./QueueModal";
import PlayConfigSidebar from "@components/PlayConfigSidebar";
import { Plays } from "@app/types/model/plays";
import CampaignCreationDialog from "@features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog";
import { useLeadsSideBarPage } from "@context/LeadsSideBarPage";
import { closeLeadSidebar, openLeadSidebar } from "@store/slices/lead-sidebar";
import { handleLeadTime } from "@utils/date";
import { splitIntoColumns } from "@utils/data-utils/splitIntoColumn";
import InQueueSuggestions from "./InQueueSuggestions";
import PlayHypothesisBanner from "@features/pages/Dashboard/HomePage/components/PlayHypothesisBanner";
import PlayEmptyStateMetadata from "@components/PlayEmptyStateMetadata";
// import AiOrbLottie from "@app/components/AiOrbLottie";
import FeedbackNudge from "@components/FeedbackNudge";
import { getPlayColorScheme } from "@utils/color-scheme";

const ALTERNATION_INTERVAL_MS = 5500;
const TYPEWRITER_SPEED_MS = 10;

function useTypewriterText(targetText: string, isActive: boolean): string {
  const [displayedText, setDisplayedText] = useState("");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isActive) {
      setDisplayedText("");
      return;
    }
    if (targetText.length === 0) {
      setDisplayedText("");
      return;
    }
    setDisplayedText("");
    let currentIndex = 0;
    intervalRef.current = setInterval(() => {
      if (currentIndex < targetText.length) {
        setDisplayedText(targetText.substring(0, currentIndex + 1));
        currentIndex++;
      } else if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }, TYPEWRITER_SPEED_MS);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [targetText, isActive]);

  return displayedText;
}

export const QualifiedLeads = () => {
  const dispatch = useAppDispatch();
  const {
    data: leadsPages,
    isLoading: isLeadsLoading,
    hasMore: hasMoreLeads,
    ref: leadsLoadMoreRef,
    fetchNextLeadsPage,
    leadCounts,
  } = usePaginatedLeads({ isArchived: false });
  const navigate = useNavigate();
  const selectedPlayId = useAppSelector(selectLeadsFilters).selectedPlayId;
  const leadFilterOptions = useAppSelector(selectLeadFilterOptions);
  const qualifiedLeadViewFilter = useAppSelector(selectQualifiedLeadViewFilter);
  const qualifiedLeadFilters = useAppSelector((state) => state.filter);
  const [isQueueModalOpen, setIsQueueModalOpen] = useState(false);
  const previousViewRef = useRef<QualifiedLeadViewEnum>(QualifiedLeadViewEnum.SCOUT);
  const initialQualifiedLeadViewFilterRef = useRef(qualifiedLeadViewFilter);
  const scoutFallbackContextKeyRef = useRef<string | null>(null);
  const { setPageUp, setPageDown } = useLeadsSideBarPage();
  const activeLeadIndexRef = useRef(0);
  const isLeadSideBarOpen = useAppSelector((state) => state.leadSidebar.isOpen);
  const activeLeadShortCode = useAppSelector((state) => state.leadSidebar.leadShortCode);
  const shouldNavigateToNextRef = useRef(false);
  const previousLeadCountRef = useRef(0);
  const { leadSidebarRef } = useLeadsSideBarPage();
  const [isScoutEmptyFallbackActive, setIsScoutEmptyFallbackActive] = useState(false);
  const [showEditSidebar, setShowEditSidebar] = useState(false);
  const [openWithConfigureTab, setOpenWithConfigureTab] = useState(false);
  const [selectedInstanceForEdit, setSelectedInstanceForEdit] = useState<{
    playData: Plays;
    companyPlayId: string;
    selectedInstanceId: string;
  } | null>(null);
  const [showOutreachDialog, setShowOutreachDialog] = useState(false);
  const [outreachDialogData, setOutreachDialogData] = useState<{
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: any;
  } | null>(null);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // Close sidebar when clicking outside
  useEffect(() => {
    if (!isLeadSideBarOpen || !leadSidebarRef?.current) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (leadSidebarRef.current && !leadSidebarRef.current.contains(event.target as Node)) {
        dispatch(closeLeadSidebar());
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isLeadSideBarOpen, leadSidebarRef, dispatch]);

  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id || "", active: true },
    { skip: !activeCompany?.id }
  );

  const plays = companyPlays?.flatMap((play) => play.instances?.filter((instance) => instance.is_active) ?? []) ?? [];

  const automatedPlayInstances =
    companyPlays
      ?.flatMap(
        (play) =>
          play.instances?.filter((instance) => instance.is_active && instance.qualifications_enabled === true) ?? []
      )
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) ?? [];

  const manualPlayInstances =
    companyPlays
      ?.flatMap(
        (play) =>
          play.instances?.filter((instance) => instance.is_active && instance.qualifications_enabled === false) ?? []
      )
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) ?? [];

  const selectedPlayForConfig: Plays | null =
    !selectedPlayId || !companyPlays
      ? null
      : (companyPlays.find((play) => play.instances?.some((instance) => instance.id === selectedPlayId)) as Plays) ||
        null;

  const selectedInstanceForConfig =
    !selectedPlayId || !selectedPlayForConfig?.instances
      ? null
      : selectedPlayForConfig.instances.find((instance) => instance.id === selectedPlayId) || null;

  const selectedPlayTitle = selectedPlayId ? plays.find((instance) => instance.id === selectedPlayId)?.title || "" : "";

  const selectedIntentTabTitle =
    qualifiedLeadViewFilter !== QualifiedLeadViewEnum.MANUAL || !leadFilterOptions
      ? ""
      : (leadFilterMap(leadFilterOptions as LeadFilterOptionsEnum) ?? "");

  const selectedContextTitle = selectedPlayTitle || selectedIntentTabTitle;
  const selectedContextTitlePlayStyle = useMemo<CSSProperties | undefined>(() => {
    if (!selectedPlayId || !selectedPlayTitle) {
      return undefined;
    }

    const colorScheme = getPlayColorScheme(selectedPlayId);

    return {
      "--qualified-lead-title-play-background": colorScheme.background,
    } as CSSProperties;
  }, [selectedPlayId, selectedPlayTitle]);
  const showCategoryBadge = qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL && Boolean(selectedIntentTabTitle);
  const activePlaysCount = plays.length;

  const isManualView = qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL;
  const qualifiedLeadHeaderPrefix = `${isManualView ? "New" : "Auto-Qualified"} Leads`;
  const playCount = isManualView ? manualPlayInstances.length : automatedPlayInstances.length;
  const activePlaysLabel = activePlaysCount === 1 ? "Active Play" : "Active Plays";
  const qualifiedLeadHeaderCountSummary = `${playCount} of ${activePlaysCount} ${activePlaysLabel}`;

  const { data: dailyMetrics } = useFetchDailyMetricsQuery();
  const { data: companyPlayVolume } = useGetCompanyPlayVolumeQuery(
    { companyId: activeCompany?.id!, companyPlayId: selectedPlayId! },
    { skip: !activeCompany?.id || !selectedPlayId }
  );

  const [showingNewLeadsPhase, setShowingNewLeadsPhase] = useState(false);
  const canShowAlternating = selectedPlayId
    ? companyPlayVolume != null && typeof companyPlayVolume.count === "number"
    : dailyMetrics != null && typeof dailyMetrics.new_leads_found === "number";

  useEffect(() => {
    if (!canShowAlternating) {
      setShowingNewLeadsPhase(false);
      return;
    }

    setShowingNewLeadsPhase(true);
    const interval = setInterval(() => {
      setShowingNewLeadsPhase((prev) => !prev);
    }, ALTERNATION_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [canShowAlternating, selectedPlayId]);

  const newLeadsCountForSentence = selectedPlayId
    ? (companyPlayVolume?.count ?? 0)
    : (dailyMetrics?.new_leads_found ?? 0);
  const newLeadsSentence =
    newLeadsCountForSentence === 1
      ? "1 New Lead Found Since Yesterday"
      : `${newLeadsCountForSentence} New Leads Found Since Yesterday`;
  const shouldShowNewLeadsSentence = canShowAlternating && showingNewLeadsPhase && !leadFilterOptions;

  const typewriterDisplay = useTypewriterText(newLeadsSentence, shouldShowNewLeadsSentence);

  const handleQueueModalClose = () => {
    setIsQueueModalOpen(false);
    if (isScoutEmptyFallbackActive) {
      return;
    }
    const viewToRestore =
      previousViewRef.current && previousViewRef.current !== QualifiedLeadViewEnum.IN_QUEUE
        ? previousViewRef.current
        : QualifiedLeadViewEnum.SCOUT;
    dispatch(setQualifiedLeadViewFilter(viewToRestore));
  };

  const allLeadCards: QualifiedLeadCardProps[] = useMemo(() => {
    return leadsPages.flatMap((leadsPage) =>
      leadsPage.map((lead) => ({
        companyName: lead?.company_details?.name || lead?.content?.author?.name || lead?.personas?.[0]?.name || "",
        companyDescription: lead?.company_details?.description || "",
        companyLogo: lead?.company_details?.images?.[0] || lead.content?.author?.photo_url || "",
        industry: lead.tags?.industry || "",
        unlockedAt:
          qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT
            ? handleLeadTime(lead.unlocked_at)
            : handleLeadTime(lead.created_at),
        tags: {
          country: lead.tags?.country || null,
          funding: lead.tags?.funding || null,
          size: lead.tags?.size || null,
        },
        intentSummary: lead?.content?.message,
        rating: lead.rating,
        source: lead.content?.source,
        isContacted: lead.is_contacted,
        leadId: lead.id,
        feedbackScore: lead.feedback?.expected_score || null,
        teamMembers: lead?.personas?.map((persona) => ({
          id: persona.id,
          name: persona.name,
          image: persona.images?.[0],
        })),
        outreachStatus: lead.outreach_status ?? null,
        playId: lead.play?.id || null,
        playTitle: lead.play?.title,
        shortCode: lead.short_code,
        leadParameters: lead?.intent_parameters || null,
      }))
    );
  }, [leadsPages, qualifiedLeadViewFilter]);

  const handleViewAllPlaysClick = () => {
    navigate("/dashboard/plays");
  };

  const { leftColumn, rightColumn } = splitIntoColumns(allLeadCards);
  const totalLeadsInQueue = allLeadCards?.length;
  const hasNoLeadsInCurrentView = !isLeadsLoading && leadsPages[0]?.length === 0;
  const showScoutEmptyStateWithSuggestions =
    isScoutEmptyFallbackActive && qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE;

  const showLoadingState = isLeadsLoading && !showScoutEmptyStateWithSuggestions;
  const showEmptyState = showScoutEmptyStateWithSuggestions || hasNoLeadsInCurrentView;

  const emptyStateTitle =
    qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL ? "No new leads yet" : "No qualified leads yet";

  const isManualEmptyState = qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL;

  const emptyStateSubtitle = isManualEmptyState
    ? "For deeper plays, it can take a day or two to surface leads—come back later!"
    : "I'll qualify best matches automatically. For deeper plays, it can take a day or two to surface leads—come back later!";

  const sortedByUpdated = plays
    .filter((i) => i.updated_at)
    .sort((a, b) => new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime());
  const emptyStateInstance = selectedInstanceForConfig ?? sortedByUpdated[0];
  const emptyStateMetadata = emptyStateInstance
    ? { updated_at: emptyStateInstance.updated_at, updated_by_users: emptyStateInstance.updated_by_users }
    : null;

  const showQueueButton = qualifiedLeadViewFilter !== QualifiedLeadViewEnum.MANUAL;
  const totalLeadsForCurrentView =
    qualifiedLeadViewFilter === QualifiedLeadViewEnum.IN_QUEUE ? totalLeadsInQueue : (leadCounts ?? totalLeadsInQueue);
  const queueModalTotal = totalLeadsForCurrentView;
  const scoutFallbackQueryKey = useMemo(
    () =>
      JSON.stringify({
        companyId: activeCompany?.id ?? "",
        selectedPlayId,
        durationFilter: qualifiedLeadFilters.durationFilter,
        scoreFilter: qualifiedLeadFilters.scoreFilter,
        networkFilter: qualifiedLeadFilters.networkFilter,
        searchQuery: qualifiedLeadFilters.searchQuery ?? "",
        signalType: qualifiedLeadFilters.signalType,
        locationFilter: qualifiedLeadFilters.locationFilter,
        newStatusFilter: qualifiedLeadFilters.newStatusFilter,
        leadFilterOptions: qualifiedLeadFilters.leadFilterOptions,
      }),
    [
      activeCompany?.id,
      selectedPlayId,
      qualifiedLeadFilters.durationFilter,
      qualifiedLeadFilters.scoreFilter,
      qualifiedLeadFilters.networkFilter,
      qualifiedLeadFilters.searchQuery,
      qualifiedLeadFilters.signalType,
      qualifiedLeadFilters.locationFilter,
      qualifiedLeadFilters.newStatusFilter,
      qualifiedLeadFilters.leadFilterOptions,
    ]
  );

  useEffect(() => {
    if (initialQualifiedLeadViewFilterRef.current === QualifiedLeadViewEnum.IN_QUEUE) {
      dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.SCOUT));
    }
  }, [dispatch]);

  useEffect(() => {
    if (qualifiedLeadViewFilter !== QualifiedLeadViewEnum.IN_QUEUE && isScoutEmptyFallbackActive) {
      scoutFallbackContextKeyRef.current = null;
      setIsScoutEmptyFallbackActive(false);
    }
  }, [qualifiedLeadViewFilter, isScoutEmptyFallbackActive]);

  useEffect(() => {
    if (
      qualifiedLeadViewFilter === QualifiedLeadViewEnum.SCOUT &&
      !isLeadsLoading &&
      allLeadCards.length === 0 &&
      leadsPages[0]?.length === 0
    ) {
      scoutFallbackContextKeyRef.current = scoutFallbackQueryKey;
      setIsScoutEmptyFallbackActive(true);
      dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.IN_QUEUE));
    }
  }, [allLeadCards.length, dispatch, isLeadsLoading, leadsPages, qualifiedLeadViewFilter, scoutFallbackQueryKey]);

  useEffect(() => {
    if (!isScoutEmptyFallbackActive) {
      scoutFallbackContextKeyRef.current = null;
      return;
    }

    if (isQueueModalOpen || scoutFallbackContextKeyRef.current === scoutFallbackQueryKey) {
      return;
    }

    scoutFallbackContextKeyRef.current = null;
    setIsScoutEmptyFallbackActive(false);
    dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.SCOUT));
  }, [dispatch, isQueueModalOpen, isScoutEmptyFallbackActive, scoutFallbackQueryKey]);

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

  const handleSelectPlayForEdit = (play: Plays, instanceId?: string) => {
    if (!instanceId) return;
    const instance = play.instances?.find((i) => i.id === instanceId);
    if (!instance) return;
    dispatch(setSelectedPlayId(instanceId));
    setSelectedInstanceForEdit({
      playData: play,
      companyPlayId: instance.id,
      selectedInstanceId: instance.id,
    });
  };

  const handleCloseEditSidebar = () => {
    setShowEditSidebar(false);
    setOpenWithConfigureTab(false);
    setSelectedInstanceForEdit(null);
  };

  const handleAutomationSaveSuccess = (playData: {
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: any;
  }) => {
    setOutreachDialogData(playData);
    setShowOutreachDialog(true);
  };

  const handleStartOutreach = () => {
    setShowOutreachDialog(false);
    setShowTemplateModal(true);
  };

  const handleSkipOutreach = () => {
    setShowOutreachDialog(false);
    setOutreachDialogData(null);
  };

  const handleTemplateModalClose = () => {
    setShowTemplateModal(false);
    setOutreachDialogData(null);
  };

  const handleQueueButtonClick = () => {
    if (qualifiedLeadViewFilter !== QualifiedLeadViewEnum.IN_QUEUE) {
      previousViewRef.current = qualifiedLeadViewFilter;
      dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.IN_QUEUE));
    }
    setIsQueueModalOpen(true);
  };

  const handlePageUp = () => {
    // Move to next lead (increment index)
    if (activeLeadIndexRef.current < allLeadCards.length - 1) {
      activeLeadIndexRef.current++;
      const nextLead = allLeadCards[activeLeadIndexRef.current];

      dispatch(
        openLeadSidebar({
          leadShortCode: nextLead.shortCode,
          leadId: nextLead.leadId,
          outreachStatus: nextLead.outreachStatus ?? null,
        })
      );
    } else if (hasMoreLeads && !isLeadsLoading) {
      // Mark that we want to navigate to the next lead after fetching
      shouldNavigateToNextRef.current = true;
      previousLeadCountRef.current = allLeadCards.length;
      fetchNextLeadsPage();
    }
  };

  const handlePageDown = () => {
    // Move to previous lead (decrement index)
    if (activeLeadIndexRef.current > 0) {
      activeLeadIndexRef.current--;
      const prevLead = allLeadCards[activeLeadIndexRef.current];

      dispatch(
        openLeadSidebar({
          leadShortCode: prevLead.shortCode,
          leadId: prevLead.leadId,
          outreachStatus: prevLead.outreachStatus ?? null,
        })
      );
    }
  };

  useEffect(() => {
    setPageUp?.(handlePageUp);
    setPageDown?.(handlePageDown);
  }, [setPageUp, setPageDown, handlePageUp, handlePageDown]);

  // Sync active lead index when sidebar opens with a specific lead
  useEffect(() => {
    if (isLeadSideBarOpen && activeLeadShortCode) {
      const leadIndex = allLeadCards.findIndex((card) => card.shortCode === activeLeadShortCode);
      if (leadIndex !== -1) {
        activeLeadIndexRef.current = leadIndex;
      }
    }
  }, [isLeadSideBarOpen, activeLeadShortCode, allLeadCards]);

  // Auto-navigate to next lead after fetching new page
  useEffect(() => {
    if (shouldNavigateToNextRef.current && allLeadCards.length > previousLeadCountRef.current) {
      // New leads have been loaded
      shouldNavigateToNextRef.current = false;

      // Navigate to the first lead of the newly loaded page
      if (allLeadCards.length > activeLeadIndexRef.current + 1) {
        activeLeadIndexRef.current++;
        const nextLead = allLeadCards[activeLeadIndexRef.current];

        if (nextLead?.shortCode && nextLead?.leadId) {
          dispatch(
            openLeadSidebar({
              leadShortCode: nextLead.shortCode,
              leadId: nextLead.leadId,
              outreachStatus: nextLead.outreachStatus ?? null,
            })
          );
        }
      }
    }
  }, [allLeadCards, dispatch]);

  useEffect(() => {
    return () => {
      dispatch(closeLeadSidebar());
    };
  }, [dispatch]);

  return (
    <>
      {isQueueModalOpen && (
        <ModalWrapper
          className={Styles.queueModal}
          onClose={handleQueueModalClose}
          showCloseX={false}
          title={
            <QueueModalHeader
              teamName={activeCompany?.name}
              totalLeads={queueModalTotal}
              playName={selectedPlayTitle}
              onClose={handleQueueModalClose}
            />
          }
        >
          <QueueModalContent />
        </ModalWrapper>
      )}
      <div className={Styles.qualifiedLeadWrapper}>
        <div className={Styles.qualifiedLead}>
          <div className={Styles.qualifiedLeadSidebar}>
            <div className={Styles.qualifiedLeadSidebarSticky}>
              <PlayFilter />
              {qualifiedLeadViewFilter === QualifiedLeadViewEnum.MANUAL && (
                <div className={Styles.qualifiedLeadSidebarFilters}>
                  <ManualScoreFilter />
                </div>
              )}
            </div>
          </div>

          <div className={Styles.qualifiedLeadContent}>
            <div className={Styles.qualifiedLeadHeaderWrapper}>
              <div className={Styles.qualifiedLeadHeader}>
                <div className={Styles.qualifiedLeadHeaderLeft}>
                  <PlayIconHeader
                    selectedPlayId={selectedPlayId}
                    selectedIntentFilter={leadFilterOptions}
                    playTitle={selectedPlayTitle}
                  />
                  <div className={Styles.qualifiedLeadHeaderLeftContent}>
                    <div className={Styles.qualifiedLeadHeaderLeftTop}>
                      <h1 className={Styles.qualifiedLeadHeaderLeftTitle}>
                        {shouldShowNewLeadsSentence ? (
                          <>
                            <span className={Styles.qualifiedLeadHeaderLeftNewLeadsHighlight}>
                              {typewriterDisplay.split(" ")[0]}
                            </span>
                            <span className={Styles.qualifiedLeadHeaderLeftNewLeadsText}>
                              {typewriterDisplay.indexOf(" ") !== -1
                                ? typewriterDisplay.substring(typewriterDisplay.indexOf(" "))
                                : ""}
                            </span>
                            {shouldShowNewLeadsSentence && (
                              <span className={Styles.qualifiedLeadHeaderLeftTypewriterCursor} aria-hidden="true">
                                |
                              </span>
                            )}
                          </>
                        ) : selectedContextTitle ? (
                          <>
                            <span
                              className={Styles.qualifiedLeadHeaderLeftTitlePrefix}
                            >{`${qualifiedLeadHeaderPrefix} in`}</span>
                            <span
                              className={Styles.qualifiedLeadHeaderLeftTitlePlay}
                              style={selectedContextTitlePlayStyle}
                            >
                              {selectedContextTitle}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className={Styles.qualifiedLeadHeaderLeftTitlePrefix}>
                              {`${qualifiedLeadHeaderPrefix} Across`}
                            </span>
                            <span
                              className={Styles.qualifiedLeadHeaderLeftTitlePlay}
                              style={selectedContextTitlePlayStyle}
                            >
                              {qualifiedLeadHeaderCountSummary}
                            </span>
                          </>
                        )}
                      </h1>
                      {!shouldShowNewLeadsSentence &&
                        (Boolean(selectedPlayForConfig && selectedInstanceForConfig) || showCategoryBadge) && (
                          <div className={Styles.qualifiedLeadHeaderLeftMeta}>
                            {selectedPlayForConfig && selectedInstanceForConfig && (
                              <button
                                type="button"
                                className={Styles.qualifiedLeadHeaderLeftConfigureButton}
                                onClick={handleHeaderConfigureClick}
                              >
                                <Settings className={Styles.qualifiedLeadHeaderLeftConfigureButtonIcon} size={14} />
                                <span className={Styles.qualifiedLeadHeaderLeftConfigureButtonText}>Configure</span>
                              </button>
                            )}
                            {showCategoryBadge && (
                              <span className={Styles.qualifiedLeadHeaderLeftCategoryBadge}>Category</span>
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                <div className={Styles.qualifiedLeadHeaderActions}>
                  <button
                    type="button"
                    className={Styles.qualifiedLeadHeaderLibraryButton}
                    onClick={handleViewAllPlaysClick}
                    title="View play library"
                  >
                    <BookOpen strokeWidth={2} size={16} />
                  </button>
                  {showQueueButton && (
                    <button
                      type="button"
                      className={Styles.qualifiedLeadHeaderQueueButton}
                      onClick={handleQueueButtonClick}
                    >
                      <span className={Styles.qualifiedLeadHeaderQueueButtonText}>Qualification Queue</span>

                      <span
                        className={`${Styles.qualifiedLeadHeaderQueueButtonBadge} ${Styles.qualifiedLeadHeaderQueueButtonBadgeDot}`}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {selectedPlayId && selectedInstanceForConfig && (
              <div className={Styles.qualifiedLeadBanner}>
                <PlayHypothesisBanner
                  hypothesis={selectedInstanceForConfig.hypothesis}
                  playTitle={selectedPlayTitle}
                  playId={selectedPlayId}
                />
              </div>
            )}

            {showLoadingState ? (
              <div className={Styles.qualifiedLeadGrid}>
                <div className={Styles.qualifiedLeadGridItem}>
                  <div className={Styles.qualifiedLeadGridLeftColumn}>
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={`skeleton-left-${index}`} className={Styles.qualifiedLeadCardSkeleton}>
                        <div className={Styles.qualifiedLeadCardSkeletonHeader}></div>
                        <div className={Styles.qualifiedLeadCardSkeletonTags}></div>
                        <div className={Styles.qualifiedLeadCardSkeletonMessage}></div>
                        <div className={Styles.qualifiedLeadCardSkeletonFooter}></div>
                      </div>
                    ))}
                  </div>
                  <div className={Styles.qualifiedLeadGridRightColumn}>
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={`skeleton-right-${index}`} className={Styles.qualifiedLeadCardSkeleton}>
                        <div className={Styles.qualifiedLeadCardSkeletonHeader}></div>
                        <div className={Styles.qualifiedLeadCardSkeletonTags}></div>
                        <div className={Styles.qualifiedLeadCardSkeletonMessage}></div>
                        <div className={Styles.qualifiedLeadCardSkeletonFooter}></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : showEmptyState ? (
              <div className={Styles.qualifiedLeadEmpty}>
                <div className={Styles.qualifiedLeadEmptyContent}>
                  {isManualEmptyState ? (
                    <div className={Styles.qualifiedLeadEmptyLoader}>
                      <Lottie animationData={UniversalLoaderAnimation} loop style={{ height: 120, width: 120 }} />
                    </div>
                  ) : (
                    <img
                      src={EmptyStateImage}
                      alt="Detective bird searching illustration"
                      className={Styles.qualifiedLeadEmptyImage}
                    />
                  )}
                  <h2 className={Styles.qualifiedLeadEmptyTitle}>
                    {isManualEmptyState ? (
                      <>
                        Leads are cooking
                        <span className={Styles.qualifiedLeadEmptyTimeIndicatorDots}>
                          <span></span>
                          <span></span>
                          <span></span>
                        </span>
                      </>
                    ) : (
                      emptyStateTitle
                    )}
                  </h2>
                  <p className={Styles.qualifiedLeadEmptySubtitle}>{emptyStateSubtitle}</p>
                  {emptyStateMetadata && (
                    <PlayEmptyStateMetadata
                      updated_at={emptyStateMetadata.updated_at}
                      updated_by_users={emptyStateMetadata.updated_by_users}
                    />
                  )}
                  <button type="button" className={Styles.qualifiedLeadEmptyAction} onClick={handleViewAllPlaysClick}>
                    <Icon icon="ph:library" className={Styles.qualifiedLeadEmptyActionIcon} width={18} height={18} />
                    <span className={Styles.qualifiedLeadEmptyActionText}>Browse all plays</span>
                  </button>
                </div>
                {showScoutEmptyStateWithSuggestions && (
                  <InQueueSuggestions
                    leads={allLeadCards}
                    hasMore={hasMoreLeads}
                    isLoading={isLeadsLoading}
                    loadMoreRef={leadsLoadMoreRef}
                  />
                )}
              </div>
            ) : (
              <>
                <FeedbackNudge />
                <div className={Styles.qualifiedLeadGrid}>
                  <div className={Styles.qualifiedLeadGridItem}>
                    <div className={Styles.qualifiedLeadGridLeftColumn}>
                      {leftColumn.map((lead, index) => (
                        <div
                          key={`${lead.companyName}-${index}`}
                          ref={
                            index === leftColumn.length - 1 && rightColumn.length === 0 ? leadsLoadMoreRef : undefined
                          }
                        >
                          <QualifiedLeadCard
                            companyLogo={lead.companyLogo}
                            companyName={lead.companyName}
                            companyDescription={lead.companyDescription}
                            industry={lead.industry}
                            unlockedAt={lead.unlockedAt}
                            tags={lead.tags}
                            intentSummary={lead.intentSummary}
                            rating={lead.rating}
                            source={lead.source}
                            isContacted={lead.isContacted}
                            leadId={lead.leadId}
                            teamMembers={lead.teamMembers}
                            outreachStatus={lead.outreachStatus}
                            playId={lead.playId}
                            playTitle={lead.playTitle}
                            shortCode={lead.shortCode}
                            leadParameters={lead.leadParameters}
                            feedbackScore={lead.feedbackScore}
                          />
                        </div>
                      ))}
                    </div>
                    <div className={Styles.qualifiedLeadGridRightColumn}>
                      {rightColumn.map((lead, index) => (
                        <div
                          key={`${lead.companyName}-${index}`}
                          ref={index === rightColumn.length - 1 ? leadsLoadMoreRef : undefined}
                        >
                          <QualifiedLeadCard
                            companyLogo={lead.companyLogo}
                            companyName={lead.companyName}
                            companyDescription={lead.companyDescription}
                            industry={lead.industry}
                            unlockedAt={lead.unlockedAt}
                            tags={lead.tags}
                            intentSummary={lead.intentSummary}
                            rating={lead.rating}
                            source={lead.source}
                            isContacted={lead.isContacted}
                            leadId={lead.leadId}
                            teamMembers={lead.teamMembers}
                            outreachStatus={lead.outreachStatus}
                            playId={lead.playId}
                            playTitle={lead.playTitle}
                            shortCode={lead.shortCode}
                            leadParameters={lead.leadParameters}
                            feedbackScore={lead.feedbackScore}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {hasMoreLeads && (
                  <div className={Styles.qualifiedLeadLoading}>
                    <Lottie style={{ height: "50px", width: "100%" }} animationData={MoreLeadLoadingAnimation} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {showEditSidebar && selectedInstanceForEdit && (
        <PlayConfigSidebar
          mode="edit"
          playData={selectedInstanceForEdit.playData as any}
          companyPlayId={selectedInstanceForEdit.companyPlayId}
          selectedInstanceId={selectedInstanceForEdit.selectedInstanceId}
          isRecommended={
            selectedInstanceForEdit.playData.instances.find((i) => i.id === selectedInstanceForEdit.selectedInstanceId)
              ?.recommended
          }
          onClose={handleCloseEditSidebar}
          onAutomationSaveSuccess={handleAutomationSaveSuccess}
          onSelectPlay={(play, instanceId) => handleSelectPlayForEdit(play as Plays, instanceId)}
          initialTab={openWithConfigureTab ? "configure" : undefined}
        />
      )}

      {showOutreachDialog && outreachDialogData && (
        <ModalWrapper onClose={handleSkipOutreach} title="">
          <div className={Styles.outreachDialog}>
            <div className={Styles.outreachDialogHeader}>
              <h3 className={Styles.outreachDialogTitle}>
                Great! Automation is enabled for this play. Would you also like to start outreach for this play now?
              </h3>
              <span className={Styles.recommendedTag}>Strongly Recommended</span>
            </div>
            <div className={Styles.outreachDialogButtons}>
              <button className={Styles.outreachDialogButtonSecondary} onClick={handleSkipOutreach}>
                Maybe Later
              </button>
              <button className={Styles.outreachDialogButtonPrimary} onClick={handleStartOutreach}>
                Start Outreach
              </button>
            </div>
          </div>
        </ModalWrapper>
      )}

      {outreachDialogData && (
        <CampaignCreationDialog
          isOpen={showTemplateModal}
          onClose={handleTemplateModalClose}
          playId={outreachDialogData.companyPlayId}
        />
      )}
    </>
  );
};
