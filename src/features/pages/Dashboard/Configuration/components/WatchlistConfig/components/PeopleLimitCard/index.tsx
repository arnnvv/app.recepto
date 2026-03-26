import { useAppSelector } from "@store";
import styles from "./index.module.scss";
import Logo from "@assets/icons/new/recepto-logo.svg";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchActivePlanQuery } from "@app/services/api/backend/plan";

type PeopleLimitCardProps = {
  currentPeople: number;
  totalPeople: number;
};

const capitalizeFirstLetter = (str: string | undefined): string => {
  if (!str) return "Free";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

const PeopleLimitCard = ({ currentPeople, totalPeople }: PeopleLimitCardProps) => {
  const remaining = totalPeople - currentPeople;
  const percent = (currentPeople / totalPeople) * 100 || 0;
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: activePlanData, isLoading } = useFetchActivePlanQuery({
    companyId: activeCompany?.id,
  });

  const planName = capitalizeFirstLetter(activePlanData?.type);

  return (
    <div className={styles.peopleLimitCard}>
      <div className={styles.peopleLimitCardHeaderRow}>
        {isLoading ? (
          <div className={styles.peopleLimitCardHeaderRowPlanBadgeShimmer} />
        ) : (
          <div className={styles.peopleLimitCardHeaderRowPlanBadge}>
            <img className={styles.peopleLimitCardHeaderRowPlanBadgeIcon} src={Logo} alt={`${planName} Plan`} />
            <span className={styles.peopleLimitCardHeaderRowPlanBadgeText}>{planName} Plan</span>
          </div>
        )}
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
