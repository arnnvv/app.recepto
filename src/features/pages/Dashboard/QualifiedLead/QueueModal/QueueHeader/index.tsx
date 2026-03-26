import Styles from "./index.module.scss";
import BirdIcon from "@assets/animations/sleepy-bird.gif";
import { X } from "lucide-react";

type QueueModalHeaderProps = {
  teamName?: string;
  totalLeads: number;
  playName?: string;
  onClose: () => void;
};

const QueueModalHeader = ({ playName, onClose }: QueueModalHeaderProps) => {
  return (
    <div className={Styles.queueModalHeader}>
      <div className={Styles.queueModalHeaderLeft}>
        <div className={Styles.queueModalHeaderIcon}>
          <img src={BirdIcon} alt="Bird Icon" className={Styles.queueModalHeaderIconImage} />
        </div>

        <div className={Styles.queueModalHeaderContent}>
          <h2 className={Styles.queueModalHeaderTitle}>
            Agent Scout's Actively Qualifying Leads for: {playName ?? "Your Automated Plays"}
          </h2>
          <p className={Styles.queueModalHeaderDescription}>
            Queued leads are waiting to be qualified automatically, some good leads could be in queue due to budget
            limits.
          </p>
        </div>
      </div>

      <div className={Styles.queueModalHeaderRight}>
        <button className={Styles.queueModalHeaderCloseButton} aria-label="Close queue modal" onClick={onClose}>
          <X className={Styles.queueModalHeaderCloseIcon} />
        </button>
      </div>
    </div>
  );
};

export default QueueModalHeader;
