import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Pencil } from "lucide-react";
import NavigationBreadcrumb from "@app/components/Breadcrumb";
import SetupIcon from "@app/assets/icons/outreach/setup-nodes.png";
import ReviewAnalyticsIcon from "@app/assets/icons/outreach/review-analytics.png";
import { Icon } from "@iconify/react";
import Styles from "./index.module.scss";
import Button from "@components/Button";
import { useAppDispatch, useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { collapseSidebar, expandSidebar } from "@store/slices/sidebar";
import { setTemplateMode, setSelectedDripTemplate } from "@store/slices/template-node";
import { useGetCompanyPlaysQuery } from "@services/api";
import { useGetPlayTemplateDripMappingsQuery, type TemplateDrip } from "@services/api/backend/outreach";
import { useFetchOutreachConfigAssignToPlayQuery } from "@app/services/api/backend/outreach-config";
import { getPlayColorScheme } from "@utils/color-scheme";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import SequenceEditor from "../components/SequenceEditor";
import InstanceOutboxView from "../components/InstanceOutboxView";
import ReviewSequenceKPIs from "../components/ReviewSequenceKPIs";
import UnsavedChangesWarningModal from "../components/SequenceEditor/UnsavedChangesWarningModal";
import CampaignCreationDialog from "../components/CampaignCreationDialog";
import SetupSequenceEmptyState from "../components/SetupSequenceEmptyState";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@app/components/Dialog";
import { showToast } from "@app/components/CustomToast";
import Tooltip from "@app/components/Tooltip";
import ContentShimmer from "@app/components/ContentShimmer";
import { useFetchUserQuery } from "@services/api";
import { UserRole } from "@utils/constants/enums";
import AvatarGroup from "@components/AvatarGroup";

type TabType = "outbox" | "sequence" | "performance";
type TimelinePeriod = "daily" | "weekly" | "monthly";

interface PlayDetailParams {
  playId: string;
}

const PlayDetail: React.FC = () => {
  const { playId } = useParams<keyof PlayDetailParams>() as PlayDetailParams;
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);
  const [activeTab, setActiveTab] = useState<TabType>("sequence");
  const [showConfetti] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showUnsavedWarning, setShowUnsavedWarning] = useState(false);
  const [showCampaignDialog, setShowCampaignDialog] = useState(false);
  const [campaignDialogSourceType, setCampaignDialogSourceType] = useState<"template_library" | "copy_from_play">(
    "template_library"
  );
  const [campaignDialogInitialDripId, setCampaignDialogInitialDripId] = useState<string | null>(null);
  const [campaignDialogInitialDrip, setCampaignDialogInitialDrip] = useState<TemplateDrip | null>(null);
  const [campaignDialogInitialStep, setCampaignDialogInitialStep] = useState<
    "select_sequence" | "required_inputs" | "lead_timeline" | "select_outreach_profile" | "sequence_review"
  >("select_sequence");
  const [showEditSequenceConfirm, setShowEditSequenceConfirm] = useState(false);
  const [openCreateTemplateOnce, setOpenCreateTemplateOnce] = useState(false);
  const [isInCreateFlow, setIsInCreateFlow] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{ step: number; handler: () => void } | null>(null);
  const [pendingBackNavigation, setPendingBackNavigation] = useState<(() => void) | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [timelinePeriod, setTimelinePeriod] = useState<TimelinePeriod>("weekly");

  const timelineDateRangeLabel = useMemo(() => {
    const now = new Date();
    const format = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    if (timelinePeriod === "daily") {
      return format(now);
    }
    if (timelinePeriod === "weekly") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return `${format(start)} – ${format(now)}`;
    }
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return `${format(start)} – ${format(now)}`;
  }, [timelinePeriod]);

  const mode = useAppSelector((state) => state.templateNode.mode);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const isSuperAdminFromStore = useAppSelector((state) => state.superadmin.is_superadmin);
  const { data: user } = useFetchUserQuery();
  const isSuperAdmin = Boolean(isSuperAdminFromStore || user?.role === UserRole.SUPER_ADMIN);

  const { data: plays, isLoading: isPlaysLoading } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id },
    { skip: !activeCompany?.id }
  );

  const { data: playTemplateMappings } = useGetPlayTemplateDripMappingsQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );

  const { data: outreachConfigs } = useFetchOutreachConfigAssignToPlayQuery({
    companyId: activeCompany?.id || "",
    playId: playId,
  });

  // Find the current play instance
  const playInstance = useMemo(() => {
    if (!plays) return null;
    for (const play of plays) {
      const instance = play.instances.find((i) => i.id === playId);
      if (instance) {
        return {
          ...instance,
          playTitle: play.title,
          playDescription: play.description,
        };
      }
    }
    return null;
  }, [plays, playId]);

  const playColor = useMemo(() => {
    return getPlayColorScheme(playInstance?.id || "");
  }, [playInstance?.id]);

  const PlayIcon = useMemo(() => getIconForPlay(playInstance?.title || ""), [playInstance?.title]);

  const templateMapping = useMemo(() => {
    if (!playTemplateMappings) return null;
    return playTemplateMappings.find(
      (m) => m.play?.id === playId || (m.play as { play_id?: string })?.play_id === playId
    );
  }, [playTemplateMappings, playId]);

  useEffect(() => {
    const handleDirtyStatus = (event: Event) => {
      const customEvent = event as CustomEvent<{ isDirty: boolean }>;
      if (customEvent.detail) {
        setIsDirty(customEvent.detail.isDirty);
      }
    };

    window.addEventListener("dripDirtyStatus", handleDirtyStatus);
    return () => {
      window.removeEventListener("dripDirtyStatus", handleDirtyStatus);
    };
  }, []);

  const handleDirtyChange = useCallback((dirty: boolean) => {
    setIsDirty(dirty);
  }, []);

  // Save drip (Setup only) – dispatches event handled by SequenceEditor
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await new Promise<void>((resolve, reject) => {
        const event = new CustomEvent("saveDripOnNext", { detail: { resolve, reject } });
        const dispatched = window.dispatchEvent(event);
        if (!dispatched) {
          reject(new Error("Save operation failed. Please refresh the page and try again."));
          return;
        }
        setTimeout(() => reject(new Error("Save operation timed out. Please try again.")), 15000);
      });
      showToast.success("Template saved", "Saved", { duration: 3000 });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to save. Please try again.";
      showToast.error(message, "Save Failed", { duration: 5000 });
    } finally {
      setIsSaving(false);
    }
  }, []);

  const handleLaunchCampaign = useCallback(() => {
    setCampaignDialogInitialDripId(selectedDripTemplate?.id ?? null);
    setCampaignDialogInitialDrip(selectedDripTemplate ?? null);
    setCampaignDialogInitialStep("required_inputs");
    setShowCampaignDialog(true);
  }, [selectedDripTemplate]);

  const handleSaveAndContinueFromWarning = useCallback(async () => {
    await handleSave();
    setShowUnsavedWarning(false);
    setIsDirty(false);
    if (pendingBackNavigation) {
      clearTemplateState();
      pendingBackNavigation();
      setPendingBackNavigation(null);
    } else if (pendingNavigation) {
      pendingNavigation.handler();
      setPendingNavigation(null);
    }
  }, [handleSave, pendingBackNavigation, pendingNavigation]);

  // Collapse sidebar when on sequence or outbox tab for consistent design
  useEffect(() => {
    if (activeTab === "sequence" || activeTab === "outbox") {
      dispatch(collapseSidebar());
    } else {
      dispatch(expandSidebar());
    }

    // Cleanup: expand sidebar when component unmounts
    return () => {
      dispatch(expandSidebar());
    };
  }, [activeTab, dispatch]);

  // Clear template state when navigating away
  const clearTemplateState = () => {
    dispatch(setSelectedDripTemplate(null));
  };

  const doNavigateBack = useCallback(() => {
    clearTemplateState();
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/dashboard/outreach-bot");
    }
  }, [navigate]);

  const handleBack = useCallback(async () => {
    // Edit/preview mode (existing template): save silently if dirty, then navigate (no modal)
    if ((mode === "edit" || mode === "preview") && isDirty) {
      try {
        await new Promise<void>((resolve, reject) => {
          const event = new CustomEvent("saveDripOnNext", { detail: { resolve, reject } });
          window.dispatchEvent(event);
          setTimeout(() => reject(new Error("Save timed out")), 15000);
        });
        showToast.success("Changes saved", "Saved", { duration: 2000 });
      } catch {
        showToast.error("Failed to save. Please try again.", "Save Failed", { duration: 5000 });
        return;
      }
      doNavigateBack();
      return;
    }

    // Create mode (or preview): show modal when unsaved / not launched
    if (isDirty) {
      setPendingBackNavigation(() => doNavigateBack);
      setShowUnsavedWarning(true);
      return;
    }

    doNavigateBack();
  }, [mode, isDirty, doNavigateBack]);

  const handleOpenOutreachProfilesStep = () => {
    if (templateMapping?.drip_id) {
      setCampaignDialogInitialDripId(templateMapping.drip_id);
    } else {
      setCampaignDialogInitialDripId(null);
    }
    setCampaignDialogInitialStep("select_outreach_profile");
    setShowCampaignDialog(true);
  };

  // Determine current step: 1 = Setup, 2 = Review
  const currentStep = useMemo(() => {
    if (activeTab === "sequence" && mode === "preview") return 2;
    return 1; // Setup (sequence + edit mode)
  }, [activeTab, mode]);

  // Check if Preview step is accessible (template must be assigned via API OR selected in Redux)
  // This allows users to preview even if they've selected a template but haven't assigned it yet
  const isPreviewAccessible = useMemo(() => {
    // Check if template is assigned via API
    const isAssignedViaApi = templateMapping?.drip_id !== null && templateMapping?.drip_id !== undefined;
    // Check if template is selected in Redux (even if not yet assigned)
    const isSelectedInRedux = selectedDripTemplate !== null && selectedDripTemplate !== undefined;
    return isAssignedViaApi || isSelectedInRedux;
  }, [templateMapping, selectedDripTemplate]);

  // Auto-switch to step 1 if step 2 (Review) becomes disabled (no template selected)
  useEffect(() => {
    if (currentStep === 2 && !isPreviewAccessible) {
      performStepNavigation(1);
    }
  }, [currentStep, isPreviewAccessible]);

  // Internal step navigation handler (without unsaved check)
  const performStepNavigation = (step: number) => {
    if (step === 1) {
      setActiveTab("sequence");
      if (selectedDripTemplate?.id.includes("drip")) {
        dispatch(setTemplateMode("create"));
      } else {
        dispatch(setTemplateMode("edit"));
      }
    } else if (step === 2 && isPreviewAccessible) {
      setActiveTab("sequence");
      dispatch(setTemplateMode("preview"));
    }
  };

  // Handle step navigation with unsaved changes check
  const handleStepClick = (step: number) => {
    const isGoingBack = step < currentStep;
    const isLeavingSequenceTab = (currentStep === 1 || currentStep === 2) && step !== currentStep;
    if (isGoingBack && isLeavingSequenceTab && isDirty) {
      setPendingNavigation({ step, handler: () => performStepNavigation(step) });
      setShowUnsavedWarning(true);
      return;
    }
    performStepNavigation(step);
  };

  // Handle discard and continue from warning modal
  const handleDiscardAndContinue = () => {
    // Close the modal
    setShowUnsavedWarning(false);

    // If it's a back navigation, clear state first
    if (pendingBackNavigation) {
      clearTemplateState();
      pendingBackNavigation();
      setPendingBackNavigation(null);
    } else if (pendingNavigation) {
      // Perform the pending navigation without saving
      pendingNavigation.handler();
      setPendingNavigation(null);
    }
  };

  // Handle cancel from warning modal
  const handleCancelWarning = () => {
    setPendingNavigation(null);
    setPendingBackNavigation(null);
  };

  const segmentTabClass = (step: number) => {
    const classes = [Styles.segmentTab];
    if (currentStep === step) classes.push(Styles.segmentTabActive);
    if (step === 2 && !isPreviewAccessible) classes.push(Styles.segmentTabDisabled);
    return classes.filter(Boolean).join(" ");
  };

  const isPlaysResolved = !isPlaysLoading && plays !== undefined;

  if (!isPlaysResolved) {
    return (
      <div className={Styles.playDetailWrapper}>
        <div className={Styles.playDetailPanel}>
          <div className={Styles.loadingState}>
            <ContentShimmer variant="profile" ariaLabel="Loading play details" />
          </div>
        </div>
      </div>
    );
  }

  if (!playInstance) {
    return (
      <div className={Styles.playDetailWrapper}>
        <div className={Styles.playDetailPanel}>
          <div className={Styles.errorState}>
            <p>Play not found</p>
            <Button
              variant="whiteOutline"
              onClick={handleBack}
              style={{ borderRadius: "12px" }}
              title="Back to Outreach AI"
            >
              <ArrowLeft />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.playDetailWrapper}>
      {/* Confetti effect */}
      {showConfetti && (
        <div className={Styles.confettiContainer}>
          {Array.from({ length: 50 }).map((_, i) => (
            <div
              key={i}
              className={Styles.confetti}
              style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 2}s` }}
            />
          ))}
        </div>
      )}

      {/* Header: breadcrumb + tabs + sender accounts — separate from main content */}
      <header className={Styles.header}>
        <div className={Styles.headerLeft}>
          <NavigationBreadcrumb
            onBack={handleBack}
            backButtonProps={{ title: "Back to Outreach Bot" }}
            items={[
              { label: "Outreach Bot", onClick: () => navigate("/dashboard/outreach-bot") },
              {
                label: playInstance.title,
                icon: (
                  <div className={Styles.playIconBadge} style={{ backgroundColor: playColor.primary }}>
                    <PlayIcon className={Styles.playIcon} strokeWidth={2.5} size={14} color="white" />
                  </div>
                ),
              },
            ]}
            className={Styles.headerBreadcrumb}
          />
          <div className={Styles.segmentTabs}>
            <button className={segmentTabClass(1)} onClick={() => handleStepClick(1)} type="button">
              <img src={SetupIcon} alt="" className={Styles.segmentTabIcon} aria-hidden />
              <span>Setup Sequence</span>
            </button>
            <Tooltip
              content={!isPreviewAccessible ? "Assign a template in Setup to enable Performance" : undefined}
              placement="top"
              disabled={isPreviewAccessible}
            >
              <button
                className={segmentTabClass(2)}
                onClick={() => handleStepClick(2)}
                type="button"
                disabled={!isPreviewAccessible}
              >
                <img src={ReviewAnalyticsIcon} alt="" className={Styles.segmentTabIcon} aria-hidden />
                <span>Performance</span>
              </button>
            </Tooltip>
          </div>
        </div>
        <button
          type="button"
          className={Styles.outreachProfilesButton}
          onClick={handleOpenOutreachProfilesStep}
          title="Sender Accounts"
        >
          <span className={Styles.outreachProfilesLabel}>Sender Accounts</span>
          {outreachConfigs && outreachConfigs.length > 0 && (
            <AvatarGroup
              avatars={outreachConfigs.slice(0, 3).map((config) => ({
                name: config.name,
                image: config.linkedin_profile_picture_url_large ?? undefined,
              }))}
              size="small"
            />
          )}
          {outreachConfigs && outreachConfigs.length > 3 && (
            <span className={Styles.outreachProfilesExtra}>+{outreachConfigs.length - 3}</span>
          )}
        </button>
      </header>

      {/* Tab content — direct child of wrapper */}
      <div className={Styles.tabContent}>
        {activeTab === "sequence" && currentStep === 2 && (
          <div className={Styles.contentHeader}>
            <div className={Styles.contentHeaderTitleRow}>
              <h2 className={Styles.contentHeaderTitle}>Performance over time</h2>
              <span className={Styles.timelineDateRangeTag} aria-label={`Date range: ${timelineDateRangeLabel}`}>
                {timelineDateRangeLabel}
              </span>
            </div>
            <div className={Styles.contentHeaderRight}>
              <div className={Styles.timeRangeSelector} role="group" aria-label="Timeline period">
                {(["daily", "weekly", "monthly"] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    className={timelinePeriod === period ? Styles.timeRangeBtnActive : Styles.timeRangeBtn}
                    onClick={() => setTimelinePeriod(period)}
                    aria-pressed={timelinePeriod === period}
                  >
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {activeTab === "outbox" && (
          <InstanceOutboxView
            instanceId={playId}
            instanceName={playInstance.title}
            instanceDescription={playInstance.description}
            playColor={playColor}
            playTitle={playInstance.playTitle}
            onBack={handleBack}
          />
        )}

        {activeTab === "sequence" &&
          currentStep === 1 &&
          !isPreviewAccessible &&
          !openCreateTemplateOnce &&
          !isInCreateFlow && (
            <SetupSequenceEmptyState
              onSelectTemplates={() => {
                setCampaignDialogSourceType("template_library");
                setShowCampaignDialog(true);
              }}
              onSelectCopyFromPlay={() => {
                setCampaignDialogSourceType("copy_from_play");
                setShowCampaignDialog(true);
              }}
              onSelectFromScratch={() => setOpenCreateTemplateOnce(true)}
              isSuperAdmin={isSuperAdmin}
            />
          )}
        {activeTab === "sequence" &&
          currentStep === 1 &&
          (isPreviewAccessible || openCreateTemplateOnce || isInCreateFlow) && (
            <div className={Styles.sequenceEditorWrapper}>
              <SequenceEditor
                playId={playId}
                currentTemplateId={templateMapping?.drip_id || null}
                openCreateTemplateModalOnce={openCreateTemplateOnce}
                onCreateTemplateModalOpened={() => {
                  setOpenCreateTemplateOnce(false);
                  setIsInCreateFlow(true);
                }}
                onCreateTemplateModalClosed={() => setIsInCreateFlow(false)}
                onSelectTemplates={() => {
                  setCampaignDialogSourceType("template_library");
                  setShowCampaignDialog(true);
                }}
                onOpenEditSequence={templateMapping?.drip_id ? () => setShowEditSequenceConfirm(true) : undefined}
                onSave={handleSave}
                isSaving={isSaving}
                onLaunchCampaign={handleLaunchCampaign}
                onDirtyChange={handleDirtyChange}
              />
            </div>
          )}

        {activeTab === "sequence" && currentStep === 2 && playInstance && (
          <div className={Styles.reviewContent}>
            <ReviewSequenceKPIs
              playId={playId}
              activityDuration={timelinePeriod}
              templateMapping={
                templateMapping
                  ? {
                      decision_makers: templateMapping.decision_makers,
                      emails_sent: templateMapping.emails_sent,
                      linkedins_sent: templateMapping.linkedins_sent,
                    }
                  : null
              }
            />
            <div className={Styles.reviewOutbox}>
              <InstanceOutboxView
                instanceId={playId}
                instanceName={playInstance.title}
                instanceDescription={playInstance.description}
                playColor={playColor}
                playTitle={playInstance.playTitle}
                onBack={handleBack}
              />
            </div>
          </div>
        )}

        {activeTab === "performance" && (
          <div className={Styles.performanceTab}>
            <div className={Styles.comingSoon}>
              <Icon icon="mdi:chart-line" width={48} height={48} />
              <h3>Performance Analytics</h3>
              <p>Coming soon - Track your outreach performance metrics.</p>
            </div>
          </div>
        )}
      </div>

      <CampaignCreationDialog
        isOpen={showCampaignDialog}
        onClose={() => {
          setShowCampaignDialog(false);
          setCampaignDialogSourceType("template_library");
          setCampaignDialogInitialDripId(null);
          setCampaignDialogInitialStep("select_sequence");
        }}
        playId={playId}
        mode={campaignDialogInitialDripId || campaignDialogInitialDrip ? "edit" : "create"}
        initialDripId={campaignDialogInitialDripId ?? undefined}
        initialDrip={campaignDialogInitialDrip}
        initialStep={campaignDialogInitialStep}
        sourceType={campaignDialogSourceType}
      />

      <Dialog open={showEditSequenceConfirm} onOpenChange={setShowEditSequenceConfirm}>
        <DialogContent showCloseButton>
          <DialogHeader>
            <DialogTitle icon={<Pencil size={24} />}>Edit sequence</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <DialogDescription>
              Are you sure you want to edit the sequence? Changes will impact the currently running sequence.
            </DialogDescription>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowEditSequenceConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (templateMapping?.drip_id) {
                  setCampaignDialogInitialDripId(templateMapping.drip_id);
                  setShowCampaignDialog(true);
                }
                setShowEditSequenceConfirm(false);
              }}
            >
              Edit sequence
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UnsavedChangesWarningModal
        isOpen={showUnsavedWarning}
        onClose={() => {
          setShowUnsavedWarning(false);
          setPendingNavigation(null);
          setPendingBackNavigation(null);
          dispatch(setTemplateMode("edit"));
        }}
        onDiscard={handleDiscardAndContinue}
        onCancel={handleCancelWarning}
        onSaveAndContinue={handleSaveAndContinueFromWarning}
        isSaving={isSaving}
      />
    </div>
  );
};

export { PlayDetail as default };
