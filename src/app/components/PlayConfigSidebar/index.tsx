import { Suspense, lazy, useEffect } from "react";
import ContentShimmer from "@app/components/ContentShimmer";
import Styles from "./index.module.scss";
import { X, Check, type LucideIcon } from "lucide-react";
import SavePromptModal from "./components/SavePromptModal";
import PlayStrategySection from "./components/PlayStrategySection";
import PlayHeaderCard from "./components/PlayHeaderCard";
import PlayConfigFooter from "./components/PlayConfigFooter";
import ActivePlaysSidebar from "./components/ActivePlaysSidebar";
import { usePlayConfigState } from "./hooks/usePlayConfigState";
import type { PlayConfigSidebarProps } from "./types";
import { Persona } from "@services/api";

const PLAY_CONFIG_STEPS = [
  {
    step: 0 as const,
    label: "Configuration",
    description: "Tune the main detection rules for this play.",
  },
  {
    step: 1 as const,
    label: "Target Market",
    description: "Choose personas, ICPs, and who this play should prioritize.",
  },
  {
    step: 2 as const,
    label: "Data & Pipeline",
    description: "Control automation, enrichment, and delivery.",
  },
] as const;

const loadPersonaEditModal = () => import("@features/pages/Dashboard/Configuration/components/PersonaEditModal");
const loadProfileCreationChooser = () =>
  import("@features/pages/Dashboard/Configuration/components/ProfileCreationChooser");
const loadTrackListPersonaModal = () =>
  import("@features/pages/Dashboard/Configuration/components/TrackListPersonaModal");
const loadConfigurationStep = () => import("./components/ConfigurationStep");
const loadTargetMarketStep = () => import("./components/TargetMarketStep");
const loadDataPipelineStep = () => import("./components/DataPipelineStep");

const PersonaEditModal = lazy(loadPersonaEditModal);
const ProfileCreationChooser = lazy(loadProfileCreationChooser);
const TrackListPersonaModal = lazy(loadTrackListPersonaModal);
const ConfigurationStep = lazy(loadConfigurationStep);
const TargetMarketStep = lazy(loadTargetMarketStep);
const DataPipelineStep = lazy(loadDataPipelineStep);

const preloadDeferredPlayConfigModules = () => {
  void loadConfigurationStep();
  void loadTargetMarketStep();
  void loadDataPipelineStep();
};

