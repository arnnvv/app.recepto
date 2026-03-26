import { useGetPlaysQuery } from "@services/api/backend/plays";
import Styles from "./index.module.scss";
import PlayListShimmer from "./PlayListShimmer";
import PlayConfigSidebar from "@components/PlayConfigSidebar";
import PlayInstanceCard from "./PlayInstanceCard";
import PlayCard from "./PlayCard";
import { useMemo, useState, useEffect, useRef } from "react";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { Plays } from "@app/types/model/plays";
import ModalWrapper from "@components/Modal";
import { useFetchUserQuery } from "@services/api";
import { ArrowDownUp } from "lucide-react";
import CampaignCreationDialog from "@features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog";

type PlayLibraryModalProps = {
  searchTerm: string;
  selectedCategory: string;
  selectedPlayView: "all" | "activated" | "available";
  playToOpen?: string | null;
  instanceToOpen?: { playId: string; instanceId: string } | null;
  trashIconRef?: React.RefObject<HTMLButtonElement>;
  onTrashAnimationTrigger?: () => void;
  onClearFilters: () => void;
  onPlayOpened?: () => void;
  onInstanceOpened?: () => void;
  onInactiveInstancesChange?: (instances: Array<{ instance: any; play: Plays }>) => void;
  onInstanceEdit?: (play: Plays, instanceId: string) => void;
  onCreateVariant?: (playId: string) => void;
  isAiSearch?: boolean;
  aiSearchResults?: Plays[];
  isAiLoading?: boolean;
  onSwitchToNormalSearch?: () => void;
};

