import React from "react";
import * as LucideIcons from "lucide-react";
import { Activity, ActivityType } from "@app/types/model/base";
import styles from "./index.module.scss";

/** Renders metadata values visually for known types, falls back to formatted text for others */
const MetadataValueRenderer: React.FC<{ keyName: string; value: unknown }> = ({ keyName, value }) => {
  const normalizedKey = keyName.toLowerCase().replace(/\s/g, "_");

  // CTA Overview: { email, phone, linkedin } – show as channel chips
  if (normalizedKey === "cta_overview" && value && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, number>;
    const channels = [
      { key: "email", label: "Email", Icon: LucideIcons.Mail, count: obj.email ?? 0 },
      { key: "phone", label: "Phone", Icon: LucideIcons.Phone, count: obj.phone ?? 0 },
      { key: "linkedin", label: "LinkedIn", Icon: LucideIcons.Linkedin, count: obj.linkedin ?? 0 },
    ];
    return (
      <div className={styles.ctaOverview}>
        {channels.map(({ key: k, label, Icon, count }) => (
          <span key={k} className={styles.ctaOverviewChip}>
            <Icon size={14} className={styles.ctaOverviewIcon} />
            <span className={styles.ctaOverviewLabel}>{label}</span>
            <span className={styles.ctaOverviewCount}>{count}</span>
          </span>
        ))}
      </div>
    );
  }

  // Credits Overview: { used, saved, discount_percent } – show as stats row
  if (normalizedKey === "credits_overview" && value && typeof value === "object" && !Array.isArray(value)) {
    const obj = value as Record<string, number>;
    const used = obj.used ?? 0;
    const saved = obj.saved ?? 0;
    const discount = obj.discount_percent ?? 0;
    return (
      <div className={styles.creditsOverview}>
        <span className={styles.creditsOverviewStat}>
          <span className={styles.creditsOverviewStatLabel}>Used</span>
          <span className={styles.creditsOverviewStatValue}>{used}</span>
        </span>
        <span className={styles.creditsOverviewStat}>
          <span className={styles.creditsOverviewStatLabel}>Saved</span>
          <span className={styles.creditsOverviewStatValue}>{saved}</span>
        </span>
        {discount > 0 && (
          <span className={styles.creditsOverviewStat}>
            <span className={styles.creditsOverviewStatLabel}>Discount</span>
            <span className={`${styles.creditsOverviewStatValue} ${styles.creditsOverviewDiscount}`}>{discount}%</span>
          </span>
        )}
      </div>
    );
  }

  // Fallback: formatted text
  const formatValue = (v: unknown): string => {
    if (v === null || v === undefined) return "—";
    if (typeof v === "object") return JSON.stringify(v, null, 2);
    if (typeof v === "string" && v.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)) {
      try {
        return new Date(v).toLocaleString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZoneName: "short",
        });
      } catch {
        return String(v);
      }
    }
    return String(v);
  };
  return <pre className={styles.valueContent}>{formatValue(value)}</pre>;
};

// Extended Activity type with UI-specific fields (same as in CreditHistoryDemo)
type ActivityWithUI = Activity & {
  id: string;
  categoryLabel: string;
  credits: number; // Calculated from activity details
  description: string; // Generated description
  cta_action?: string;
  cta_url?: string;
};

interface ActivityLogCardProps {
  activity: ActivityWithUI;
  className?: string;
  isFirst?: boolean;
  isLast?: boolean;
  /** When true, card is expandable; when false, always shows full content */
  isExpandable?: boolean;
  isExpanded?: boolean;
  onToggle?: () => void;
}

/**
 * New ActivityLogCard component that works directly with the new Activity structure
 * This is the future-proof version that doesn't need conversion from the old format
 */
export const ActivityLogCard: React.FC<ActivityLogCardProps> = ({
  activity,
  className = "",
  isFirst = false,
  isLast = false,
  isExpandable = false,
  isExpanded = true,
  onToggle,
}) => {
  // Get badge info based on activity type
  const getBadgeInfo = () => {
    switch (activity.type) {
      case ActivityType.FREE:
        return { text: "Free", variant: "success" as const };
      case ActivityType.BONUS:
        return { text: "Bonus", variant: "success" as const };
      case ActivityType.PAID:
        return { text: "Paid", variant: "info" as const };
      case ActivityType.SPENT:
        return { text: "Spent", variant: "secondary" as const };
      case ActivityType.EXPIRED:
        return { text: "Expired", variant: "secondary" as const };
      default:
        return { text: activity.type, variant: "secondary" as const };
    }
  };

  const badgeInfo = getBadgeInfo();
  const isPositive =
    activity.type === ActivityType.BONUS || activity.type === ActivityType.PAID || activity.type === ActivityType.FREE;

  const formatCredits = (credits: number) => {
    if (credits === 0) return "Free";
    const prefix = credits > 0 ? "+" : "";
    const plural = Math.abs(credits) !== 1 ? "s" : "";
    return `${prefix}${credits} credit${plural}`;
  };

  const cardClasses = [
    styles.logCard,
    isFirst ? styles.isFirst : "",
    isLast ? styles.isLast : "",
    isExpandable ? styles.isExpandable : "",
    isExpandable && isExpanded ? styles.isExpanded : "",
    className,
  ].join(" ");

  const showDetails = !isExpandable || isExpanded;

  return (
    <div
      className={cardClasses}
      onClick={isExpandable ? onToggle : undefined}
      role={isExpandable ? "button" : undefined}
      tabIndex={isExpandable ? 0 : undefined}
      onKeyDown={
        isExpandable && onToggle
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onToggle();
              }
            }
          : undefined
      }
    >
      <div className={styles.cardContent}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <h3 className={styles.title}>{activity.description}</h3>
            <p className={styles.subtitle}>
              <LucideIcons.Calendar size={12} />
              {isExpandable && !isExpanded
                ? new Date(activity.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
                : new Date(activity.created_at).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
            </p>
          </div>
          <div className={styles.headerRight}>
            <div className={`${styles.creditsBadge} ${isPositive ? styles.positive : styles.negative}`}>
              {formatCredits(activity.credits)}
            </div>
            {isExpandable && (
              <div className={styles.expandIcon}>
                <LucideIcons.ChevronDown size={18} />
              </div>
            )}
          </div>
        </div>

        {(showDetails || !isExpandable) && (
          <>
            <div className={styles.badges}>
              <span className={`${styles.actionBadge} ${styles[`badge-${badgeInfo.variant}`]}`}>{badgeInfo.text}</span>
            </div>
          </>
        )}

        {/* Activity Details Section - only when expanded */}
        {showDetails && (
          <div className={styles.metadataSection}>
            <h4 className={styles.metadataTitle}>Activity Details</h4>
            <div className={styles.metadataGrid}>
              {Object.entries(activity.details)
                .filter(([key]) => !key.toLowerCase().includes("id")) // Filter out all ID fields
                .map(([key, value]) => (
                  <div key={key} className={styles.metadataItem}>
                    <span className={styles.metadataKey}>
                      {key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                    </span>
                    <span className={styles.metadataValue}>
                      <MetadataValueRenderer keyName={key} value={value} />
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* CTA Button */}
        {showDetails && activity.cta_action && activity.cta_url && (
          <a
            href={activity.cta_url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.ctaButton}
            onClick={(e) => e.stopPropagation()}
          >
            <span>{activity.cta_action}</span>
            <LucideIcons.ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
};

export default ActivityLogCard;