const PlayConfigSidebar: React.FC<PlayConfigSidebarProps> = (props) => {
  const state = usePlayConfigState(props);

  const {
    activeTab,
    setActiveTab,
    configStep,
    setConfigStep,
    isClosing,
    showSavedFeedback,
    showTabSwitchPrompt,
    setShowTabSwitchPrompt,
    showPlaySwitchPrompt,
    setShowPlaySwitchPrompt,
    setHasChanges,
    setPendingNavigateAfterClose,
    setPendingPlaySelection,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    playData,
    playPhotoUrl,
    effectiveTitle,
    colorScheme,
    IconComponent,
    detailedConfig,
    isLoadingConfig,
    editedValues,
    setEditedValues,
    personas,
    personasError,
    isLoadingPersonas,
    selectedPersonaIds,
    setSelectedPersonaIds,
    expandedPersonaIds,
    filterLookup,
    automationEnabled,
    setAutomationEnabled,
    autoEnrichPhone,
    setAutoEnrichPhone,
    credit,
    isEditingTitle,
    setIsEditingTitle,
    editedTitle,
    setEditedTitle,
    isSavingTitle,
    showCreateProfileChooser,
    setShowCreateProfileChooser,
    setIsPersonaModalOpen,
    setIsTrackListPersonaModalOpen,
    editingPersona,
    editingWatchlistPersona,
    isPersonaModalOpen,
    isTrackListPersonaModalOpen,
    pendingNavigateAfterClose,
    handleSidebarMouseLeave,
    handleSidebarMouseEnter,
    handleClose,
    handleBack,
    handleNext,
    handleSelectPlay,
    handleSaveTitle,
    handleCancelEditTitle,
    handleSave,
    handleCreditChange,
    closeWithAnimation,
    handleClosePersonaModal,
    handleCloseWatchlistPersonaModal,
    handleEditPersona,
    togglePersonaExpansion,
    handleManageProfiles,
    confirmPlaySwitch,
    isActivePlaysMode,
    activePlayInstances,
    instanceToPlayMap,
    selectedInstanceId,
    hasChanges,
    isRecommended,
    isInstanceIsActive,
    isSaving,
    autoSaveStatus,
    showPrompt,
    cancelNavigation,
    onClose,
    onSelectPlay,
    navigate,
  } = state;

  const mode = props.mode;
  const isPersonaEditModalOpen = (isPersonaModalOpen || editingPersona !== null) && !editingWatchlistPersona;
  const isTrackListModalOpen = isTrackListPersonaModalOpen || editingWatchlistPersona !== null;

  useEffect(() => {
    const preloadTimeout = window.setTimeout(() => {
      preloadDeferredPlayConfigModules();
    }, 0);

    return () => {
      window.clearTimeout(preloadTimeout);
    };
  }, []);

  const closeButtonClassName = [
    Styles.playFocusedModalCloseButton,
    showCreateProfileChooser ||
    isPersonaModalOpen ||
    editingPersona !== null ||
    isTrackListPersonaModalOpen ||
    editingWatchlistPersona !== null
      ? Styles.playFocusedModalCloseButtonHidden
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const modalClassName = [Styles.playFocusedModal, isClosing ? Styles.playFocusedModalClosing : ""]
    .filter(Boolean)
    .join(" ");

  const contentWrapperClassName = [
    Styles.playConfigContentWrapper,
    activeTab === "playStrategy" ? Styles.playConfigContentWrapperFullWidth : "",
  ]
    .filter(Boolean)
    .join(" ");

  const configureStepFallback = (
    <div className={Styles.playConfigDeferredContent}>
      <ContentShimmer variant="generic" rows={4} ariaLabel="Loading play configuration section" />
    </div>
  );

  const handlePlayStrategyNavClick = () => {
    if (activeTab === "configure" && hasChanges) {
      setShowTabSwitchPrompt(true);
      return;
    }

    setActiveTab("playStrategy");
  };

  const handleConfigureStepNavClick = (step: 0 | 1 | 2) => {
    setActiveTab("configure");
    setConfigStep(step);
  };

  const playStrategyNavItemClassName = [
    Styles.playConfigNavigationRailItem,
    activeTab === "playStrategy" ? Styles.playConfigNavigationRailItemActive : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={Styles.playFocusedModalOverlay}>
      <div className={Styles.playFocusedModalOverlayBackdrop} onClick={handleClose} aria-hidden="true" />
      {showSavedFeedback && (
        <div className={Styles.playFocusedModalSavedFeedback} role="status" aria-live="polite">
          <Check size={20} strokeWidth={3} className={Styles.playFocusedModalSavedFeedbackIcon} />
          <span className={Styles.playFocusedModalSavedFeedbackText}>Changes saved</span>
        </div>
      )}
      <div className={modalClassName}>
        {isActivePlaysMode && onSelectPlay && (
          <ActivePlaysSidebar
            activePlayInstances={activePlayInstances}
            instanceToPlayMap={instanceToPlayMap}
            selectedInstanceId={selectedInstanceId}
            isCollapsed={isSidebarCollapsed}
            onCollapseChange={setIsSidebarCollapsed}
            onSelectPlay={handleSelectPlay}
            onMouseEnter={handleSidebarMouseEnter}
            onMouseLeave={handleSidebarMouseLeave}
          />
        )}

        <div
          className={Styles.playConfigMainContent}
          onClick={isActivePlaysMode && !isSidebarCollapsed ? () => setIsSidebarCollapsed(true) : undefined}
        >
          <div className={Styles.playConfigContent}>
            <div className={contentWrapperClassName}>
              <div className={Styles.playConfigSidebarContent}>
                <div className={Styles.playConfigWorkspace}>
                  <aside className={Styles.playConfigHeaderBlock}>
                    <PlayHeaderCard
                      playPhotoUrl={playPhotoUrl}
                      effectiveTitle={effectiveTitle}
                      description={playData.description}
                      colorScheme={colorScheme}
                      IconComponent={IconComponent as LucideIcon}
                      metadata={
                        detailedConfig?.updated_by_users || detailedConfig?.updated_at
                          ? {
                              updated_at: detailedConfig.updated_at,
                              updated_by_users: detailedConfig.updated_by_users,
                            }
                          : null
                      }
                      mode={mode}
                      isEditingTitle={isEditingTitle}
                      editedTitle={editedTitle}
                      isSavingTitle={isSavingTitle}
                      onEditTitle={() => setIsEditingTitle(true)}
                      onSaveTitle={handleSaveTitle}
                      onCancelEditTitle={handleCancelEditTitle}
                      onTitleChange={setEditedTitle}
                    />

                    <nav className={Styles.playConfigNavigationRail} aria-label="Play navigation">
                      <button
                        type="button"
                        className={playStrategyNavItemClassName}
                        onClick={handlePlayStrategyNavClick}
                      >
                        <span className={Styles.playConfigNavigationRailItemEyebrow}>Overview</span>
                        <span className={Styles.playConfigNavigationRailItemTitle}>Play Strategy</span>
                        <span className={Styles.playConfigNavigationRailItemDescription}>
                          Visualize how this play turns source signals into qualified leads.
                        </span>
                      </button>

                      <div className={Styles.playConfigNavigationRailSection}>
                        <span className={Styles.playConfigNavigationRailSectionLabel}>Configure</span>
                        {PLAY_CONFIG_STEPS.map((item) => {
                          const stepItemClassName = [
                            Styles.playConfigNavigationRailStep,
                            activeTab === "configure" && configStep === item.step
                              ? Styles.playConfigNavigationRailStepActive
                              : "",
                            activeTab === "configure" && configStep > item.step
                              ? Styles.playConfigNavigationRailStepCompleted
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ");

                          return (
                            <button
                              key={item.step}
                              type="button"
                              className={stepItemClassName}
                              onClick={() => handleConfigureStepNavClick(item.step)}
                            >
                              <span className={Styles.playConfigNavigationRailStepIndex}>{item.step + 1}</span>
                              <span className={Styles.playConfigNavigationRailStepContent}>
                                <span className={Styles.playConfigNavigationRailStepTitle}>{item.label}</span>
                                <span className={Styles.playConfigNavigationRailStepDescription}>
                                  {item.description}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </nav>
                  </aside>

                  <div className={Styles.playConfigBodyColumn}>
                    {activeTab === "playStrategy" && (
                      <PlayStrategySection
                        steps={detailedConfig?.steps}
                        playTitle={effectiveTitle}
                        playData={playData}
                        selectedInstanceId={selectedInstanceId}
                        preferHorizontalScroll={isActivePlaysMode && !isSidebarCollapsed}
                        onConfigureClick={() => {
                          setActiveTab("configure");
                          setConfigStep(0);
                        }}
                      />
                    )}

                    {activeTab === "configure" && (
                      <div className={Styles.playConfigConfigureLayout}>
                        <div className={Styles.playConfigConfigureContent}>
                          <Suspense fallback={configureStepFallback}>
                            {configStep === 0 && (
                              <ConfigurationStep
                                detailedConfig={detailedConfig}
                                editedValues={editedValues}
                                onEditedValuesChange={setEditedValues}
                                isLoadingConfig={isLoadingConfig}
                              />
                            )}

                            {configStep === 1 && (
                              <TargetMarketStep
                                personas={personas}
                                personasError={personasError}
                                isLoadingPersonas={isLoadingPersonas}
                                selectedPersonaIds={selectedPersonaIds}
                                expandedPersonaIds={expandedPersonaIds}
                                filterLookup={filterLookup}
                                onSelectedPersonaIdsChange={setSelectedPersonaIds}
                                onTogglePersonaExpansion={togglePersonaExpansion}
                                onEditPersona={handleEditPersona}
                                onCreateProfile={() => setShowCreateProfileChooser(true)}
                                onManageProfiles={handleManageProfiles}
                              />
                            )}

                            {configStep === 2 && (
                              <DataPipelineStep
                                automationEnabled={automationEnabled}
                                autoEnrichPhone={autoEnrichPhone}
                                credit={credit}
                                onAutomationChange={setAutomationEnabled}
                                onAutoEnrichPhoneChange={setAutoEnrichPhone}
                                onCreditChange={handleCreditChange}
                                IconComponent={IconComponent as LucideIcon}
                              />
                            )}
                          </Suspense>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {activeTab === "configure" && (
            <PlayConfigFooter
              activeTab={activeTab}
              configStep={configStep}
              mode={mode}
              hasChanges={hasChanges}
              isRecommended={isRecommended ?? false}
              isInstanceIsActive={isInstanceIsActive}
              isSaving={isSaving}
              autoSaveStatus={autoSaveStatus}
              isLoadingConfig={isLoadingConfig}
              onBack={handleBack}
              onSave={async () => {
                const response = await handleSave();
                if (response?.error === null) {
                  closeWithAnimation(() => onClose());
                }
                return response;
              }}
              onNext={handleNext}
            />
          )}
        </div>
      </div>

      <button className={closeButtonClassName} onClick={handleClose} title="Close">
        <X size={24} />
      </button>

      <SavePromptModal
        isOpen={showPrompt}
        onClose={cancelNavigation}
        title="Save changes before leaving ?"
        message="WARNING: You have unsaved changes. Press 'Save & continue' to save your changes, or 'Don't Save' to lose these changes."
        onDonSave={() => {
          closeWithAnimation(() => {
            setHasChanges(false);
            cancelNavigation();
            onClose();
            if (pendingNavigateAfterClose) {
              navigate(pendingNavigateAfterClose);
              setPendingNavigateAfterClose(null);
            }
          });
        }}
        onSaveAndContinue={async () => {
          const response = await handleSave();
          if (response?.error !== null) {
            cancelNavigation();
          } else {
            closeWithAnimation(() => {
              setHasChanges(false);
              cancelNavigation();
              onClose();
              if (pendingNavigateAfterClose) {
                navigate(pendingNavigateAfterClose);
                setPendingNavigateAfterClose(null);
              }
            });
          }
        }}
        isSaving={isSaving}
      />

      <SavePromptModal
        isOpen={showTabSwitchPrompt}
        onClose={() => setShowTabSwitchPrompt(false)}
        title="Save changes before switching?"
        message="You have unsaved changes. Press 'Save & continue' to save your changes, or 'Don't Save' to lose these changes."
        onDonSave={() => {
          setHasChanges(false);
          setActiveTab("playStrategy");
          setShowTabSwitchPrompt(false);
        }}
        onSaveAndContinue={async () => {
          const response = await handleSave();
          if (response?.error !== null) {
            return;
          }
          setHasChanges(false);
          setActiveTab("playStrategy");
          setShowTabSwitchPrompt(false);
        }}
        isSaving={isSaving}
      />

      <SavePromptModal
        isOpen={showPlaySwitchPrompt}
        onClose={() => setShowPlaySwitchPrompt(false)}
        title="Save changes before switching?"
        message="You have unsaved changes. Press 'Save & switch' to save your changes, or 'Don't save' to lose these changes and switch plays."
        onDonSave={() => confirmPlaySwitch(false)}
        onSaveAndContinue={() => confirmPlaySwitch(true)}
        isSaving={isSaving}
        onCancel={() => {
          setShowPlaySwitchPrompt(false);
          setPendingPlaySelection(null);
        }}
        saveButtonLabel="Save & Switch"
      />

      <Suspense fallback={null}>
        {isPersonaEditModalOpen && (
          <PersonaEditModal
            persona={editingPersona}
            isOpen={isPersonaEditModalOpen}
            onClose={handleClosePersonaModal}
            onSuccess={handleClosePersonaModal}
          />
        )}

        {showCreateProfileChooser && (
          <ProfileCreationChooser
            isOpen={showCreateProfileChooser}
            onClose={() => setShowCreateProfileChooser(false)}
            onSelect={(option: "define" | "track-list") => {
              if (option === "define") {
                setIsPersonaModalOpen(true);
              } else {
                setIsTrackListPersonaModalOpen(true);
              }
            }}
          />
        )}

        {isTrackListModalOpen && (
          <TrackListPersonaModal
            isOpen={isTrackListModalOpen}
            persona={editingWatchlistPersona}
            onClose={handleCloseWatchlistPersonaModal}
            onSuccess={(newPersona: Persona) => {
              if (newPersona.id && !selectedPersonaIds.includes(newPersona.id)) {
                setSelectedPersonaIds([...selectedPersonaIds, newPersona.id]);
              }
              handleCloseWatchlistPersonaModal();
            }}
          />
        )}
      </Suspense>
    </div>
  );
};

export default PlayConfigSidebar;
export type { PlayConfigSidebarProps } from "./types";
