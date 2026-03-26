import React from "react";
import Styles from "./DailyLimitCell.module.scss";

interface DailyLimitCellProps {
  current: number;
  max: number;
}

const DailyLimitCell: React.FC<DailyLimitCellProps> = ({ current, max }) => {
  const percentage = (current / max) * 100;
  const isNearLimit = percentage >= 80;
  const isAtLimit = percentage >= 100;

  return (
    <div className={Styles.dailyLimitCell}>
      <span className={`${Styles.count} ${isAtLimit ? Styles.atLimit : isNearLimit ? Styles.nearLimit : ""}`}>
        {current}/{max}
      </span>
    </div>
  );
};

export default DailyLimitCell;
