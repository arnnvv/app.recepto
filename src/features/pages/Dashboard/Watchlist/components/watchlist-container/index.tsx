import usePaginatedIcp from "@hooks/use-paginated-icp";
import WatchlistCardShimmer from "../watchlist-card-shimmer";
import Styles from "./index.module.scss";
import StartArrow from "@assets/icons/start-arrow.svg";
import EmptyImage from "@assets/images/Empty-file.svg";
import WatchlistCard from "../watchlist-card";
import MoreIcpLoadingAnimation from "@assets/animations/more-lead-loading.json";
import Lottie from "lottie-react";
import { ICP } from "@app/types";

const WatchlistContainer = ({ isSaved }: { isSaved: boolean }) => {
  const {
    data: icpPages,
    isLoading: isLoadingIcp,
    hasMore: hasMoreIcp,
    ref: loadMoreIcpRef,
  } = usePaginatedIcp({ isSaved });

  const isEmpty = icpPages && icpPages.length > 0 && icpPages[0].length === 0;

  // Flatten all ICP cards from all pages into a single array
  const allIcpCards = icpPages?.flat() || [];

  // Split cards into odd and even indexes
  const leftColumnCards = allIcpCards.filter((_, index) => index % 2 === 0);
  const rightColumnCards = allIcpCards.filter((_, index) => index % 2 === 1);

  // Helper function to render a single card
  const renderCard = (icp: ICP, index: number, isLastCard: boolean) => (
    <div key={`${icp.id}-${index}`} ref={isLastCard ? loadMoreIcpRef : undefined} className={`${Styles.watchlistCard}`}>
      <WatchlistCard
        icpId={icp.id}
        name={icp.user.name || ""}
        designation={icp.user.title || ""}
        profilePicture={icp.user.photo_url || ""}
        companyName={icp.user.company || ""}
        interactionType={icp.action_type}
        userLinkedin={icp.user.linkedin_url || ""}
        sourceLink={icp.post.post_url || ""}
        isSaved={icp.is_saved}
        createdAt={icp.created_at || ""}
        intentTag={icp.reason || ""}
        postSummary={icp.post.content || ""}
        score={icp.score}
        postAuthor={icp.post.author || ""}
      />
    </div>
  );

  if (isEmpty) {
    return (
      <div className={`${Styles.watchlistEmptyContainer}`}>
        <img className={`${Styles.watchlistEmptyArrow}`} src={StartArrow} alt="start-arrow" />
        <span className={`${Styles.watchlistEmptyContainerEmptyText}`}>Start Here</span>

        <div className={`${Styles.watchlistEmptyContainerDescription}`}>
          <span className={`${Styles.watchlistEmptyContainerDescriptionText}`}>
            Add people to your networks to start "Tracking" them
          </span>
          <img src={EmptyImage} alt="empty-image" />
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.watchlistContainerWrapper}>
      <div className={Styles.watchlistContainer}>
        {isLoadingIcp ? (
          <div className={Styles.shimmerContainer}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <WatchlistCardShimmer key={idx} />
            ))}
          </div>
        ) : (
          <>
            <div className={Styles.leftColumn}>
              {leftColumnCards.map((icp, index) =>
                renderCard(icp, index * 2, index === leftColumnCards.length - 1 && rightColumnCards.length === 0)
              )}
            </div>
            <div className={Styles.rightColumn}>
              {rightColumnCards.map((icp, index) =>
                renderCard(icp, index * 2 + 1, index === rightColumnCards.length - 1)
              )}
            </div>
          </>
        )}
      </div>
      {hasMoreIcp && (
        <div className={Styles.loadingContainer}>
          <Lottie style={{ height: "50px", width: "100%" }} animationData={MoreIcpLoadingAnimation} />
        </div>
      )}
    </div>
  );
};

export default WatchlistContainer;
