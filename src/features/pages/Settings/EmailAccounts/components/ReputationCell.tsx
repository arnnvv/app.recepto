import React from "react";
import Styles from "./ReputationCell.module.scss";

interface ReputationCellProps {
  reputation: number | null;
  warmupEnabled: boolean;
}

const ReputationCell: React.FC<ReputationCellProps> = ({ reputation, warmupEnabled }) => {
  if (!warmupEnabled || reputation === null) {
    return (
      <div className={Styles.reputationCell}>
        <span className={`${Styles.badge} ${Styles.na}`}>NA</span>
      </div>
    );
  }

  const getReputationClass = () => {
    if (reputation >= 90) return Styles.excellent;
    if (reputation >= 70) return Styles.good;
    if (reputation >= 50) return Styles.moderate;
    return Styles.poor;
  };

  return (
    <div className={Styles.reputationCell}>
      <span className={`${Styles.badge} ${getReputationClass()}`}>{reputation}%</span>
    </div>
  );
};

export default ReputationCell;
