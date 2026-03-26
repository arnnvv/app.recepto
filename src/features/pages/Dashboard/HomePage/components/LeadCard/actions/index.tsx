import FeedBackIcon from "@assets/icons/new/feedback.svg";
import Styles from "./index.module.scss";
import { useState } from "react";
import ShareIcon from "@assets/icons/new/share.svg";
import ArchiveIcon from "@assets/icons/lead/card/archive.svg";
import Tooltip from "@components/Tooltip";

type LeadCardActionsProps = {
  onFeedback: () => void;
  onCopyLink: () => void;
  onArchive: () => void;
  copyActive: boolean;
};

const LeadCardActions = ({ onFeedback, onCopyLink, onArchive, copyActive }: LeadCardActionsProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className={`${Styles.leadCardActions} ${isOpen ? Styles.leadCardActionsExpanded : ""}`}
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <Tooltip content={<span className={Styles.leadCardActionsTooltipItemText}>Give Feedback</span>} placement="right">
        <div className={`${Styles.leadCardActionsFeedback} ${Styles.leadCardActionsItem}`} onClick={onFeedback}>
          <img className={Styles.leadCardActionsFeedbackIcon} src={FeedBackIcon} alt="feedback" />
        </div>
      </Tooltip>
      {!isOpen && <div className={Styles.leadCardActionsFeedbackText}>+2</div>}

      <Tooltip content={<span className={Styles.leadCardActionsTooltipItemText}>Archive</span>} placement="right">
        <div className={`${Styles.leadCardActionsArchive} ${Styles.leadCardActionsItem}`} onClick={onArchive}>
          <img src={ArchiveIcon} alt="archive" />
        </div>
      </Tooltip>

      <Tooltip
        content={
          <span className={Styles.leadCardActionsTooltipItemText}>{copyActive ? "Link Copied" : "Copy Link"}</span>
        }
        placement="right"
      >
        <div className={`${Styles.leadCardActionsShare} ${Styles.leadCardActionsItem}`} onClick={onCopyLink}>
          <img src={ShareIcon} alt="share" />
        </div>
      </Tooltip>
    </div>
  );
};

export default LeadCardActions;
