import React from "react";
import { Check, Clock, X, AlertTriangle } from "lucide-react";
import Styles from "./index.module.scss";

export type MandateStatus = "active" | "pending" | "failed" | "cancelled" | "expired";

interface MandateStatusIndicatorProps {
  status: MandateStatus;
  mandateId?: string;
  className?: string;
  showText?: boolean;
}

const MandateStatusIndicator: React.FC<MandateStatusIndicatorProps> = ({
  status,
  mandateId,
  className = "",
  showText = true,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case "active":
        return {
          icon: <Check size={14} />,
          text: "Active Mandate",
          className: Styles.active,
        };
      case "pending":
        return {
          icon: <Clock size={14} />,
          text: "Mandate Pending",
          className: Styles.pending,
        };
      case "failed":
        return {
          icon: <X size={14} />,
          text: "Mandate Failed",
          className: Styles.failed,
        };
      case "cancelled":
        return {
          icon: <X size={14} />,
          text: "Mandate Cancelled",
          className: Styles.cancelled,
        };
      case "expired":
        return {
          icon: <AlertTriangle size={14} />,
          text: "Mandate Expired",
          className: Styles.expired,
        };
      default:
        return {
          icon: <Clock size={14} />,
          text: "Unknown Status",
          className: Styles.pending,
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className={`${Styles.mandateStatus} ${config.className} ${className}`}>
      {config.icon}
      {showText && <span>{config.text}</span>}
      {mandateId && <span className={Styles.mandateId}>({mandateId})</span>}
    </div>
  );
};

export default MandateStatusIndicator;
