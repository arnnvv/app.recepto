import Styles from "./index.module.scss";

const UniboxTableShimmer = ({ rows = 10 }: { rows?: number }) => {
  const skeletonRows = Array.from({ length: rows }, (_, index) => index);

  return (
    <div className={Styles.uniboxTableShimmer}>
      <div className={Styles.tableWrapper}>
        <div className={Styles.table}>
          <div className={Styles.headerRow}>
            <div className={Styles.cellRecipient}>
              <div className={Styles.headerTextShimmer} />
            </div>
            <div className={Styles.cellCompany}>
              <div className={Styles.headerTextShimmer} />
            </div>
            <div className={Styles.cellChannel}></div>
            <div className={Styles.cellContent}>
              <div className={Styles.headerTextShimmer} />
            </div>
            <div className={Styles.cellLabel}>
              <div className={Styles.headerTextShimmer} />
            </div>
            <div className={Styles.cellSource}>
              <div className={Styles.headerTextShimmer} />
            </div>
          </div>

          <div className={Styles.tableBody}>
            {skeletonRows.map((index) => (
              <div key={index} className={Styles.bodyRow}>
                <div className={Styles.cellRecipient}>
                  <div className={Styles.profileInfoContainer}>
                    <div className={Styles.avatarShimmer} />
                    <div className={Styles.textContainer}>
                      <div className={Styles.nameShimmer} />
                      <div className={Styles.timeShimmer} />
                    </div>
                  </div>
                </div>
                <div className={Styles.cellCompany}>
                  <div className={Styles.companyInfoContainer}>
                    <div className={Styles.countryFlagShimmer} />
                    <div className={Styles.companyTextContainer}>
                      <div className={Styles.companyNameShimmer} />
                      <div className={Styles.designationShimmer} />
                    </div>
                  </div>
                </div>
                <div className={Styles.cellChannel}>
                  <div className={Styles.channelIconShimmer} />
                </div>
                <div className={Styles.cellContent}>
                  <div className={Styles.snippetShimmer} />
                </div>
                <div className={Styles.cellLabel}>
                  <div className={Styles.stepsStatusContainer}>
                    <div className={Styles.stepsShimmer} />
                    <div className={Styles.statusShimmer} />
                  </div>
                </div>
                <div className={Styles.cellSource}>
                  <div className={Styles.playTagContainer}>
                    <div className={Styles.playTagIconShimmer} />
                    <div className={Styles.playTagTextShimmer} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UniboxTableShimmer;
