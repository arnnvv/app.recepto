import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@store";
import { setFilterActiveState } from "@store/slices/filter";
import { handleLeadTime } from "@utils/date";
import Lottie from "lottie-react";
import MoreLeadLoadingAnimation from "@assets/animations/more-lead-loading.json";
import usePaginatedLeads from "@hooks/use-paginated-leads";
import LeadCardSkeleton from "../LeadCard/LeadCardShimmer";
import LeadCard, { LeadCardProps } from "../LeadCard";
import Styles from "./index.module.scss";
import { Platform } from "@utils/constants/enums";
import ExploreIcon from "@assets/icons/qualifiedLead/explore.svg";
import EmptyStateImage from "@assets/images/emptystate.png";
import ModalWrapper from "@components/Modal";
import { showToast } from "@components/CustomToast";
import { useRequestContactMutation, useUpdateLeadMutation } from "@services/api/backend/leads";
import UnlockButton from "@components/UnlockButton";
import LeadsPopulationPending from "@components/LeadsPopulationPending";
import { useFetchUserQuery } from "@services/api";
import PlayHypothesisBanner from "../PlayHypothesisBanner";

type LeadsListProps = {
  isArchived?: boolean;
};
type UnarchiveModalState = {
  isOpen: boolean;
  credits?: number;
  leadId?: string;
};