const PlayLibraryModal = ({
  searchTerm,
  selectedCategory,
  selectedPlayView,
  playToOpen,
  instanceToOpen,
  trashIconRef,
  onTrashAnimationTrigger,
  onClearFilters,
  onPlayOpened,
  onInstanceOpened,
  onInactiveInstancesChange,
  isAiSearch = false,
  aiSearchResults,
  isAiLoading = false,
  onSwitchToNormalSearch,
}: PlayLibraryModalProps) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: plays, isLoading: isLoadingPlays } = useGetPlaysQuery(
    { companyId: activeCompany?.id || "" },
    { skip: !activeCompany?.id }
  );
  const { data: user } = useFetchUserQuery();
  const recommendedSectionRef = useRef<HTMLDivElement>(null);

  const onboardingStatus = user?.company?.onboarding_status;
  const isFocusMode = selectedPlayView === "all" && onboardingStatus === "play_activation_pending";

  // Auto-scroll to recommended section when focus mode is active
  useEffect(() => {
    if (isFocusMode && recommendedSectionRef.current && plays && !isLoadingPlays) {
      setTimeout(() => {
        recommendedSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [isFocusMode, plays, isLoadingPlays]);

  // State for config sidebar in create mode
  const [showConfigSidebar, setShowConfigSidebar] = useState(false);
  const [selectedPlayForCreate, setSelectedPlayForCreate] = useState<{
    id: string;
    title: string;
    description: string;
    hypothesis?: string;
  } | null>(null);

  // State for config sidebar in edit mode
  const [showEditSidebar, setShowEditSidebar] = useState(false);
  const [selectedInstanceForEdit, setSelectedInstanceForEdit] = useState<{
    playData: Plays;
    companyPlayId: string;
    selectedInstanceId: string;
  } | null>(null);

  // State for outreach confirmation dialog
  const [showOutreachDialog, setShowOutreachDialog] = useState(false);
  const [outreachDialogData, setOutreachDialogData] = useState<{
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: any;
  } | null>(null);

  // State for campaign creation dialog (replaces deprecated TemplateSelectionModal)
  const [showCampaignDialog, setShowCampaignDialog] = useState(false);

  // State for sort order
  const [sortOrder, setSortOrder] = useState<"last_updated" | "default">("default");

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "last_updated" ? "default" : "last_updated"));
  };

  const handleCreateInstance = (playId: string) => {
    const play = plays?.find((p) => p.id === playId);
    if (play) {
      setSelectedPlayForCreate({
        id: play.id,
        title: play.title,
        description: play.description,
        hypothesis: play.hypothesis,
      });
      setShowConfigSidebar(true);
    }
  };

  // Open play when playToOpen is set
  useEffect(() => {
    if (playToOpen && plays) {
      const play = plays.find((p) => p.id === playToOpen);
      if (play) {
        setSelectedPlayForCreate({
          id: play.id,
          title: play.title,
          description: play.description,
          hypothesis: play.hypothesis,
        });
        setShowConfigSidebar(true);
        onPlayOpened?.();
      }
    }
  }, [playToOpen, plays, onPlayOpened]);

  // Open instance when instanceToOpen is set
  useEffect(() => {
    if (instanceToOpen && plays) {
      const play = plays.find((p) => p.id === instanceToOpen.playId);
      if (play) {
        const instance = play.instances?.find((i) => i.id === instanceToOpen.instanceId);
        if (instance) {
          setSelectedInstanceForEdit({
            playData: play,
            companyPlayId: instance.id,
            selectedInstanceId: instance.id,
          });
          setShowEditSidebar(true);
          onInstanceOpened?.();
        }
      }
    }
  }, [instanceToOpen, plays, onInstanceOpened]);

  // const handleRecommendedPlayActivate = (playId: string) => {
  //   const play = plays?.find((p) => p.id === playId);
  //   if (play) {
  //     // Find the recommended instance (non-active with recommended: true)
  //     const recommendedInstance = play.instances.find(
  //       (instance) => !instance.is_active && instance.recommended === true
  //     );

  //     if (recommendedInstance) {
  //       setSelectedInstanceForEdit({
  //         playData: play,
  //         companyPlayId: recommendedInstance.id,
  //         selectedInstanceId: recommendedInstance.id,
  //       });
  //       setShowEditSidebar(true);
  //     }
  //   }
  // };

  const handleCloseSidebar = () => {
    setShowConfigSidebar(false);
    setSelectedPlayForCreate(null);
  };

  const handleCloseEditSidebar = () => {
    setShowEditSidebar(false);
    setSelectedInstanceForEdit(null);
  };

  const handleSelectPlayForEdit = (play: Plays, instanceId?: string) => {
    if (!instanceId) return;
    const instance = play.instances?.find((i) => i.id === instanceId);
    if (!instance) return;
    setSelectedInstanceForEdit({
      playData: play,
      companyPlayId: instance.id,
      selectedInstanceId: instance.id,
    });
  };

  // Handler for when automation is saved successfully
  const handleAutomationSaveSuccess = (playData: {
    companyPlayId: string;
    playName: string;
    playDescription: string;
    playColor: any;
  }) => {
    setOutreachDialogData(playData);
    setShowOutreachDialog(true);
  };

  // Handler for starting outreach
  const handleStartOutreach = () => {
    setShowOutreachDialog(false);
    setShowCampaignDialog(true);
  };

  // Handler for skipping outreach
  const handleSkipOutreach = () => {
    setShowOutreachDialog(false);
    setOutreachDialogData(null);
  };

  // Handler for template modal close
  const handleTemplateModalClose = () => {
    setShowCampaignDialog(false);
    setOutreachDialogData(null);
  };

  // Separate plays into activated (with instances) and non-activated (without instances)
  const filteredPlays = useMemo(() => {
    if (!plays) return [];

    const filtered = plays.filter((play) => {
      const searchLower = searchTerm.toLowerCase().trim();
      const matchesSearch =
        searchLower === "" ||
        play.title.toLowerCase().includes(searchLower) ||
        (play.description && play.description.toLowerCase().includes(searchLower)) ||
        (play.instances &&
          play.instances.length > 0 &&
          play.instances.some(
            (instance) =>
              (instance.title && instance.title.toLowerCase().includes(searchLower)) ||
              (instance.description && instance.description.toLowerCase().includes(searchLower))
          ));

      const matchesCategory = selectedCategory === "All" || play.super_category === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    // filtered.forEach((play) => {
    //   if (play.instances && play.instances.length > 0) {
    //     // Check if any instance is non-active and recommended
    //     const hasRecommendedInstance = play.instances.some(
    //       (instance) => !instance.is_active && instance.recommended === true
    //     );

    //     const hasNonActiveInstance = play.instances.some(
    //       (instance) => !instance.is_active && instance.recommended === false
    //     );

    //     if (hasRecommendedInstance) {
    //       recommended.push(play);
    //     } else if (hasNonActiveInstance) {
    //       nonActivated.push(play);
    //     } else {
    //       activated.push(play);
    //     }
    //   }
    // })
    return filtered;
  }, [plays, searchTerm, selectedCategory]);

  // Helper: Get inactive instances (inactive and not recommended) from all plays
  // These are the same instances shown in "Activated Plays" section that are inactive
  const inactiveInstances = useMemo(() => {
    return filteredPlays.flatMap((play) =>
      play.instances
        .filter(
          (instance) =>
            instance.is_active === false && (instance.recommended === false || instance.recommended === undefined)
        )
        .map((instance) => ({ instance, play }))
    );
  }, [filteredPlays]);

  // Notify parent of inactive instances changes
  useEffect(() => {
    if (onInactiveInstancesChange) {
      onInactiveInstancesChange(inactiveInstances);
    }
  }, [inactiveInstances, onInactiveInstancesChange]);

  const sortedActivatedInstances = useMemo(() => {
    const instancesWithPlay = filteredPlays.flatMap((play) =>
      play.instances.filter((instance) => instance.is_active === true).map((instance) => ({ instance, play }))
    );

    if (sortOrder === "default") {
      return instancesWithPlay;
    }

    return instancesWithPlay.sort((a, b) => {
      // Use updated_at if available, otherwise 0
      const dateA = new Date(a.instance.updated_at || 0).getTime();
      const dateB = new Date(b.instance.updated_at || 0).getTime();
      return dateB - dateA;
    });
  }, [filteredPlays, sortOrder]);

  const handleInstanceEdit = (play: Plays, instanceId: string) => {
    setSelectedInstanceForEdit({
      playData: play,
      companyPlayId: instanceId,
      selectedInstanceId: instanceId,
    });
    setShowEditSidebar(true);
  };

  return (
    <>
      <div className={Styles.playLibraryModal}>
        <div className={Styles.playListContainer}>
          {!plays || isLoadingPlays ? (
            <PlayListShimmer />
          ) : isAiSearch ? (
            <div className={Styles.allPlaysContainer}>
              <div className={Styles.playsSection}>
                <h3 className={Styles.sectionHeader}>AI Recommendations</h3>
                {isAiLoading ? (
                  <PlayListShimmer />
                ) : aiSearchResults === undefined ? (
                  <div className={Styles.noResultsContainer}>
                    <h3 className={Styles.noResultsTitle}>Search for AI recommendations</h3>
                    <p className={Styles.noResultsDescription}>
                      Type your query and press Enter or click the search button to get AI-powered play suggestions.
                    </p>
                  </div>
                ) : aiSearchResults.length > 0 ? (
                  <div className={Styles.cardsGrid}>
                    {aiSearchResults.map((play) => (
                      <PlayCard
                        key={play.id}
                        title={play.title}
                        playId={play.id}
                        description={play.description}
                        hypothesis={play.hypothesis}
                        photo_url={play.photo_url}
                        super_category={play.super_category}
                        variant="available"
                        ctaLabel="Activate"
                        onPrimaryAction={() => handleCreateInstance(play.id)}
                        onCardClick={() => handleCreateInstance(play.id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={Styles.aiNoResultsContainer}>
                    {/* Empty state Illustration */}
                    <div className={Styles.aiNoResultsIllustration}>
                      <img
                        src="/images/airesultsnotfound.png"
                        alt="No results found"
                        className={Styles.aiNoResultsImage}
                      />
                    </div>

                    {/* Main message */}
                    <div className={Styles.aiNoResultsContent}>
                      <h3 className={Styles.aiNoResultsTitle}>We couldn't find what you're looking for</h3>
                      <p className={Styles.aiNoResultsDescription}>
                        No plays matched your search. Try different keywords or browse all available plays.
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className={Styles.aiNoResultsActions}>
                      <button
                        type="button"
                        className={Styles.aiNoResultsActionSecondary}
                        onClick={() => {
                          if (onSwitchToNormalSearch) {
                            onSwitchToNormalSearch();
                          }
                        }}
                      >
                        Browse All Plays
                      </button>
                      <button
                        type="button"
                        className={Styles.aiNoResultsActionPrimary}
                        onClick={() => {
                          const customPlay = plays?.find((play) => play.title === "Custom Play");
                          if (customPlay) {
                            handleCreateInstance(customPlay.id);
                          }
                        }}
                      >
                        Create Custom Play
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {selectedPlayView === "all" && (
                <>
                  {filteredPlays.length > 0 ? (
                    <div className={Styles.allPlaysContainer}>
                      {!isFocusMode && filteredPlays.flatMap((play) => play.instances).length > 0 && (
                        <div className={Styles.playsSection}>
                          <div className={Styles.sectionHeaderContainer}>
                            <h3 className={Styles.sectionHeader}>
                              Activated Plays {`(${sortedActivatedInstances.length})`}
                            </h3>
                            <button className={Styles.sortButton} onClick={toggleSortOrder}>
                              <ArrowDownUp />
                              {sortOrder === "last_updated" ? "Last Updated" : "Default"}
                            </button>
                          </div>
                          <div className={Styles.cardsGrid}>
                            {sortedActivatedInstances.map(({ instance, play }) => (
                              <PlayInstanceCard
                                key={`${instance.id}-${play.id}`}
                                instance={instance}
                                playTitle={instance.title || play.title}
                                playPhotoUrl={instance.photo_url || play.photo_url}
                                playData={play}
                                trashIconRef={trashIconRef}
                                onTrashAnimationTrigger={onTrashAnimationTrigger}
                                onEdit={() => handleInstanceEdit(play, instance.id)}
                                onCreateVariant={() => handleCreateInstance(play.id)}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                      {!isFocusMode &&
                        filteredPlays.flatMap((play) =>
                          play.instances.filter((instance) => instance.is_active === true)
                        ).length > 0 && <div className={Styles.sectionDivider} />}
                      {filteredPlays.filter((play) =>
                        play.instances.some((instance) => !instance.is_active && instance.recommended === true)
                      ).length > 0 && (
                        <div
                          ref={recommendedSectionRef}
                          className={`${Styles.playsSection} ${isFocusMode ? Styles.playsSectionFocusMode : ""}`}
                        >
                          <h3 className={Styles.sectionHeader}>Our Recommendations for You</h3>
                          <div className={Styles.cardsGrid}>
                            {filteredPlays.flatMap((play) =>
                              play.instances.map(
                                (instance) =>
                                  !instance.is_active &&
                                  instance.recommended === true && (
                                    <PlayInstanceCard
                                      key={`${instance.id}-${play.id}`}
                                      instance={instance}
                                      playTitle={instance.title || play.title}
                                      playPhotoUrl={instance.photo_url || play.photo_url}
                                      playData={play}
                                      badgeLabel="Recepto Recommended"
                                      trashIconRef={trashIconRef}
                                      onTrashAnimationTrigger={onTrashAnimationTrigger}
                                      onEdit={() => handleInstanceEdit(play, instance.id)}
                                      onCreateVariant={() => handleCreateInstance(play.id)}
                                    />
                                  )
                              )
                            )}
                          </div>
                        </div>
                      )}
                      {!isFocusMode &&
                        filteredPlays.filter((play) =>
                          play.instances.some(
                            (instance) => instance.recommended === true && instance.is_active === false
                          )
                        ).length > 0 && <div className={Styles.sectionDivider} />}
                      {!isFocusMode &&
                        (() => {
                          const availablePlays = filteredPlays;
                          const customPlay = availablePlays.find((play) => play.title === "Custom Play");
                          const otherPlays = availablePlays.filter((play) => play.title !== "Custom Play");
                          const playsToShow = [...otherPlays, ...(customPlay ? [customPlay] : [])];

                          return (
                            playsToShow.length > 0 && (
                              <div className={Styles.playsSection}>
                                <h3 className={Styles.sectionHeader}>Available Plays {`(${availablePlays.length})`}</h3>
                                <div className={Styles.cardsGrid}>
                                  {playsToShow.map((play) => (
                                    <PlayCard
                                      key={play.id}
                                      title={play.title || play.title}
                                      description={play.description}
                                      hypothesis={play.hypothesis}
                                      photo_url={play.photo_url}
                                      super_category={play.super_category}
                                      variant={play.title === "Custom Play" ? "custom" : "available"}
                                      ctaLabel="Activate"
                                      onPrimaryAction={() => handleCreateInstance(play.id)}
                                      onCardClick={() => handleCreateInstance(play.id)}
                                    />
                                  ))}
                                </div>
                              </div>
                            )
                          );
                        })()}
                    </div>
                  ) : (
                    <div className={Styles.noResultsContainer}>
                      <h3 className={Styles.noResultsTitle}>No plays found</h3>
                      <p className={Styles.noResultsDescription}>
                        {searchTerm
                          ? `No plays found matching "${searchTerm}".`
                          : "Try adjusting your filters or search to see plays here."}
                      </p>
                      <button className={Styles.clearFiltersButton} onClick={onClearFilters}>
                        Clear Search Fields
                      </button>
                    </div>
                  )}
                </>
              )}

              {selectedPlayView === "activated" && (
                <>
                  {filteredPlays.length > 0 ? (
                    <div className={Styles.allPlaysContainer}>
                      {filteredPlays.filter((play) => play.instances.some((instance) => instance.is_active === true))
                        .length > 0 && (
                        <div className={Styles.playsSection}>
                          <div className={Styles.sectionHeaderContainer}>
                            <h3 className={Styles.sectionHeader}>
                              Activated Plays {`(${sortedActivatedInstances.length})`}
                            </h3>
                            <button className={Styles.sortButton} onClick={toggleSortOrder}>
                              <ArrowDownUp />
                              {sortOrder === "last_updated" ? "Last Updated" : "Default"}
                            </button>
                          </div>
                          <div className={Styles.cardsGrid}>
                            {sortedActivatedInstances.map(({ instance, play }) => (
                              <PlayInstanceCard
                                key={`${instance.id}-${play.id}`}
                                instance={instance}
                                playTitle={instance.title || play.title}
                                playPhotoUrl={instance.photo_url || play.photo_url}
                                playData={play}
                                trashIconRef={trashIconRef}
                                onTrashAnimationTrigger={onTrashAnimationTrigger}
                                onEdit={() => handleInstanceEdit(play, instance.id)}
                                onCreateVariant={() => handleCreateInstance(play.id)}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                      {filteredPlays.filter((play) =>
                        play.instances.some(
                          (instance) =>
                            instance.is_active === true ||
                            (instance.is_active === false && instance.recommended === false)
                        )
                      ).length > 0 &&
                        filteredPlays.filter((play) =>
                          play.instances.some(
                            (instance) =>
                              instance.is_active === false ||
                              (instance.is_active === true && instance.recommended === false)
                          )
                        ).length > 0 && <div className={Styles.sectionDivider} />}
                      {filteredPlays.filter((play) =>
                        play.instances.some((instance) => !instance.is_active && instance.recommended === true)
                      ).length > 0 && (
                        <div className={Styles.playsSection}>
                          <h3 className={Styles.sectionHeader}>Our Recommendations for You</h3>
                          <div className={Styles.cardsGrid}>
                            {filteredPlays.flatMap((play) =>
                              play.instances.map(
                                (instance) =>
                                  !instance.is_active &&
                                  instance.recommended === true && (
                                    <PlayInstanceCard
                                      key={`${instance.id}-${play.id}`}
                                      instance={instance}
                                      playTitle={instance.title || play.title}
                                      playPhotoUrl={instance.photo_url || play.photo_url}
                                      playData={play}
                                      badgeLabel="Recepto Recommended"
                                      trashIconRef={trashIconRef}
                                      onTrashAnimationTrigger={onTrashAnimationTrigger}
                                      onEdit={() => handleInstanceEdit(play, instance.id)}
                                      onCreateVariant={() => handleCreateInstance(play.id)}
                                    />
                                  )
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className={Styles.noResultsContainer}>
                      <h3 className={Styles.noResultsTitle}>No active plays found</h3>
                      <p className={Styles.noResultsDescription}>
                        {searchTerm
                          ? `No active plays found matching "${searchTerm}".`
                          : "You have not activated any plays yet."}
                      </p>
                      <button className={Styles.clearFiltersButton} onClick={onClearFilters}>
                        Clear Search Fields
                      </button>
                    </div>
                  )}
                </>
              )}

              {selectedPlayView === "available" && (
                <>
                  {filteredPlays.filter((play) =>
                    play.instances.some((instance) => !instance.is_active && instance.recommended === true)
                  ).length > 0 || filteredPlays.length > 0 ? (
                    <div className={Styles.allPlaysContainer}>
                      {filteredPlays.filter((play) =>
                        play.instances.some((instance) => !instance.is_active && instance.recommended === true)
                      ).length > 0 && (
                        <div className={Styles.playsSection}>
                          <h3 className={Styles.sectionHeader}>Our Recommendations for You</h3>
                          <div className={Styles.cardsGrid}>
                            {filteredPlays.flatMap((play) =>
                              play.instances.map(
                                (instance) =>
                                  !instance.is_active &&
                                  instance.recommended === true && (
                                    <PlayInstanceCard
                                      key={`${instance.id}-${play.id}`}
                                      instance={instance}
                                      playTitle={instance.title || play.title}
                                      playPhotoUrl={instance.photo_url || play.photo_url}
                                      playData={play}
                                      trashIconRef={trashIconRef}
                                      onEdit={() => handleInstanceEdit(play, instance.id)}
                                      onCreateVariant={() => handleCreateInstance(play.id)}
                                      badgeLabel="Recepto Recommended"
                                    />
                                  )
                              )
                            )}
                          </div>
                        </div>
                      )}
                      {filteredPlays.filter((play) =>
                        play.instances.some((instance) => !instance.is_active && instance.recommended === true)
                      ).length > 0 &&
                        filteredPlays.length > 0 && <div className={Styles.sectionDivider} />}
                      {(() => {
                        const availablePlays = filteredPlays;
                        const customPlay = availablePlays.find((play) => play.title === "Custom Play");
                        const otherPlays = availablePlays.filter((play) => play.title !== "Custom Play");
                        const playsToShow = [...otherPlays, ...(customPlay ? [customPlay] : [])];

                        return (
                          playsToShow.length > 0 && (
                            <div className={Styles.playsSection}>
                              <h3 className={Styles.sectionHeader}>Available Plays {`(${availablePlays.length})`}</h3>
                              <div className={Styles.cardsGrid}>
                                {playsToShow.map((play) => (
                                  <PlayCard
                                    key={play.id}
                                    title={play.title}
                                    playId={play.id}
                                    description={play.description}
                                    hypothesis={play.hypothesis}
                                    photo_url={play.photo_url}
                                    super_category={play.super_category}
                                    variant={play.title === "Custom Play" ? "custom" : "available"}
                                    ctaLabel="Activate"
                                    onPrimaryAction={() => handleCreateInstance(play.id)}
                                    onCardClick={() => handleCreateInstance(play.id)}
                                  />
                                ))}
                              </div>
                            </div>
                          )
                        );
                      })()}
                    </div>
                  ) : (
                    <div className={Styles.noResultsContainer}>
                      <h3 className={Styles.noResultsTitle}>No plays available</h3>
                      <p className={Styles.noResultsDescription}>
                        {searchTerm
                          ? `No available plays found matching "${searchTerm}".`
                          : "No plays available in the selected category right now."}
                      </p>
                      <button className={Styles.clearFiltersButton} onClick={onClearFilters}>
                        Clear Search Fields
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {showConfigSidebar && selectedPlayForCreate && (
        <PlayConfigSidebar
          mode="create"
          playId={selectedPlayForCreate.id}
          playData={
            {
              id: selectedPlayForCreate.id,
              title: selectedPlayForCreate.title,
              description: selectedPlayForCreate.description,
              hypothesis: selectedPlayForCreate.hypothesis,
            } as any
          }
          onClose={handleCloseSidebar}
        />
      )}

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
        />
      )}

      {/* Outreach Confirmation Dialog */}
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

      {/* Campaign Creation Dialog (replaces deprecated TemplateSelectionModal) */}
      {outreachDialogData && (
        <CampaignCreationDialog
          isOpen={showCampaignDialog}
          onClose={handleTemplateModalClose}
          playId={outreachDialogData.companyPlayId}
        />
      )}
    </>
  );
};

export default PlayLibraryModal;
