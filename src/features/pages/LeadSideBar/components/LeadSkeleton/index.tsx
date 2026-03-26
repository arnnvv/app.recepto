import React from "react";
import Styles from "./index.module.scss";

const LeadSkeleton: React.FC = () => {
  return (
    <div className={Styles.leadSkeleton}>
      {/* Company Header Section */}
      <div className={Styles.leadSkeletonCompany}>
        <div className={Styles.leadSkeletonCompanyInfo}>
          <div className={Styles.leadSkeletonCompanyAvatar} />
          <div className={Styles.leadSkeletonCompanyDetails}>
            <div className={Styles.skeletonTitle} />
            <div className={Styles.skeletonSubtitle} />
          </div>
        </div>
        <div className={Styles.leadSkeletonCompanyContacts}>
          <div className={Styles.skeletonContactIcon} />
          <div className={Styles.skeletonContactIcon} />
        </div>
      </div>

      {/* Company Description */}
      <div className={Styles.leadSkeletonDescription}>
        <div className={Styles.skeletonLine} />
        <div className={Styles.skeletonLine} />
        <div className={Styles.skeletonLineShort} />
      </div>

      {/* Tags Section */}
      <div className={Styles.leadSkeletonTags}>
        <div className={Styles.skeletonTag} />
        <div className={Styles.skeletonTag} />
        <div className={Styles.skeletonTag} />
      </div>

      {/* Summary Section with Tabs */}
      <div className={Styles.leadSkeletonSummary}>
        <div className={Styles.leadSkeletonSummaryTabs}>
          <div className={Styles.skeletonTab} />
          <div className={Styles.skeletonTab} />
          <div className={Styles.skeletonTab} />
        </div>
        <div className={Styles.leadSkeletonSummaryContent}>
          <div className={Styles.skeletonLine} />
          <div className={Styles.skeletonLine} />
          <div className={Styles.skeletonLineShort} />
        </div>
      </div>
    </div>
  );
};

export default LeadSkeleton;
