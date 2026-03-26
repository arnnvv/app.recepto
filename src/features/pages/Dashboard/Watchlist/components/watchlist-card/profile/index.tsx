import Styles from "./index.module.scss";
import { InteractionType } from "@utils/constants/enums";
import LikeIcon from "@app/assets/icons/watchlist/interaction/like.svg";
import CommentIcon from "@app/assets/icons/watchlist/interaction/comment.svg";
import PostIcon from "@app/assets/icons/watchlist/interaction/post.svg";
import RepostIcon from "@app/assets/icons/watchlist/interaction/repost.svg";
import LeadTag from "@components/LeadTag";
import Avatar from "@app/components/Avatar";
type WatchlistProfileProps = {
  name: string;
  designation: string;
  companyName: string;
  profilePicture: string;
  interactionType: InteractionType;
  postAuthor: string;
  createdAt: string;
};
const WatchlistProfile = (props: WatchlistProfileProps) => {
  const { name, designation, profilePicture, interactionType, companyName, postAuthor, createdAt } = props;

  const getInteractionStyles = (type: InteractionType) => {
    switch (type) {
      case InteractionType.Like:
        return Styles.Like;
      case InteractionType.Comment:
        return Styles.Comment;
      case InteractionType.Post:
        return Styles.Post;
      case InteractionType.Repost:
        return Styles.Repost;
      default:
        return Styles.Like;
    }
  };
  const getInteractionIcon = (type: InteractionType) => {
    switch (type) {
      case InteractionType.Like:
        return LikeIcon;
      case InteractionType.Comment:
        return CommentIcon;
      case InteractionType.Post:
        return PostIcon;
      case InteractionType.Repost:
        return RepostIcon;
      default:
        return LikeIcon;
    }
  };
  return (
    <div className={`${Styles.watchlistProfile}`}>
      <div className={`${Styles.watchlistProfileImageContainer}`}>
        <div className={`${Styles.ProfileImage}`}>
          <Avatar src={profilePicture} name={name} size="md" />
        </div>
        {interactionType && (
          <div className={`${Styles.Interaction} ${getInteractionStyles(interactionType)}`}>
            <img src={getInteractionIcon(interactionType)} alt="interaction" />
          </div>
        )}
      </div>
      <div className={`${Styles.watchlistProfileDetailsContainer}`}>
        <div className={`${Styles.watchlistProfileDetails}`}>
          <h1 className={`${Styles.ProfileName}`}>
            {name}{" "}
            {interactionType === InteractionType.Post
              ? "posted something relevant"
              : postAuthor && `${interactionType} on a post by ${postAuthor}`}
          </h1>
          <p className={`${Styles.ProfileDesignation}`}>
            {designation} {companyName && `at ${companyName}`}
          </p>
        </div>
        <LeadTag type="time" content={new Date(createdAt)} />
      </div>
    </div>
  );
};

export default WatchlistProfile;
