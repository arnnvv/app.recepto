import styles from "./PeopleLimitCard.module.scss";

import Logo from "@assets/icons/new/recepto-logo.svg";

type PeopleLimitCardProps = {
  currentPeople: number;
  setCurrentPeople: (people: number) => void;
  totalPeople: number;
};

const PeopleLimitCard = ({ currentPeople, totalPeople }: PeopleLimitCardProps) => {
  const remaining = totalPeople - currentPeople;
  const percent = (currentPeople / totalPeople) * 100 || 0;

  return (
    <div className={styles.peopleLimitCard}>
      <div className={styles.peopleLimitCardHeaderRow}>
        <div className={styles.peopleLimitCardHeaderRowPlanBadge}>
          <img className={styles.peopleLimitCardHeaderRowPlanBadgeIcon} src={Logo} alt="Professional Plan" />
          <span className={styles.peopleLimitCardHeaderRowPlanBadgeText}>Professional Plan</span>
        </div>
        <span className={styles.peopleLimitCardHeaderRowCount}>
          {currentPeople}/{totalPeople}
        </span>
      </div>
      <div className={styles.peopleLimitCardProgressBarBg}>
        <div className={styles.peopleLimitCardProgressBarBgFill} style={{ width: `${percent}%` }} />
      </div>
      <div className={styles.peopleLimitCardNote}>{remaining > 0 ? remaining : "No"} more people could be added</div>
    </div>
  );
};

export default PeopleLimitCard;
