import React from "react";
import { Calendar, AlertTriangle, Clock, CreditCard } from "lucide-react";
import Styles from "./index.module.scss";

interface BillingDateNudgeProps {
  nextBillingDate?: string;
  daysUntilBilling?: number;
  hasPaymentMethod?: boolean;
  planType?: string;
  onAddPaymentMethod?: () => void;
  className?: string;
}

const BillingDateNudge: React.FC<BillingDateNudgeProps> = ({
  nextBillingDate,
  daysUntilBilling,
  hasPaymentMethod = false,
  planType,
  onAddPaymentMethod,
  className = "",
}) => {
  // Don't show nudge if no billing date or if it's a free plan
  if (!nextBillingDate || !daysUntilBilling || planType?.toLowerCase() === "free") {
    return null;
  }

  // Determine urgency level
  const isUrgent = daysUntilBilling <= 3;
  const isWarning = daysUntilBilling <= 7 && daysUntilBilling > 3;
  const isInfo = daysUntilBilling > 7;

  // Format the billing date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const getNudgeContent = () => {
    if (!hasPaymentMethod) {
      return {
        icon: <AlertTriangle size={16} strokeWidth={2.25} />,
        title: "Add a payment method before renewal",
        description: `Renews ${formatDate(nextBillingDate)} · ${daysUntilBilling} day${daysUntilBilling > 1 ? "s" : ""} left`,
        action: "Add payment method",
        severity: "error" as const,
        compact: true as const,
      };
    }

    if (isUrgent) {
      return {
        icon: <AlertTriangle size={18} strokeWidth={2.25} />,
        title: "Billing due soon",
        description: `Your ${planType} plan will be billed in ${daysUntilBilling} day${daysUntilBilling > 1 ? "s" : ""} on ${formatDate(nextBillingDate)}.`,
        action: null,
        severity: "warning" as const,
      };
    }

    if (isWarning) {
      return {
        icon: <Clock size={18} strokeWidth={2.25} />,
        title: "Upcoming billing",
        description: `Your ${planType} plan renews in ${daysUntilBilling} days on ${formatDate(nextBillingDate)}.`,
        action: null,
        severity: "info" as const,
      };
    }

    if (isInfo) {
      return {
        icon: <Calendar size={18} strokeWidth={2.25} />,
        title: "Next billing cycle",
        description: `Your ${planType} plan renews on ${formatDate(nextBillingDate)}.`,
        action: null,
        severity: "info" as const,
      };
    }

    return null;
  };

  const content = getNudgeContent();
  if (!content) return null;

  const isCompact = "compact" in content && content.compact;

  const rootClassName = [
    Styles.nudgeContainer,
    Styles[content.severity],
    isCompact ? Styles.nudgeContainerCompact : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName}>
      <div className={Styles.nudgeContent}>
        <div className={Styles.nudgeIcon}>{content.icon}</div>
        <div className={Styles.nudgeInfo}>
          {isCompact ? (
            <p className={Styles.nudgeCompactLine}>
              <span className={Styles.nudgeTitle}>{content.title}</span>
              <span className={Styles.nudgeCompactSeparator} aria-hidden="true">
                {" · "}
              </span>
              <span className={Styles.nudgeDescription}>{content.description}</span>
            </p>
          ) : (
            <>
              <h4 className={Styles.nudgeTitle}>{content.title}</h4>
              <p className={Styles.nudgeDescription}>{content.description}</p>
            </>
          )}
        </div>
        {content.action && onAddPaymentMethod && (
          <div className={Styles.nudgeAction}>
            <button type="button" className={Styles.actionBtn} onClick={onAddPaymentMethod}>
              <CreditCard size={isCompact ? 14 : 16} strokeWidth={2.25} />
              {content.action}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BillingDateNudge;
