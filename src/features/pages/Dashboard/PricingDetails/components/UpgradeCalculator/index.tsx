import React from "react";
import { calculateUpgrade, formatCurrency } from "@utils/upgrade-calculator";
import "./index.scss";

interface UpgradeCalculatorProps {
  currentPlan: string;
  newPlan: string;
  daysRemaining: number;
  isVisible: boolean;
}

const UpgradeCalculator: React.FC<UpgradeCalculatorProps> = ({ currentPlan, newPlan, daysRemaining, isVisible }) => {
  if (!isVisible) return null;

  const calculation = calculateUpgrade(currentPlan, newPlan, daysRemaining);

  if (!calculation) return null;

  return (
    <div className="upgrade-calculator">
      <div className="upgrade-calculator__header">
        <h3 className="upgrade-calculator__title">Upgrade Pricing Details</h3>
        <p className="upgrade-calculator__subtitle">Your current billing period has {daysRemaining} days remaining</p>
      </div>

      <div className="upgrade-calculator__breakdown">
        <div className="upgrade-calculator__item">
          <div className="upgrade-calculator__item-info">
            <span className="upgrade-calculator__item-title">Current Plan Credit</span>
            <span className="upgrade-calculator__item-description">
              Prorated refund for {daysRemaining} days remaining on {calculation.currentPlan.name}
            </span>
          </div>
          <div className="upgrade-calculator__item-value upgrade-calculator__item-value--credit">
            -{formatCurrency(calculation.creditAmount)}
          </div>
        </div>

        <div className="upgrade-calculator__item">
          <div className="upgrade-calculator__item-info">
            <span className="upgrade-calculator__item-title">New Plan Charge</span>
            <span className="upgrade-calculator__item-description">
              Prorated cost for {daysRemaining} days on {calculation.newPlan.name}
            </span>
          </div>
          <div className="upgrade-calculator__item-value">+{formatCurrency(calculation.upgradeAmount)}</div>
        </div>

        <div className="upgrade-calculator__separator"></div>

        <div className="upgrade-calculator__item upgrade-calculator__item--total">
          <div className="upgrade-calculator__item-info">
            <span className="upgrade-calculator__item-title">Due Today</span>
            <span className="upgrade-calculator__item-description">Amount charged to complete upgrade</span>
          </div>
          <div className="upgrade-calculator__item-value upgrade-calculator__item-value--total">
            {formatCurrency(calculation.totalDue)}
          </div>
        </div>
      </div>

      <div className="upgrade-calculator__next-billing">
        <div className="upgrade-calculator__next-billing-info">
          <span className="upgrade-calculator__next-billing-title">Next Billing Cycle</span>
          <span className="upgrade-calculator__next-billing-description">
            Starting next month, you'll be charged {formatCurrency(calculation.newPlan.price)}/month
          </span>
        </div>
      </div>
    </div>
  );
};

export default UpgradeCalculator;
