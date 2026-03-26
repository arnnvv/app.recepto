import { Check, X, Edit2, type LucideIcon } from "lucide-react";
import { formatRelativeDate, getLatestPlayUpdateTimestamp, handleLeadTime } from "@utils/date";
import PlayImage from "@assets/icons/play-library/play-image.webp";
import Styles from "./index.module.scss";

export type PlayHeaderCardMetadata = {
  updated_at?: string;
  updated_by_users?: Array<{ user_id: string; name: string; updated_at?: string }>;
};

export type PlayHeaderCardProps = {
  playPhotoUrl: string;
  effectiveTitle: string;
  description?: string;
  colorScheme: { primary: string; background: string };
  IconComponent: LucideIcon;
  metadata?: PlayHeaderCardMetadata | null;
  mode: "edit" | "create";
  isEditingTitle: boolean;
  editedTitle: string;
  isSavingTitle: boolean;
  onEditTitle: () => void;
  onSaveTitle: () => void;
  onCancelEditTitle: () => void;
  onTitleChange: (value: string) => void;
};

const PlayHeaderCard: React.FC<PlayHeaderCardProps> = ({
  playPhotoUrl,
  effectiveTitle,
  description,
  colorScheme,
  IconComponent,
  metadata,
  mode,
  isEditingTitle,
  editedTitle,
  isSavingTitle,
  onEditTitle,
  onSaveTitle,
  onCancelEditTitle,
  onTitleChange,
}) => {
  const latestUpdateAt = getLatestPlayUpdateTimestamp(metadata ?? undefined);
  const hasMetadata = (metadata?.updated_by_users && metadata.updated_by_users.length > 0) || Boolean(latestUpdateAt);

  const metadataTitle =
    metadata?.updated_by_users && metadata.updated_by_users.length > 0
      ? metadata.updated_by_users
          .map((u) => {
            const userUpdatedAt = u.updated_at ?? latestUpdateAt;
            const relativeTime = userUpdatedAt ? formatRelativeDate(handleLeadTime(userUpdatedAt)) : "";
            return `${u.name} – ${relativeTime}`;
          })
          .join("\n")
      : latestUpdateAt
        ? `Updated ${formatRelativeDate(handleLeadTime(latestUpdateAt))}`
        : "";

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    (e.target as HTMLImageElement).src = PlayImage;
  };

  return (
    <div className={Styles.playHeaderCard}>
      <div className={Styles.playHeaderCardMedia}>
        <div className={Styles.playHeaderCardImageFrame}>
          <img
            className={Styles.playHeaderCardImage}
            src={playPhotoUrl}
            alt={effectiveTitle}
            onError={handleImageError}
          />
          <div className={Styles.playHeaderCardImageOverlay} />
        </div>
        <div className={Styles.playHeaderCardIconBadge} style={{ backgroundColor: colorScheme.primary }}>
          <IconComponent className={Styles.playHeaderCardIcon} strokeWidth={2.5} />
        </div>
      </div>

      <div className={Styles.playHeaderCardContent}>
        <div className={Styles.playHeaderCardTitleDescriptionBlock}>
          <div className={Styles.playHeaderCardTitleContainer}>
            {isEditingTitle ? (
              <div className={Styles.playHeaderCardTitleEdit}>
                <input
                  type="text"
                  className={Styles.playHeaderCardTitleInput}
                  value={editedTitle}
                  onChange={(e) => onTitleChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      onSaveTitle();
                    } else if (e.key === "Escape") {
                      onCancelEditTitle();
                    }
                  }}
                  autoFocus
                  disabled={isSavingTitle}
                />
                <div className={Styles.playHeaderCardTitleActions}>
                  <button
                    type="button"
                    className={Styles.playHeaderCardTitleActionButton}
                    onClick={onSaveTitle}
                    disabled={isSavingTitle}
                    title="Save"
                  >
                    <Check size={18} />
                  </button>
                  <button
                    type="button"
                    className={Styles.playHeaderCardTitleActionButton}
                    onClick={onCancelEditTitle}
                    disabled={isSavingTitle}
                    title="Cancel"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            ) : (
              <div className={Styles.playHeaderCardTitleWrapper}>
                <h3
                  className={`${Styles.playHeaderCardTitle} ${mode === "edit" ? Styles.playHeaderCardTitleClickable : ""}`}
                  onClick={mode === "edit" ? onEditTitle : undefined}
                >
                  {effectiveTitle}
                </h3>
                {mode === "edit" && (
                  <button
                    type="button"
                    className={Styles.playHeaderCardTitleEditButton}
                    onClick={onEditTitle}
                    title="Edit title"
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
          {description && <p className={Styles.playHeaderCardDescription}>{description}</p>}
        </div>

        {hasMetadata && (
          <div className={Styles.playHeaderCardFooter}>
            <div className={Styles.playHeaderCardMetadata} title={metadataTitle}>
              {metadata?.updated_by_users && metadata.updated_by_users.length > 0 && (
                <span className={Styles.playHeaderCardMetadataText}>
                  {metadata.updated_by_users[0]?.name}
                  {metadata.updated_by_users.length > 1 && (
                    <span className={Styles.playHeaderCardMetadataBadge}>+{metadata.updated_by_users.length - 1}</span>
                  )}
                </span>
              )}
              {latestUpdateAt && (
                <span className={Styles.playHeaderCardMetadataDate}>
                  {formatRelativeDate(handleLeadTime(latestUpdateAt))}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayHeaderCard;
