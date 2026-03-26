import { ReactNode } from "react";
import WarningIcon from "@assets/icons/new/warning.svg";
import Styles from "./index.module.scss";
import { Loader } from "lucide-react";

export type SourceCardProps = {
  name: string;
  status: "Inactive" | "Active";
  action: {
    label: ReactNode;
    onClick: () => void;
    isDisabled: boolean;
  };
  warningPrompt?: string;
  icon: string;
  // leads?: number;
  isFetchingChannels: boolean;
};

const SourceCard = (props: SourceCardProps) => {
  const { name, status, action, warningPrompt, icon, isFetchingChannels } = props;
  return (
    <div className={Styles.sourceCard}>
      <div className={Styles.sourceCardHeader}>
        <div className={Styles.sourceCardHeaderName}>
          <img src={icon} alt={name} />
          <span>{name}</span>
        </div>
        {isFetchingChannels ? (
          <Loader />
        ) : (
          <div className={[Styles.sourceCardHeaderStatus, Styles["status" + status]].join(" ")}>
            <div className={[Styles.sourceCardHeaderStatusDot, Styles["status" + status + "Dot"]].join(" ")} />
            {status}
          </div>
        )}
      </div>
      {warningPrompt && (
        <div className={Styles.sourceCardWarning}>
          <img className={Styles.sourceCardWarningIcon} src={WarningIcon} alt="warning" />
          <p className={Styles.sourceCardWarningText}>{warningPrompt}</p>
        </div>
      )}
      {!isFetchingChannels && (
        <div className={Styles.sourceCardFooter}>
          <button disabled={action.isDisabled} onClick={action.onClick} className={Styles.sourceCardFooterBtn}>
            {action.label}
          </button>
        </div>
      )}
    </div>
  );
};

export default SourceCard;
