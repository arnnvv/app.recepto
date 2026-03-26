import Styles from "./index.module.scss";
import DownArrow from "../../assets/icons/new/arrow-down.svg";
import UpArrow from "../../assets/icons/new/arrow-up.svg";
import { getCountInThousands } from "@utils/data-utils/leads";
import { ReactNode } from "react";

type StatsCardProps = {
  title: string;
  metric: number;
  weeklyChange?: number;
  icon: string | ReactNode;
  timeDifference?: string;
  rightIcon?: string;
};

const StatsCard = ({ title, metric, weeklyChange = 0, icon, timeDifference, rightIcon }: StatsCardProps) => {
  const isPostive = weeklyChange && weeklyChange > 0 ? true : false;

  const renderIcon = () => {
    if (typeof icon === "string") {
      return <img className={Styles.statsCardHeaderIcon} src={icon} alt="icon" />;
    }
    return <div className={`${Styles.statsCardHeaderIcon} ${Styles.statsCardHeaderIconWithBackground}`}>{icon}</div>;
  };

  return (
    <div className={Styles.statsCard}>
      <div className={Styles.statsCardHeader}>
        {renderIcon()}
        <div className={Styles.statsCardHeaderTitle}>{title}</div>
        {rightIcon && <img className={Styles.statsCardHeaderRightIcon} src={rightIcon} alt="right icon" />}
      </div>
      <div className={Styles.statsCardFooter}>
        <div className={Styles.statsCardFooterMetric}>{getCountInThousands(metric)}</div>
        {timeDifference && timeDifference !== "0" ? (
          <div className={Styles.statsCardFooterTimeDifference}>In last {timeDifference}</div>
        ) : (
          weeklyChange !== 0 && (
            <div
              className={`${Styles.statsCardFooterWeeklyChange} ${isPostive ? Styles.statsCardFooterWeeklyChangePositive : Styles.statsCardFooterWeeklyChangeNegative}`}
            >
              {isPostive && weeklyChange !== 0 ? (
                <img className={Styles.statsCardFooterWeeklyChangeIcon} src={UpArrow} alt="Up Arrow" />
              ) : (
                <img className={Styles.statsCardFooterWeeklyChangeIcon} src={DownArrow} alt="Down Arrow" />
              )}
              <span
                className={`${Styles.statsCardFooterWeeklyChangeText} ${isPostive ? Styles.statsCardFooterWeeklyChangeTextPositive : Styles.statsCardFooterWeeklyChangeTextNegative}`}
              >{`${Math.abs(weeklyChange ?? 0)} in last week`}</span>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default StatsCard;
