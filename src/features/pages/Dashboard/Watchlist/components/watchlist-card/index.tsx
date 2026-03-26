import { InteractionType } from "@utils/constants/enums";
import Styles from "./index.module.scss";
import WatchlistProfile from "./profile";
import Button from "@components/Button";
import SaveIcon from "@app/assets/icons/watchlist/card/save.svg";
import SavedIcon from "@app/assets/icons/watchlist/card/saved.svg";
import { ExternalLink } from "lucide-react";
import ScoreBar from "@components/ScoreBar";
import IntentTag from "./intent-tag";
import { useUpdateIcpSavedMutation } from "@services/api/backend/icp";
import { useCompanyId } from "@hooks/use-company-id";
import { useState } from "react";
import { track } from "@services/analytics/mixpanel";
import { WatchlistEvent } from "@utils/constants/mixpanel-events";

type WatchlistCardProps = {
  icpId: string;
  name?: string;
  designation?: string;
  companyName?: string;
  profilePicture?: string;
  interactionType: InteractionType;
  userLinkedin?: string;
  sourceLink?: string;
  isSaved?: boolean;
  createdAt: string;
  intentTag?: string;
  score?: number;
  postSummary?: string;
  postAuthor?: string;
};

const WatchlistCard = ({
  icpId,
  name,
  designation,
  companyName,
  profilePicture,
  interactionType,
  userLinkedin,
  sourceLink,
  isSaved,
  createdAt,
  intentTag,
  score,
  postSummary,
  postAuthor,
}: WatchlistCardProps) => {
  const [isWatchlistSaved, setIsWatchlistSaved] = useState(isSaved);
  const [isExpanded, setIsExpanded] = useState(false);
  const [updateIcpSaved] = useUpdateIcpSavedMutation();
  const companyId = useCompanyId();
  const handleViewProfile = () => {
    track(WatchlistEvent.ViewProfileClicked, {
      icpId: icpId,
      name: name,
      companyName: companyName,
      userLinkedin: userLinkedin,
      source: "watchlist_card",
    });

    if (userLinkedin) {
      window.open(userLinkedin, "_blank", "noopener,noreferrer");
    }
  };

  const handleViewPost = () => {
    track(WatchlistEvent.ViewPostClicked, {
      icpId: icpId,
      name: name,
      sourceLink: sourceLink,
      interactionType: interactionType,
      source: "watchlist_card",
    });

    if (sourceLink) {
      window.open(sourceLink, "_blank", "noopener,noreferrer");
    }
  };

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering handleViewPost
    setIsExpanded(!isExpanded);
  };

  const shouldShowReadMore = postSummary && postSummary.length > 120;

  const handleSave = async () => {
    track(WatchlistEvent.SaveProfileClicked, {
      icpId: icpId,
      name: name,
      action: isWatchlistSaved ? "unsave" : "save",
      source: "watchlist_card",
    });

    setIsWatchlistSaved(!isWatchlistSaved);
    if (icpId && companyId) {
      await updateIcpSaved({
        icpId,
        isSaved: !isSaved,
        companyId,
      });
    }
  };

  return (
    <div className={`${Styles.watchlistCard}`}>
      <div className={`${Styles.watchlistCardHeader}`}>
        <div className={`${Styles.watchlistCardHeaderContainer}`}>
          <WatchlistProfile
            name={name || ""}
            designation={designation || ""}
            companyName={companyName || ""}
            profilePicture={profilePicture || ""}
            interactionType={interactionType}
            postAuthor={postAuthor || ""}
            createdAt={createdAt}
          />
        </div>
        <div className={`${Styles.watchlistCardHeaderActions}`}>
          <Button
            className={Styles.viewProfileButton}
            variant="whiteOutline"
            onClick={handleViewProfile}
            disabled={!userLinkedin}
          >
            Prospect
            <ExternalLink className={Styles.viewProfileButtonIcon} size={16} strokeWidth={2} />
          </Button>

          <Button className={Styles.saveIcon} variant="whiteOutline" onClick={handleSave}>
            <img src={isSaved ? SavedIcon : SaveIcon} alt="saveIcon" />
          </Button>
        </div>
      </div>
      <div className={`${Styles.watchlistCardBody}`}>
        <div className={`${Styles.watchlistCardBodyContainer}`}>
          <div className={`${Styles.watchlistCardBodyContainerHeader}`}>
            {intentTag && <IntentTag intent={intentTag} />}
          </div>
          <div
            className={`${Styles.watchlistCardBodyContainerContent}`}
            onClick={handleViewPost}
            style={{ cursor: sourceLink ? "pointer" : "default" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className={`${Styles.ContentTitle}`}>Post Summary</span>
              <div className={Styles.PostLink}>
                <ExternalLink className={Styles.viewProfileButtonIcon} size={16} strokeWidth={2} />
              </div>
            </div>
            <div className={Styles.ContentWrapper}>
              <p className={`${Styles.ContentBody} ${!isExpanded ? Styles.ContentBodyTruncated : ""}`}>
                {postSummary || ""}
              </p>
              {shouldShowReadMore && (
                <button className={Styles.ReadMoreButton} onClick={handleToggleExpand}>
                  {isExpanded ? "Show less" : "Read more"}
                </button>
              )}
            </div>
          </div>
        </div>
        <ScoreBar rating={score || 0} variant="gradient" />
      </div>
    </div>
  );
};

export default WatchlistCard;
