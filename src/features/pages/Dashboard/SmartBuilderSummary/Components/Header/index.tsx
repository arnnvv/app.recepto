import { X } from "lucide-react";
import Styles from "./index.module.scss";
import BirdIcon from "@assets/animations/sleepy-bird.gif";
import { useAppDispatch } from "@store";
import { setSmartBuilderIsOpen } from "@store/slices/smartbuilder-campaigns";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useAppSelector } from "@store";

type SmartBuilderSummaryHeaderProps = {
  totalLeads: number;
  email: number;
  linkedin: number;
  timeDifference: number | null;
};

const SmartBuilderSummaryHeader = ({ totalLeads, email, linkedin, timeDifference }: SmartBuilderSummaryHeaderProps) => {
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);

  const handleClose = () => {
    dispatch(setSmartBuilderIsOpen(false));
  };

  return (
    <div className={Styles.smartBuilderSummaryHeader}>
      <div className={Styles.smartBuilderSummaryHeaderIcon}>
        <img className={Styles.smartBuilderSummaryHeaderIconImage} src={BirdIcon} alt="Bird Icon" />
      </div>

      <div className={Styles.smartBuilderSummaryHeaderContent}>
        <h2 className={Styles.smartBuilderSummaryHeaderTitle}>Welcome back! Team {activeCompany?.name}</h2>
        <p className={Styles.smartBuilderSummaryHeaderDescription}>
          Scout has qualified <strong> {totalLeads} new leads </strong> for you and sent over{" "}
          <strong> {email} emails</strong> <strong>{linkedin > 0 && `& ${linkedin} linkedin`}</strong> reachouts{" "}
          {timeDifference ? ` in the last ${Math.abs(timeDifference)} days.` : " today."}
        </p>
      </div>

      <button
        className={Styles.smartBuilderSummaryHeaderCloseButton}
        onClick={handleClose}
        aria-label="Close notification"
      >
        <X className={Styles.smartBuilderSummaryHeaderCloseIcon} />
      </button>
    </div>
  );
};

export default SmartBuilderSummaryHeader;
