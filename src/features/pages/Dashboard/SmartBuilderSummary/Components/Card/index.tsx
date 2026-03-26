import { useMemo, useState } from "react";
import Styles from "./index.module.scss";
import { FeedbackType } from "@utils/constants/enums";
import LeadTag from "@components/LeadTag";
import FeedBackIcon from "@assets/icons/new/feedback.svg";
import StarIcon from "@assets/icons/new/star-sprinkle.svg";
import IntentSummary from "@components/IntentSummary";
import CardProfile from "@features/pages/Dashboard/Components/Profile";
import Tooltip from "@components/Tooltip";
import ContactCounts from "../ContactOverview";
import Lottie from "lottie-react";
import MoreLeadLoadingAnimation from "@assets/animations/more-lead-loading.json";
import { CampaignAccount } from "@app/types";
import FeedbackModal from "@features/layouts/DashboardLayout/components/FeedbackModal";
import { track } from "@services/analytics/mixpanel";
import { LeadActionEvent } from "@utils/constants/mixpanel-events";
import { useAppSelector } from "@store";
import NotificationMessage from "@features/pages/Dashboard/SmartBuilderSummary/Components/NotificationMessage";
import NotificationStatus from "@features/pages/Dashboard/SmartBuilderSummary/Components/NotificationStatus";
import PeopleCount from "@features/pages/Dashboard/Campaign/components/PeopleCount";
import { useNavigate } from "react-router-dom";

type CampaignCardProps = {
  campaignPages: CampaignAccount[][];
  isLoading: boolean;
  hasMore: boolean | undefined;
  loadMoreRef: (node?: Element | null) => void;
};

