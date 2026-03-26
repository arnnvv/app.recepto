import React from "react";
import "./index.scss";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";

interface CurrentPlanProps {
  currentPlan?: "starter" | "growth" | "professional" | "enterprise";
  isOnTrial?: boolean;
  expiryDate?: string;
}

const CurrentPlan: React.FC<CurrentPlanProps> = ({ currentPlan, isOnTrial = true, expiryDate }) => {
  const company = useAppSelector(selectActiveCompany);

  // Use company data as fallbacks if props are not provided
  const planType = currentPlan || company?.plan;
  const expiryDateValue = expiryDate || company?.plan_expiry_date;
  const formatExpiryDate = (dateString?: string) => {
    if (!dateString) return "7 days";

    const expiryDate = new Date(dateString);
    const now = new Date();
    const diffTime = expiryDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return "Expired";
    if (diffDays === 1) return "1 day";
    return `${diffDays} days`;
  };

  if (isOnTrial) {
    return (
      <div className="current-plan current-plan--trial">
        <div className="current-plan__badge">
          <span className="current-plan__badge-text">Free Trial</span>
        </div>
        <div className="current-plan__expiry">Expires in {formatExpiryDate(expiryDateValue)}</div>
      </div>
    );
  }

  if (planType) {
    return <div className="current-plan current-plan--active">Current Plan</div>;
  }

  return <div className="current-plan current-plan--popular">Most Popular</div>;
};

export default CurrentPlan;
