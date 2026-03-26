import Styles from "./index.module.scss";

const CampaignTableShimmer = ({ rows = 5 }: { rows?: number }) => {
  const skeletonRows = Array.from({ length: rows }, (_, index) => index);

  return (
    <div className={Styles.campaignTableShimmer}>
      <div className={Styles.tableWrapper}>
        <table className={Styles.table}>
          <thead className={Styles.tableHeader}>
            <tr className={Styles.headerRow}>
              <th className={Styles.headerCell}>
                <div className={Styles.headerTextShimmer} />
              </th>
              <th className={Styles.headerCell}>
                <div className={Styles.headerTextShimmer} />
              </th>
              <th className={Styles.headerCell}>
                <div className={Styles.headerTextShimmer} />
              </th>
              <th className={Styles.headerCell}>
                <div className={Styles.headerTextShimmer} />
              </th>
              <th className={Styles.headerCell}>
                <div className={Styles.headerTextShimmer} />
              </th>
              <th className={Styles.headerCell}>
                <div className={Styles.headerTextShimmer} />
              </th>
            </tr>
          </thead>
          <tbody className={Styles.tableBody}>
            {skeletonRows.map((index) => (
              <tr key={index} className={Styles.bodyRow}>
                <td className={Styles.bodyCell}>
                  <div className={Styles.contactListCell}>
                    <div className={Styles.avatarShimmer} />
                    <div className={Styles.contactInfo}>
                      <div className={Styles.nameShimmer} />
                      <div className={Styles.countShimmer} />
                    </div>
                  </div>
                </td>
                <td className={Styles.bodyCell}>
                  <div className={Styles.statusShimmer} />
                </td>
                <td className={Styles.bodyCell}>
                  <div className={Styles.countShimmer} />
                </td>
                <td className={Styles.bodyCell}>
                  <div className={Styles.rateShimmer} />
                </td>
                <td className={Styles.bodyCell}>
                  <div className={Styles.linkedinCell}>
                    <div className={Styles.countShimmer} />
                    <div className={Styles.newCountShimmer} />
                  </div>
                </td>
                <td className={Styles.bodyCell}>
                  <div className={Styles.actionButtonShimmer} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CampaignTableShimmer;
