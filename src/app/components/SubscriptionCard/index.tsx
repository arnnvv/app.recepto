import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Plus, ChevronDown, ChevronUp } from "lucide-react";
import Avatar from "@app/components/Avatar";
import { formatDateDayMonthYear } from "@utils/date";
import Styles from "./index.module.scss";
import { TeamMember } from "@services/api";
interface SubscriptionCardProps {
  plan?: string;
  onTrial?: boolean;
  planExpiryDate?: string;
  addOn?: any[];
  credits?: number;
  totalPlanCredits?: number;
  basePlanCredits?: number;
  extraCredits?: number;
  price?: string;
  teamMembers?: TeamMember[];
  maxUsers?: number;
  onUpgrade?: () => void;
  className?: string;
}

const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  plan = "Free",
  onTrial = false,
  addOn = [],
  planExpiryDate,
  credits = 0,
  totalPlanCredits = 100,
  basePlanCredits = 0,
  extraCredits = 0,
  price = "$0.00",
  teamMembers = [],
  maxUsers = 15,
  onUpgrade,
  className = "",
}) => {
  const navigate = useNavigate();

  // State for dropdown toggle
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const handleUpgradeClick = () => {
    if (onUpgrade) {
      onUpgrade();
      return;
    }
    navigate("/dashboard/pricing");
  };

  // Calculate progress percentage
  const usedCredits = totalPlanCredits - credits;
  const progressPercentage = totalPlanCredits > 0 ? usedCredits / totalPlanCredits : 0;
  const strokeDasharray = 2 * Math.PI * 20;
  const strokeDashoffset = strokeDasharray * (1 - progressPercentage);

  return (
    <div className={`${Styles.subscriptionCard} ${className}`}>
      <div className={Styles.planHeader}>
        <div className={Styles.planInfo}>
          <div className={Styles.planTitleRow}>
            <div className={Styles.planNameSection}>
              <h3 className={Styles.planName}>
                {plan}
                {onTrial && " (Trial)"}
              </h3>
              <span className={Styles.planStatus}>ACTIVE</span>
            </div>
            {planExpiryDate && (
              <div className={Styles.subscriptionMeta}>
                <span className={Styles.subscriptionEndDate}>Expires on: {formatDateDayMonthYear(planExpiryDate)}</span>
              </div>
            )}
          </div>

          <div className={Styles.creditsSection}>
            <div className={Styles.creditsInfo}>
              <div className={Styles.creditsLeft}>
                <div className={Styles.creditsProgress}>
                  <div className={Styles.progressRing}>
                    <svg width="48" height="48" viewBox="0 0 48 48">
                      <circle cx="24" cy="24" r="20" fill="none" stroke="#E5E7EB" strokeWidth="4" />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke="#8B5CF6"
                        strokeWidth="4"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        transform="rotate(-90 24 24)"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
                <div className={Styles.creditsText}>
                  <h2 className={Styles.creditsAmount}>{credits} credits left</h2>
                  <p className={Styles.creditsUsed}>
                    {usedCredits} / {totalPlanCredits} credits used
                  </p>
                </div>
              </div>
            </div>
            <div className={Styles.planPrice}>
              <span className={Styles.priceAmount}>{price}</span>
            </div>
          </div>

          {/* Credits Breakdown Dropdown */}
          {(basePlanCredits > 0 || extraCredits > 0) && (
            <div className={Styles.creditsBreakdown}>
              <button
                className={Styles.breakdownToggle}
                onClick={() => setIsBreakdownOpen(!isBreakdownOpen)}
                type="button"
              >
                <span className={Styles.breakdownTitle}>Credits Breakdown</span>
                {isBreakdownOpen ? (
                  <ChevronUp size={16} className={Styles.chevronIcon} />
                ) : (
                  <ChevronDown size={16} className={Styles.chevronIcon} />
                )}
              </button>

              {isBreakdownOpen && (
                <div className={Styles.breakdownItems}>
                  {basePlanCredits > 0 && (
                    <div className={Styles.breakdownItem}>
                      <div className={Styles.breakdownItemInfo}>
                        <span className={Styles.breakdownItemLabel}>Plan Credits</span>
                        <span className={Styles.breakdownItemType}>Base Plan</span>
                      </div>
                      <span className={Styles.breakdownItemValue}>{basePlanCredits}</span>
                    </div>
                  )}
                  {extraCredits > 0 && (
                    <div className={Styles.breakdownItem}>
                      <div className={Styles.breakdownItemInfo}>
                        <span className={Styles.breakdownItemLabel}>Add-on Credits</span>
                        <span className={Styles.breakdownItemType}>
                          {addOn.filter((addon) => addon.feature === "credits" && addon.status !== "expired").length}{" "}
                          Add-on
                          {addOn.filter((addon) => addon.feature === "credits" && addon.status !== "expired").length > 1
                            ? "s"
                            : ""}
                        </span>
                      </div>
                      <span className={[Styles.breakdownItemValue, Styles.breakdownItemValueWithPlus].join(" ")}>
                        +{extraCredits}
                      </span>
                    </div>
                  )}
                  <div className={Styles.breakdownDivider}></div>
                  <div className={Styles.breakdownItem}>
                    <div className={Styles.breakdownItemInfo}>
                      <span className={Styles.breakdownItemLabel}>Total Available</span>
                    </div>
                    <span className={Styles.breakdownItemValue}>{totalPlanCredits}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={Styles.planContent}>
        <div className={Styles.teamSection}>
          <div className={Styles.avatarGroup}>
            {teamMembers.slice(0, 10).map((member, index) => (
              <div key={member.id} className={Styles.avatarWrapper}>
                <Avatar src={member.photo_url} name={member.name} size="sm" />
              </div>
            ))}
            {teamMembers.length > 10 && (
              <div className={Styles.avatarWrapper}>
                <div className={Styles.moreAvatar}>
                  <Plus size={12} />
                </div>
              </div>
            )}
          </div>
          <div className={Styles.userCount}>
            <span className={Styles.currentUsers}>
              {Math.min(teamMembers.length, 10)} of {maxUsers} users
            </span>
          </div>
        </div>

        <div className={Styles.planActions}>
          <button type="button" className={Styles.upgradeBtn} onClick={handleUpgradeClick}>
            <span>Upgrade plan</span>
            <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default React.memo(SubscriptionCard);