const CampaignCard = ({ campaignPages, isLoading, hasMore, loadMoreRef }: CampaignCardProps) => {
  const [showFeedbackModal, setShowFeedbackModal] = useState<string | null>(null);
  const [feedbackModalType, setFeedbackModalType] = useState<FeedbackType>(FeedbackType.GENERAL);
  const superAdminState = useAppSelector((state) => state.superadmin);
  const activeLeadFeedback = useAppSelector((state) => state.leadSidebar.feedback);
  const navigate = useNavigate();

  const handleShowFeedback = (leadId: string) => {
    track(LeadActionEvent.ShowFeedback, {
      leadId: leadId,
      company: superAdminState.active_company?.name,
      source: "campaign_card",
    });
    setFeedbackModalType(FeedbackType.GENERAL);
    setShowFeedbackModal(leadId);
  };

  const campaignCards = useMemo(() => {
    return campaignPages.map((campaignPage) => {
      return campaignPage.reduce((cardPage, campaign) => {
        const campaignCard: CampaignAccount = {
          id: campaign.campaign?.id || "",
          lead_id: campaign.lead_id,
          rating: campaign.rating,
          short_code: campaign.short_code,
          intent_author: campaign.intent_author,
          campaign_status: campaign.campaign_status,
          comments: campaign.comments,
          content: campaign.content,
          campaign: campaign.campaign,
          unlocked_by: campaign.unlocked_by,
          is_refunded: campaign.is_refunded,
          cta_overview: campaign.cta_overview,
          enrichment_type: campaign.enrichment_type,
          status: campaign.status,
          country: campaign.country,
          tags: {
            country: campaign.country,
            size: campaign.tags?.size ?? null,
            funding: campaign.tags?.funding ?? null,
            industry: campaign.tags?.industry ?? null,
            designation: campaign.tags?.designation ?? null,
            community_type: campaign.tags?.community_type ?? null,
          },
          created_at: campaign.created_at,
          updated_at: campaign.updated_at,
          cta_unlock_status: campaign.cta_unlock_status,
          cta_request_status: campaign.cta_request_status,
          cta_enrich_status: campaign.cta_enrich_status,
        };
        return [...cardPage, campaignCard];
      }, [] as any[]);
    });
  }, [campaignPages]);

  if (isLoading && campaignCards.length === 0) {
    return (
      <div className={Styles.campaignsContainer}>
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className={Styles.campaignCard}>
            <div className={Styles.campaignCardBanner}>
              <div className={Styles.campaignCardBannerSkeleton}></div>
            </div>
            <div className={Styles.campaignCardContent}>
              <div className={Styles.campaignCardHeaderSkeleton}></div>
              <div className={Styles.campaignCardAttributesSkeleton}></div>
              <div className={Styles.campaignCardMessageSkeleton}></div>
              <div className={Styles.campaignCardEngagementSkeleton}></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (campaignCards.length === 0 || (campaignCards.at(0)?.length === 0 && !hasMore)) {
    return (
      <div className={Styles.campaignCardsContainer}>
        <div className={Styles.campaignCardsEmpty}>
          <span className={Styles.campaignCardsEmptyText}>No campaigns found</span>
        </div>
      </div>
    );
  }

  const getPeopleAdded = (campaignCard: CampaignAccount) => {
    const ctaOverview = Object.values(campaignCard.cta_overview);
    return ctaOverview.reduce((acc, ctaOverview) => {
      return acc + ctaOverview.linkedins + ctaOverview.twitters;
    }, 0) > 3
      ? 3
      : ctaOverview.reduce((acc, ctaOverview) => {
          return acc + ctaOverview.linkedins + ctaOverview.twitters;
        }, 0);
  };

  return (
    <div className={Styles.campaignCardsContainer}>
      {(() => {
        const allCampaignCards = campaignCards.flat();

        const leftColumnCards = allCampaignCards.filter((_, index) => index % 2 === 0);
        const rightColumnCards = allCampaignCards.filter((_, index) => index % 2 === 1);

        const renderCard = (campaignCard: CampaignAccount, index: number, isLastCard: boolean) => (
          <div key={`${campaignCard.lead_id}-${index}`} ref={isLastCard ? loadMoreRef : undefined}>
            <div className={Styles.campaignCard}>
              <div className={Styles.campaignCardBanner}>
                <img src={StarIcon} alt="star" />
                <span className={Styles.campaignCardBannerText}>{campaignCard.campaign?.name}</span>
              </div>

              <div className={Styles.campaignCardContent}>
                <div className={Styles.campaignCardHeader}>
                  <CardProfile
                    name={campaignCard.intent_author?.name || "Unknown"}
                    companyName={campaignCard.intent_author?.name || "Unknown"}
                    time={new Date(campaignCard.created_at)}
                    isCampaign={true}
                  />
                  <div className={Styles.campaignCardActions} onClick={() => handleShowFeedback(campaignCard.lead_id)}>
                    <Tooltip
                      content={<span className={Styles.campaignCardActionsTooltipItemText}>Give Feedback</span>}
                      placement="top"
                    >
                      <img className={Styles.campaignCardActionsIcon} src={FeedBackIcon} alt="feedback" />
                    </Tooltip>
                  </div>
                </div>

                {campaignCard.tags && (
                  <div className={Styles.campaignCardAttributes}>
                    {campaignCard.tags?.country && <LeadTag type="location" content={campaignCard.tags?.country} />}
                    {campaignCard.tags?.size && <LeadTag type="employeeCount" content={campaignCard.tags?.size} />}
                    {campaignCard.tags?.funding && <LeadTag type="fundingRound" content={campaignCard.tags?.funding} />}
                  </div>
                )}

                <IntentSummary message={campaignCard.content?.message || ""} rating={campaignCard.rating} />

                <div className={Styles.campaignCardEngagement}>
                  <div className={Styles.campaignCardPeopleAdded}>
                    <PeopleCount count={getPeopleAdded(campaignCard)} />
                    <span className={Styles.campaignCardPeopleText}>{getPeopleAdded(campaignCard)} People added</span>
                  </div>

                  <div className={Styles.campaignCardSocialContainer}>
                    <NotificationStatus type={campaignCard.campaign_status || ""} />

                    <div className={Styles.campaignCardSocial}>
                      <ContactCounts
                        count={Object.values(campaignCard.cta_overview).reduce((acc, ctaOverview) => {
                          return acc + ctaOverview.linkedins;
                        }, 0)}
                        type="linkedins"
                      />
                      <ContactCounts
                        count={Object.values(campaignCard.cta_overview).reduce((acc, ctaOverview) => {
                          return acc + ctaOverview.twitters;
                        }, 0)}
                        type="twitters"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <NotificationMessage
                type={campaignCard.campaign_status || ""}
                onClick={() => {
                  navigate(`/dashboard/crm/campaign/${campaignCard.id}`);
                }}
              />
            </div>
            {showFeedbackModal === campaignCard.lead_id && (
              <FeedbackModal
                onClose={() => setShowFeedbackModal(null)}
                type={feedbackModalType}
                companyId={superAdminState.active_company?.id}
                leadId={campaignCard.lead_id}
                feedback={activeLeadFeedback}
              />
            )}
          </div>
        );

        return (
          <div className={Styles.campaignCardsList}>
            <div className={Styles.campaignCardsLeftColumn}>
              {leftColumnCards.map((campaignCard: CampaignAccount, index) =>
                renderCard(
                  campaignCard,
                  index * 2,
                  index === leftColumnCards.length - 1 && rightColumnCards.length === 0
                )
              )}
            </div>
            <div className={Styles.campaignCardsRightColumn}>
              {rightColumnCards.map((campaignCard, index) =>
                renderCard(campaignCard, index * 2 + 1, index === rightColumnCards.length - 1)
              )}
            </div>
          </div>
        );
      })()}

      {hasMore && (
        <div className={Styles.campaignCardsLoading}>
          <Lottie style={{ height: "50px", width: "100%" }} animationData={MoreLeadLoadingAnimation} />
        </div>
      )}
    </div>
  );
};

export default CampaignCard;