const LeadsList: React.FC<LeadsListProps> = ({ isArchived = false }) => {
  const dispatch = useAppDispatch();
  const [unarchiveModalState, setUnarchiveModalState] = useState<UnarchiveModalState>({
    isOpen: false,
  });
  const superAdminState = useAppSelector((state) => state.superadmin);
  const activeCampaign = useAppSelector((state) => state.activeCampaign);
  const [sendRequestContact] = useRequestContactMutation();
  const [updateLead] = useUpdateLeadMutation();
  const { data: user } = useFetchUserQuery();
  const onboardingStatus = user?.company?.onboarding_status;

  const {
    data: leadsPages,
    isLoading: isLeadsLoading,
    hasMore: hasMoreLeads,
    ref: loadMoreRef,
  } = usePaginatedLeads({
    isArchived,
  });

  const leadCardPages = useMemo(
    () =>
      leadsPages.map((leadsPage) => {
        return leadsPage.reduce((leadCardPage, lead) => {
          const phone = lead.content.author?.phone ? lead.content.author.phone.split("@").at(0)?.trim() : undefined;

          // Optimize phone validation with early return
          if (phone && !/^\d+$/.test(phone)) return leadCardPage;

          const leadCard: LeadCardProps = {
            leadId: lead.id,
            name: lead.content.author?.name || "Someone",
            image: lead.content.author?.photo_url,
            time: handleLeadTime(lead.created_at),
            tags: lead.tags,
            message: lead.content.message,
            rating: lead.rating,
            contacted: lead.is_contacted,
            credits: lead.credits,
            source:
              lead.content.source?.source === Platform.SOCIAL_MEDIA
                ? lead.content.source.social_media_source.type
                : undefined,
            leadType: lead.lead_type,
            shortCode: lead.short_code,
            isArchived: lead.is_archived,
            intentCategory: lead.intent_category || "",
            campaignName: lead.campaign?.name,
          };
          return [...leadCardPage, leadCard];
        }, [] as LeadCardProps[]);
      }),
    [leadsPages, isArchived]
  );

  const handleUnarchiveConfirm = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setUnarchiveModalState?.({
        isOpen: false,
      });
      if (!unarchiveModalState.leadId) return;
      await updateLead({
        id: unarchiveModalState.leadId,
        is_archived: false,
        companyId: superAdminState.active_company?.id,
      });

      showToast.success("Lead has been unarchived", "Lead unarchived", {
        position: "bottom-right",
      });
    },
    [unarchiveModalState.leadId, updateLead, superAdminState.active_company?.id]
  );

  const handelUnarchiveAndUnlockRequest = useCallback(async () => {
    setUnarchiveModalState?.({
      isOpen: false,
    });

    if (!unarchiveModalState.leadId || !activeCampaign.id) return;
    await updateLead({
      id: unarchiveModalState.leadId,
      is_archived: false,
      companyId: superAdminState.active_company?.id,
    });

    showToast.success(
      "Lead has been unlocked & contact details will be updated in your Contacts",
      "Lead unarchived & unlocked",
      {
        position: "bottom-right",
      }
    );
  }, [unarchiveModalState.leadId, updateLead, superAdminState.active_company?.id]);

  useEffect(() => {
    dispatch(setFilterActiveState(true));
    return () => {
      setUnarchiveModalState({
        isOpen: false,
      });
      dispatch(setFilterActiveState(false));
    };
  }, []);

  const handleIntentIconClick = useCallback(() => {
    dispatch(setFilterActiveState(true));
    // dispatch(setLeadTabIndex(index));
  }, [dispatch]);

  // const activeTabIndex = useAppSelector(selectLeadTabIndex);

  const forceLeadsBrewingUI = false;

  // Show LeadsPopulationPending if onboarding is in progress and not archived view
  if (!isArchived && (onboardingStatus === "lead_population_pending" || forceLeadsBrewingUI)) {
    return <LeadsPopulationPending variant="dashboard" />;
  }

  if (isLeadsLoading) {
    return (
      <div className={Styles.dashboardHomePageLeadsBodyList}>
        {Array.from({ length: 9 }, (_, index) => (
          <LeadCardSkeleton key={index} />
        ))}
      </div>
    );
  }
  if (leadCardPages.length === 0 || (leadCardPages.at(0)?.length === 0 && !hasMoreLeads)) {
    return (
      <div className={Styles.dashboardHomePageLeadsBodyListEmpty}>
        <div className={Styles.dashboardHomePageLeadsBodyListEmptyContent}>
          <img
            src={EmptyStateImage}
            alt="Detective bird searching illustration"
            className={Styles.dashboardHomePageLeadsBodyListEmptyImage}
          />
          <h2 className={Styles.dashboardHomePageLeadsBodyListEmptyTitle}>No new leads yet</h2>
          <p className={Styles.dashboardHomePageLeadsBodyListEmptySubtitle}>
            We&apos;ll automatically surface opportunities once your plays uncover more activity. Adjust filters or try
            another category in the meantime.
          </p>

          <button
            type="button"
            className={Styles.dashboardHomePageLeadsBodyListEmptyAction}
            onClick={handleIntentIconClick}
          >
            <img
              className={Styles.dashboardHomePageLeadsBodyListEmptyActionIcon}
              src={ExploreIcon}
              alt="explore plays"
              style={{ color: "var(--Recepto-Grey-Dark-900)" }}
            />
            <span className={Styles.dashboardHomePageLeadsBodyListEmptyActionText}>Browse lead categories</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={Styles.dashboardHomePageLeadsBodyList}>
        {!isArchived && (
          <div className={Styles.dashboardHomePageLeadsBodyListBanner}>
            <PlayHypothesisBanner />
          </div>
        )}
        <div className={Styles.dashboardHomePageLeadsBodyListItem}>
          {(() => {
            const allLeadCards = leadCardPages.flat();

            // Split cards into odd and even indexes
            const leftColumnCards = allLeadCards.filter((_, index) => index % 2 === 0);
            const rightColumnCards = allLeadCards.filter((_, index) => index % 2 === 1);

            // Helper function to render a single card
            const renderCard = (leadCard: LeadCardProps, index: number, isLastCard: boolean) => (
              <div key={`${leadCard.leadId}-${index}`} ref={isLastCard ? loadMoreRef : undefined}>
                <LeadCard {...leadCard} isArchived={isArchived} setUnarchiveModalState={setUnarchiveModalState} />
              </div>
            );

            return (
              <>
                <div className={Styles.dashboardHomePageLeadsBodyListLeftColumn}>
                  {leftColumnCards.map((leadCard, index) =>
                    renderCard(
                      leadCard,
                      index * 2,
                      index === leftColumnCards.length - 1 && rightColumnCards.length === 0
                    )
                  )}
                </div>
                <div className={Styles.dashboardHomePageLeadsBodyListRightColumn}>
                  {rightColumnCards.map((leadCard, index) =>
                    renderCard(leadCard, index * 2 + 1, index === rightColumnCards.length - 1)
                  )}
                </div>
              </>
            );
          })()}
        </div>

        {hasMoreLeads && (
          <div>
            <Lottie style={{ height: "50px", width: "100%" }} animationData={MoreLeadLoadingAnimation} />
          </div>
        )}

        {unarchiveModalState.isOpen && isArchived && (
          <ModalWrapper
            onClose={() =>
              setUnarchiveModalState({
                isOpen: false,
              })
            }
            title="Would you also like to unlock this lead"
          >
            <div className={Styles.modalContent}>
              <p className={Styles.modalContentTitle}>
                If you'd like to follow up on this lead, we recommend unlocking it so you can add it to your Contacts
              </p>

              <div className={Styles.modalContentButtons}>
                <button className={Styles.modalContentButtonsAddLead} onClick={handleUnarchiveConfirm}>
                  Add to Leads Feed
                </button>
                <UnlockButton
                  leadId={unarchiveModalState.leadId ?? ""}
                  credits={unarchiveModalState.credits ?? 0}
                  source="lead_card"
                  sendRequestContact={sendRequestContact}
                  onClick={handelUnarchiveAndUnlockRequest}
                />
              </div>
            </div>
          </ModalWrapper>
        )}
      </div>
    </>
  );
};

export default LeadsList;
// Action creator for setting the active filter in Redux
