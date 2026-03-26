import Styles from "./index.module.scss";

export type ContentShimmerVariant = "profile" | "list" | "filter" | "options" | "generic" | "account-cards";

type ContentShimmerProps = {
  variant?: ContentShimmerVariant;
  rows?: number;
  /** Accessible label for screen readers */
  ariaLabel?: string;
};

const ContentShimmer = ({ variant = "generic", rows = 3, ariaLabel = "Loading content" }: ContentShimmerProps) => {
  const rootClassName = Styles.contentShimmer;
  const containerClassName = Styles.contentShimmerContainer;

  if (variant === "profile") {
    return (
      <div className={rootClassName} role="status" aria-busy aria-label={ariaLabel}>
        <div className={containerClassName}>
          <div className={Styles.contentShimmerProfile}>
            <div className={Styles.contentShimmerAvatar} />
            <div className={Styles.contentShimmerProfileInfo}>
              <div className={Styles.contentShimmerTitle} />
              <div className={Styles.contentShimmerStats}>
                <div className={Styles.contentShimmerStat} />
                <div className={Styles.contentShimmerStat} />
              </div>
            </div>
          </div>
          <div className={Styles.contentShimmerSection}>
            <div className={Styles.contentShimmerSectionHeader} />
            <div className={Styles.contentShimmerCard} />
            <div className={Styles.contentShimmerCard} />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div className={rootClassName} role="status" aria-busy aria-label={ariaLabel}>
        <div className={containerClassName}>
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className={Styles.contentShimmerListItem}>
              <div className={Styles.contentShimmerListAvatar} />
              <div className={Styles.contentShimmerListContent}>
                <div className={Styles.contentShimmerListTitle} />
                <div className={Styles.contentShimmerListMeta} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "filter") {
    return (
      <div className={rootClassName} role="status" aria-busy aria-label={ariaLabel}>
        <div className={containerClassName}>
          <div className={Styles.contentShimmerFilter}>
            <div className={Styles.contentShimmerFilterBar} />
            <div className={Styles.contentShimmerFilterOptions} />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "options") {
    return (
      <div className={rootClassName} role="status" aria-busy aria-label={ariaLabel}>
        <div className={containerClassName}>
          {Array.from({ length: Math.min(rows, 6) }, (_, i) => (
            <div key={i} className={Styles.contentShimmerOptionRow}>
              <div className={Styles.contentShimmerOptionAvatar} />
              <div className={Styles.contentShimmerOptionText} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === "account-cards") {
    return (
      <div className={rootClassName} role="status" aria-busy aria-label={ariaLabel}>
        <div className={containerClassName}>
          <div className={Styles.contentShimmerProfile}>
            <div className={Styles.contentShimmerAvatar} />
            <div className={Styles.contentShimmerProfileInfo}>
              <div className={Styles.contentShimmerTitle} />
              <div className={Styles.contentShimmerSubtitle} />
            </div>
          </div>
          <div className={Styles.contentShimmerSection}>
            <div className={Styles.contentShimmerSectionHeader} />
            <div className={Styles.contentShimmerAccountCard} />
            <div className={Styles.contentShimmerAccountCard} />
          </div>
        </div>
      </div>
    );
  }

  // generic
  return (
    <div className={rootClassName} role="status" aria-busy aria-label={ariaLabel}>
      <div className={containerClassName}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className={Styles.contentShimmerBlock} style={{ width: `${80 - i * 10}%` }} />
        ))}
      </div>
    </div>
  );
};

export default ContentShimmer;
