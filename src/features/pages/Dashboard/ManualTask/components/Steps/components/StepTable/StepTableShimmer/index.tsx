import Styles from "./index.module.scss";

const StepTableShimmer = ({ rows = 5 }: { rows?: number }) => {
  const skeletonRows = Array.from({ length: rows }, (_, index) => index);

  return (
    <div className={Styles.stepTableShimmer}>
      {/* Header Shimmer */}
      <div className={Styles.stepTableShimmerHeader}>
        <div className={Styles.stepTableShimmerHeaderLeft}>
          <div className={Styles.stepTableShimmerHeaderTitleShimmer} />
          <div className={Styles.stepTableShimmerHeaderStats}>
            <div className={Styles.stepTableShimmerHeaderStatsBadgeShimmer} />
            <div className={Styles.stepTableShimmerHeaderStatsBadgeShimmer} />
            <div className={Styles.stepTableShimmerHeaderStatsBadgeShimmer} />
          </div>
        </div>
      </div>

      {/* Table Shimmer */}
      <div className={Styles.stepTableShimmerTable}>
        <div className={Styles.stepTableShimmerTableHeader}>
          <div className={Styles.stepTableShimmerTableHeaderCell}>
            <div className={Styles.stepTableShimmerTableHeaderTextShimmer} />
          </div>
          <div className={Styles.stepTableShimmerTableHeaderCell}>
            <div className={Styles.stepTableShimmerTableHeaderTextShimmer} />
          </div>
          <div className={Styles.stepTableShimmerTableHeaderCell}>
            <div className={Styles.stepTableShimmerTableHeaderTextShimmer} />
          </div>
          <div className={Styles.stepTableShimmerTableHeaderCell}>
            <div className={Styles.stepTableShimmerTableHeaderTextShimmer} />
          </div>
        </div>
        <div className={Styles.stepTableShimmerTableBody}>
          {skeletonRows.map((index) => (
            <div key={index} className={Styles.stepTableShimmerTableBodyRow}>
              <div className={Styles.stepTableShimmerTableBodyCell}>
                <div className={Styles.stepTableShimmerTableBodyCellProspect}>
                  <div className={Styles.stepTableShimmerTableBodyCellProspectAvatar} />
                  <div className={Styles.stepTableShimmerTableBodyCellProspectInfo}>
                    <div className={Styles.stepTableShimmerTableBodyCellProspectInfoName} />
                    <div className={Styles.stepTableShimmerTableBodyCellProspectInfoCompany} />
                  </div>
                </div>
              </div>
              <div className={Styles.stepTableShimmerTableBodyCell}>
                <div className={Styles.stepTableShimmerTableBodyCellTask} />
              </div>
              <div className={Styles.stepTableShimmerTableBodyCell}>
                <div className={Styles.stepTableShimmerTableBodyCellDue} />
              </div>
              <div className={Styles.stepTableShimmerTableBodyCell}>
                <div className={Styles.stepTableShimmerTableBodyCellAction} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StepTableShimmer;
