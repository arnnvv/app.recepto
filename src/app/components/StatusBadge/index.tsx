import React from "react";
import { SalesLeadStatusEnum, salesLeadStatusMap } from "@utils/constants";
import UnlockedIcon from "@assets/icons/new/sales-lead-status/unlocked.svg";
import NotInterestedIcon from "@assets/icons/new/sales-lead-status/not-interested.svg";
import ProposalDoneIcon from "@assets/icons/new/sales-lead-status/proposal-done.svg";
import MeetingBookedIcon from "@assets/icons/new/sales-lead-status/meeting-booked.svg";
import ClosedIcon from "@assets/icons/new/sales-lead-status/closed.svg";
import RobotIcon from "@assets/icons/new/robot-btn.svg";
import styles from "./index.module.scss";

type StatusBadgeProps = {
  status: SalesLeadStatusEnum;
  leadId: string;
  onClick?: () => void;
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, onClick }) => {
  const getStatusClass = (status: SalesLeadStatusEnum): string => {
    const statusMap: Record<string, string> = {
      unlocked: styles.statusBadgeBlue,
      not_interested: styles.statusBadgeRed,
      proposal_done: styles.statusBadgePurple,
      meeting_booked: styles.statusBadgeYellow,
      closed: styles.statusBadgeGreen,
      ai_sdr: styles.statusBadgeBlue,
    };
    return statusMap[status] || styles.statusBadgeBlue;
  };

  const getStatusIcon = (status: SalesLeadStatusEnum): string => {
    const iconMap: Record<string, string> = {
      unlocked: UnlockedIcon,
      not_interested: NotInterestedIcon,
      proposal_done: ProposalDoneIcon,
      meeting_booked: MeetingBookedIcon,
      closed: ClosedIcon,
      ai_sdr: RobotIcon,
    };

    return iconMap[status?.toLowerCase()] || UnlockedIcon;
  };

  return (
    <div className={[styles.statusBadge, getStatusClass(status)].join(" ")} onClick={onClick}>
      <span className={styles.statusBadgeIcon}>
        <img src={getStatusIcon(status)} alt="" />
      </span>
      {salesLeadStatusMap(status)}
    </div>
  );
};

export default StatusBadge;
