import { QualifiedLeadCard, QualifiedLeadCardProps } from "../Card";
import Styles from "./index.module.scss";
import { PlayFilter } from "@components/PlayFilter";
import PlayEmptyStateMetadata from "@components/PlayEmptyStateMetadata";
import Lottie from "lottie-react";
import MoreLeadLoadingAnimation from "@assets/animations/more-lead-loading.json";
import UniversalLoaderAnimation from "@assets/animations/universal-loader.json";
import { useMemo } from "react";
import usePaginatedLeads from "@hooks/use-paginated-leads";
import { useAppSelector } from "@store";
import { selectQualifiedLeadViewFilter } from "@store/slices/filter";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useGetCompanyPlaysQuery } from "@services/api/backend/plays";
import { handleLeadTime } from "@utils/date";
import { QualifiedLeadViewEnum } from "@utils/constants";
import { splitIntoColumns } from "@utils/data-utils/splitIntoColumn";
// import AiOrbLottie from "@app/components/AiOrbLottie";
import FeedbackNudge from "@components/FeedbackNudge";

const QueueModalContent = () => {
  const {
    data: leadsPages,
    isLoading: isLeadsLoading,
    hasMore,
    ref: leadsLoadMoreRef,
  } = usePaginatedLeads({ isArchived: false });

  const qualifiedLeadViewFilter = useAppSelector(selectQualifiedLeadViewFilter);
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: companyPlays } = useGetCompanyPlaysQuery(
    { companyId: activeCompany?.id || "", active: true },
    { skip: !activeCompany?.id }
  );

  const skeletonArray = useMemo(() => Array.from({ length: 3 }), []);

  const emptyStateMetadata = useMemo(() => {
    const plays = companyPlays?.flatMap((play) => play.instances?.filter((instance) => instance.is_active) ?? []) ?? [];
    const instance = plays
      .filter((i) => i.updated_at)
      .sort((a, b) => new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime())[0];
    return instance ? { updated_at: instance.updated_at, updated_by_users: instance.updated_by_users } : null;
  }, [companyPlays]);

  const allLeadCards: QualifiedLeadCardProps[] = useMemo(() => {
    return leadsPages.flatMap((leadsPage) =>
      leadsPage.map((lead) => ({
        companyName: lead?.company_details?.name || lead?.content?.author?.name || lead?.personas?.[0]?.name || "",
        companyDescription: lead?.company_details?.description || "",
        companyLogo:
          lead?.company_details?.images?.[0] ||
          lead?.personas?.[0]?.images?.[0] ||
          lead?.content?.author?.photo_url ||
          "",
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
  }, [leadsPages]);

  const { leftColumn, rightColumn } = splitIntoColumns(allLeadCards);

  const isEmpty = !isLeadsLoading && allLeadCards.length === 0;
  const showSkeleton = isLeadsLoading && allLeadCards.length === 0;

  return (
    <div className={Styles.queueModalWrapper}>
      <div className={Styles.queueModalBody}>
        <aside className={Styles.queueModalSidebar}>
          <PlayFilter />
        </aside>

        <div className={Styles.queueModalContent}>
          {showSkeleton && (
            <div className={Styles.queueModalGrid}>
              <div className={Styles.queueModalGridLeftColumn}>
                {skeletonArray.map((_, index) => (
                  <div key={`queue-skeleton-left-${index}`} className={Styles.queueModalCardSkeleton}>
                    <div className={Styles.queueModalCardSkeletonHeader} />
                    <div className={Styles.queueModalCardSkeletonTags} />
                    <div className={Styles.queueModalCardSkeletonMessage} />
                    <div className={Styles.queueModalCardSkeletonFooter} />
                  </div>
                ))}
              </div>
              <div className={Styles.queueModalGridRightColumn}>
                {skeletonArray.map((_, index) => (
                  <div key={`queue-skeleton-right-${index}`} className={Styles.queueModalCardSkeleton}>
                    <div className={Styles.queueModalCardSkeletonHeader} />
                    <div className={Styles.queueModalCardSkeletonTags} />
                    <div className={Styles.queueModalCardSkeletonMessage} />
                    <div className={Styles.queueModalCardSkeletonFooter} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {!showSkeleton && isEmpty && (
            <div className={Styles.queueModalEmpty}>
              <div className={Styles.queueModalEmptyLoader}>
                <Lottie animationData={UniversalLoaderAnimation} loop style={{ height: 120, width: 120 }} />
              </div>
              <h2 className={Styles.queueModalEmptyTitle}>No leads in queue</h2>
              <p className={Styles.queueModalEmptySubtitle}>
                Leads are cooking! For deeper plays, it can take a day or two to surface. Keep an eye on your plays or
                tweak filters to see new leads here.
              </p>
              <div className={Styles.queueModalEmptyTimeIndicator}>
                <span className={Styles.queueModalEmptyTimeIndicatorText}>Leads are cooking</span>
                <span className={Styles.queueModalEmptyTimeIndicatorDots}>
                  <span></span>
                  <span></span>
                  <span></span>
                </span>
              </div>
              {emptyStateMetadata && (
                <PlayEmptyStateMetadata
                  updated_at={emptyStateMetadata.updated_at}
                  updated_by_users={emptyStateMetadata.updated_by_users}
                />
              )}
            </div>
          )}

          {!showSkeleton && !isEmpty && (
            <>
              <FeedbackNudge />
              <div className={Styles.queueModalGrid}>
                <div className={Styles.queueModalGridLeftColumn}>
                  {leftColumn.map((lead, index) => {
                    return (
                      <div
                        key={`${lead.leadId}-queue-left-${index}`}
                        ref={index === leftColumn.length - 1 && rightColumn.length === 0 ? leadsLoadMoreRef : undefined}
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
                          feedbackScore={lead.feedbackScore}
                          playTitle={lead.playTitle}
                          playId={lead.playId}
                          teamMembers={lead.teamMembers}
                          outreachStatus={lead.outreachStatus}
                          isContacted={lead.isContacted}
                          leadId={lead.leadId}
                          shortCode={lead.shortCode}
                          leadParameters={lead.leadParameters}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className={Styles.queueModalGridRightColumn}>
                  {rightColumn.map((lead, index) => {
                    return (
                      <div
                        key={`${lead.leadId}-queue-right-${index}`}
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
                          feedbackScore={lead.feedbackScore}
                          isContacted={lead.isContacted}
                          leadId={lead.leadId}
                          playTitle={lead.playTitle}
                          playId={lead.playId}
                          teamMembers={lead.teamMembers}
                          outreachStatus={lead.outreachStatus}
                          shortCode={lead.shortCode}
                          leadParameters={lead.leadParameters}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {hasMore && !isEmpty && (
            <div className={Styles.queueModalLoadingMore}>
              <Lottie
                animationData={MoreLeadLoadingAnimation}
                style={{ height: "50px", width: "100%" }}
                loop
                autoplay
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

QueueModalContent.displayName = "QueueModalContent";

export default QueueModalContent;
