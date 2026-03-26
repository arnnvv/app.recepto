import Styles from "./index.module.scss";

const ProspectsDetailsShimmer = () => {
  return (
    <div className={Styles.prospectsDetailsShimmerWrapper}>
      <div className={Styles.prospectsDetailsShimmer}>
        {/* Header Shimmer */}
        <div className={Styles.prospectsDetailsShimmerHeader}>
          <div className={Styles.prospectsDetailsShimmerHeaderProfile}>
            <div className={Styles.prospectsDetailsShimmerHeaderProfileAvatar}>
              <div className={Styles.prospectsDetailsShimmerHeaderProfileAvatarCircle} />
              <div className={Styles.prospectsDetailsShimmerHeaderProfileAvatarBadge} />
            </div>
            <div className={Styles.prospectsDetailsShimmerHeaderProfileInfo}>
              <div className={Styles.prospectsDetailsShimmerHeaderProfileInfoName} />
              <div className={Styles.prospectsDetailsShimmerHeaderProfileInfoCompany} />
            </div>
          </div>
          <div className={Styles.prospectsDetailsShimmerHeaderButton} />
        </div>

        {/* Contact Info Shimmer */}
        <div className={Styles.prospectsDetailsShimmerSection}>
          <div className={Styles.prospectsDetailsShimmerSectionTitle} />
          <div className={Styles.prospectsDetailsShimmerSectionList}>
            {[1, 2].map((index) => (
              <div key={index} className={Styles.prospectsDetailsShimmerSectionListItem}>
                <div className={Styles.prospectsDetailsShimmerSectionListItemIcon} />
                <div className={Styles.prospectsDetailsShimmerSectionListItemLabel} />
                <div className={Styles.prospectsDetailsShimmerSectionListItemValue} />
                <div className={Styles.prospectsDetailsShimmerSectionListItemCopy} />
              </div>
            ))}
          </div>
        </div>

        {/* Notes Shimmer */}
        <div className={Styles.prospectsDetailsShimmerSection}>
          <div className={Styles.prospectsDetailsShimmerSectionTitle} />
          <div className={Styles.prospectsDetailsShimmerNotes}>
            <div className={Styles.prospectsDetailsShimmerNotesInput} />
          </div>
        </div>
      </div>

      {/* Footer Shimmer */}
      <div className={Styles.prospectsDetailsShimmerFooter}>
        <div className={Styles.prospectsDetailsShimmerFooterActions}>
          <div className={Styles.prospectsDetailsShimmerFooterActionsButton} />
        </div>
        <div className={Styles.prospectsDetailsShimmerFooterButton} />
      </div>
    </div>
  );
};

export default ProspectsDetailsShimmer;
