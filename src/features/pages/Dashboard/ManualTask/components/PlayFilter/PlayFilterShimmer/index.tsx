import Styles from "./index.module.scss";

const PlayFilterShimmer = ({ items = 5 }: { items?: number }) => {
  const skeletonItems = Array.from({ length: items }, (_, index) => index);

  return (
    <div className={Styles.manualPlaysWrapper}>
      <div className={Styles.manualPlays}>
        {/* Header Shimmer */}
        <div className={Styles.manualPlaysHeader}>
          <div className={Styles.manualPlaysHeaderLeft}>
            <div className={Styles.manualPlaysHeaderTitleShimmer} />
            <div className={Styles.manualPlaysHeaderCountShimmer} />
          </div>
          <div className={Styles.manualPlaysHeaderSearchShimmer} />
        </div>

        {/* List Shimmer */}
        <div className={Styles.manualPlaysList}>
          {skeletonItems.map((index) => (
            <div key={index} className={Styles.manualPlaysListItemShimmer}>
              <div className={Styles.manualPlaysListItemDotShimmer} />
              <div className={Styles.manualPlaysListItemTextShimmer} />
              <div className={Styles.manualPlaysListItemTagShimmer} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PlayFilterShimmer;
