import React, { useState, useRef, useEffect } from "react";
import { AI_SDR_ALLOWED_DOMAINS, SalesLeadStatusEnum } from "@utils/constants";
import UnlockedIcon from "@assets/icons/new/sales-lead-status/unlocked.svg";
import NotInterestedIcon from "@assets/icons/new/sales-lead-status/not-interested.svg";
import ProposalDoneIcon from "@assets/icons/new/sales-lead-status/proposal-done.svg";
import MeetingBookedIcon from "@assets/icons/new/sales-lead-status/meeting-booked.svg";
import ClosedIcon from "@assets/icons/new/sales-lead-status/closed.svg";
import { useFetchUserQuery, useUpdateSalesLeadMutation } from "@services/api";
import styles from "./index.module.scss";
import StatusBadge from "../StatusBadge";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { track } from "@services/analytics/mixpanel";
import { CRMEvents } from "@utils/constants/mixpanel-events";
import RobotIcon from "@assets/icons/new/robot-btn.svg";

interface StatusOption {
  value: SalesLeadStatusEnum;
  label: string;
  icon: string;
  className: string;
}

interface StatusUpdateDropdownProps {
  leadId: string;
  currentStatus: SalesLeadStatusEnum;
  onStatusUpdate?: (newStatus: SalesLeadStatusEnum) => void;
  mode?: "crm" | "company";
  className?: string;
}

const StatusUpdateDropdown: React.FC<StatusUpdateDropdownProps> = ({
  leadId,
  currentStatus,
  mode = "crm",
  className, //TODO: make the variant
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [updateSalesLead] = useUpdateSalesLeadMutation();

  const { data: user } = useFetchUserQuery();

  const statusOptions: StatusOption[] = [
    {
      value: SalesLeadStatusEnum.UNLOCKED,
      label: "Unlocked",
      icon: UnlockedIcon,
      className: "status-badge-blue",
    },
    {
      value: SalesLeadStatusEnum.NOT_INTERESTED,
      label: "Not Interested",
      icon: NotInterestedIcon,
      className: "status-badge-red",
    },
    {
      value: SalesLeadStatusEnum.PROPOSAL_DONE,
      label: "Contacted",
      icon: ProposalDoneIcon,
      className: "status-badge-purple",
    },
    {
      value: SalesLeadStatusEnum.MEETING_BOOKED,
      label: "Contacted",
      icon: MeetingBookedIcon,
      className: "status-badge-yellow",
    },
    {
      value: SalesLeadStatusEnum.CLOSED,
      label: "Closed",
      icon: ClosedIcon,
      className: "status-badge-green",
    },
  ];

  if (user && AI_SDR_ALLOWED_DOMAINS.includes(user.company.domain)) {
    statusOptions.push({
      value: SalesLeadStatusEnum.AI_SDR,
      label: "AI SDR",
      icon: RobotIcon,
      className: "status-badge-blue",
    });
  }

  const handleStatusChange = async (newStatus: SalesLeadStatusEnum) => {
    try {
      track(CRMEvents.StatusChange, {
        lead_id: leadId,
        from: currentStatus,
        to: newStatus,
      });
      updateSalesLead({
        id: leadId,
        status: newStatus,
      });

      setIsOpen(false);
    } catch (error) {
      console.error("Error updating status:", JSON.stringify(error));
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleStatusClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  //   useEffect(() => {
  //     if (isUpdateSuccess) {
  //       onStatusUpdate(currentStatus);
  //     }
  //   }, [isUpdateSuccess, currentStatus, onStatusUpdate]);

  return (
    <div
      className={[styles.statusDropdownContainer].join(" ")}
      ref={dropdownRef}
      onClick={(e) => {
        e.stopPropagation();
      }}
    >
      <div
        className={[styles.statusDropdownTrigger, mode === "company" && styles.companyTrigger].join(" ")}
        onClick={handleStatusClick}
      >
        {mode === "company" && (
          <div className={styles.statusDropdownTriggerLabel}>
            Status
            {isOpen ? (
              <ChevronUp size={16} color="#667085" strokeWidth={3} />
            ) : (
              <ChevronDown size={16} color="#667085" strokeWidth={3} />
            )}
          </div>
        )}
        <div className={styles.statusDropdownBadgeWrapper}>
          <StatusBadge status={currentStatus} leadId={leadId} />
          {mode !== "company" && (
            <div className={styles.statusDropdownChevronIcon}>
              {isOpen ? <ChevronUp size={16} color="#667085" /> : <ChevronDown size={16} color="#667085" />}
            </div>
          )}
        </div>
      </div>

      {isOpen && (
        <div className={[styles.statusDropdownDropdown, className].join(" ")}>
          <h2 className={styles.statusDropdownTitle}>Change status</h2>
          <div className={styles.statusDropdownOptions}>
            {statusOptions.map((option) => (
              <div key={option.value} className={styles.statusDropdownOptionWrapper}>
                <div
                  className={[
                    styles.statusDropdownOption,
                    option.className,
                    option.value === currentStatus && styles.active,
                  ].join(" ")}
                  onClick={() => handleStatusChange(option.value)}
                >
                  <span className={styles.statusDropdownIcon}>
                    <img src={option.icon} alt="" />
                  </span>
                  <span className={styles.statusDropdownLabel}>{option.label}</span>
                </div>
                {option.value === currentStatus && (
                  <span className={styles.statusDropdownCheck}>
                    <Check size={14} strokeWidth={3} color="#026AA2" />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StatusUpdateDropdown;
