import React from "react";
import Styles from "./index.module.scss";

const ProfileSkeleton: React.FC = () => {
  return (
    <div className={Styles.horizontalTabsSkeleton}>
      <div className={Styles.tabsContentWrapperSkeleton}>
        <div className={Styles.tabsContentSliderSkeleton}>
          {[...Array(3)].map((_, index) => (
            <div key={index} className={Styles.tabCardSkeleton}>
              <div className={Styles.skeletonProfileHeader}>
                <div className={Styles.skeletonAvatar} />
                <div className={Styles.skeletonProfileInfo}>
                  <div className={Styles.skeletonFullName} />
                  <div className={Styles.skeletonDesignation} />
                </div>
              </div>
              <div className={Styles.skeletonContactDetails}>
                <div className={Styles.skeletonContactItem} />
                <div className={Styles.skeletonContactItem} />
                <div className={Styles.skeletonContactItem} />
              </div>
              <div className={Styles.skeletonNotes}>
                <div className={Styles.skeletonNoteLine} />
                <div className={Styles.skeletonNoteLine} />
                <div className={Styles.skeletonNoteLine} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProfileSkeleton;
