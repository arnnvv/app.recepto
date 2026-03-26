import Avatar from "@components/Avatar";
import { formatRelativeDate, getLatestPlayUpdateTimestamp, handleLeadTime } from "@utils/date";
import Styles from "./index.module.scss";

export type PlayEmptyStateMetadataProps = {
  updated_at?: string;
  updated_by_users?: Array<{ user_id: string; name: string; updated_at?: string }>;
};

const PlayEmptyStateMetadata: React.FC<PlayEmptyStateMetadataProps> = ({ updated_at, updated_by_users }) => {
  const hasMetadata = Boolean(getLatestPlayUpdateTimestamp({ updated_at, updated_by_users }));

  if (!hasMetadata) {
    return null;
  }

  const lastUser = updated_by_users?.[0];
  const latestUpdatedAt = getLatestPlayUpdateTimestamp({ updated_at, updated_by_users });
  const rootClassName = Styles.playEmptyStateMetadata;
  const avatarWrapperClassName = Styles.playEmptyStateMetadataAvatar;
  const textClassName = Styles.playEmptyStateMetadataText;

  const displayText =
    lastUser && latestUpdatedAt
      ? `${lastUser.name} updated ${formatRelativeDate(handleLeadTime(latestUpdatedAt))}`
      : latestUpdatedAt
        ? `Last updated ${formatRelativeDate(handleLeadTime(latestUpdatedAt))}`
        : lastUser
          ? `By ${lastUser.name}`
          : null;

  return (
    <div className={rootClassName}>
      {lastUser && (
        <div className={avatarWrapperClassName}>
          <Avatar name={lastUser.name} size="sm" />
        </div>
      )}
      <span className={textClassName}>{displayText}</span>
    </div>
  );
};

export default PlayEmptyStateMetadata;
