import React, { useState } from "react";
import { Crown, ArrowRight, Zap, Users, BarChart3, Shield, Clock, Mail, HandCoins as CreditIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useFetchPlanOptionsQuery, useFetchActivePlanQuery } from "@app/services/api/backend/plan";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import "./index.scss";

interface PricingPlan {
  name: string;
  price: string;
  period: string;
  creditsWorth: string;
  leadsUnlock: string;
  userAccounts: string;
  emailReachouts: string;
  icpTracking: string;
}

interface CurrentPlanProps {
  currentPlan?: "starter" | "growth" | "professional" | "enterprise";
  isOnTrial?: boolean;
  expiryDate?: string;
}

const CurrentPlan: React.FC<CurrentPlanProps> = ({
  currentPlan = "starter",
  isOnTrial = false,
  expiryDate: ExpiryDate,
}) => {
  const [showBenefits, setShowBenefits] = useState(false);
  const navigate = useNavigate();
  const activeCompany = useAppSelector(selectActiveCompany);

  // Fetch plan options from API
  const { data: planOptions } = useFetchPlanOptionsQuery();

  // Fetch active plan data for current credits and limits
  const { data: activePlanData } = useFetchActivePlanQuery({
    companyId: activeCompany?.id,
  });

  const plans: Record<string, PricingPlan> = {
    starter: {
      name: "Starter",
      price: "$99",
      period: "/month",
      creditsWorth: "$100",
      leadsUnlock: "100",
      userAccounts: "1",
      emailReachouts: "Manual",
      icpTracking: "Basic",
    },
    growth: {
      name: "Growth",
      price: "$249",
      period: "/month",
      creditsWorth: "$300",
      leadsUnlock: "300",
      userAccounts: "5",
      emailReachouts: "300",
      icpTracking: "100 accounts",
    },
    professional: {
      name: "Professional",
      price: "$499",
      period: "/month",
      creditsWorth: "$700",
      leadsUnlock: "700",
      userAccounts: "15",
      emailReachouts: "600",
      icpTracking: "250 accounts",
    },
    enterprise: {
      name: "Enterprise",
      price: "",
      period: "",
      creditsWorth: "1500+",
      leadsUnlock: "1500+",
      userAccounts: "Unlimited",
      emailReachouts: "1500+",
      icpTracking: "500 accounts",
    },
  };

  // Update plan data with API pricing if available
  const getUpdatedPlanData = (planType: string): PricingPlan => {
    const basePlan = plans[planType];
    const planOption = planOptions?.find((option) => option.plan === planType);

    if (planOption) {
      const usdCost = planOption.cost.USD;
      const formatter = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });

      // Get credits from plan features if available
      const creditsFeature = planOption.features?.find((f) => f.type === "credits");
      const creditsWorth = creditsFeature ? `$${creditsFeature.limit}` : basePlan.creditsWorth;

      return {
        ...basePlan,
        price: formatter.format(usdCost.total),
        creditsWorth,
      };
    }

    // If we have active plan data, use that for credits
    if (activePlanData && planType === currentPlan) {
      const creditsFeature = activePlanData.features?.find((f) => f.type === "credits");
      const creditsWorth = creditsFeature ? `$${creditsFeature.limit}` : basePlan.creditsWorth;

      return {
        ...basePlan,
        creditsWorth,
      };
    }

    return basePlan;
  };

  const currentPlanData = getUpdatedPlanData(currentPlan);

  const handleContactSales = () => {
    window.location.href = "mailto:sales@recepto.ai";
  };

  const handleViewHistory = () => {
    navigate("/settings/usage");
  };

  const handleViewAllPlans = () => {
    navigate("/dashboard/pricing");
  };

  const getPlanIcon = (planName: string) => {
    switch (planName) {
      case "Starter":
        return <Zap className="plan-icon" />;
      case "Growth":
        return <BarChart3 className="plan-icon" />;
      case "Professional":
        return <Users className="plan-icon" />;
      case "Enterprise":
        return <Crown className="plan-icon" />;
      default:
        return <Shield className="plan-icon" />;
    }
  };

  return (
    <div className="pricing-plan-widget">
      <div className="pricing-plan-widget-header">
        <div className="current-plan-badge">
          {getPlanIcon(currentPlanData.name)}
          <div className="current-plan-info">
            <span className="current-plan-label">{isOnTrial ? "Free Trial" : "Current Plan"}</span>
            <span className="current-plan-name">{currentPlanData.name}</span>
            {ExpiryDate && (
              <div className="plan-expiry">
                <Clock size={12} />
                <span>Expires on {ExpiryDate}</span>
              </div>
            )}
          </div>
        </div>
        <div className="current-plan-price">
          <span className="price">
            {isOnTrial ? (
              <span style={{ fontSize: "1rem", color: "#28a745", fontWeight: "600" }}>Free Trial</span>
            ) : (
              currentPlanData.price
            )}
          </span>
          <span className="period">{isOnTrial ? "" : currentPlanData.period}</span>
        </div>
      </div>

      <div className="plan-stats">
        <div className="stat-item">
          <span className="stat-number">{currentPlanData.creditsWorth}</span>
          <span className="stat-label">Credits Worth</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">{currentPlanData.leadsUnlock}</span>
          <span className="stat-label">Leads/Month</span>
        </div>
        <div className="stat-item">
          <span className="stat-number">{currentPlanData.userAccounts}</span>
          <span className="stat-label">Users</span>
        </div>
      </div>

      <div className="plan-actions">
        <button className="view-benefits-btn" onClick={() => setShowBenefits(!showBenefits)}>
          {showBenefits ? "Hide" : "View"} Benefits
          <ArrowRight className={`arrow-icon ${showBenefits ? "rotated" : ""}`} />
        </button>

        <button className="view-plans-btn" onClick={handleViewAllPlans}>
          <Crown size={16} />
          {isOnTrial ? "Upgrade To A Plan" : "View All Plans"}
        </button>
      </div>

      {showBenefits && (
        <div className="plan-benefits">
          <h4>Key Features</h4>
          <div className="benefits-grid">
            <div className="benefit-item">
              <span className="benefit-label">Email Reachouts</span>
              <span className="benefit-value">{currentPlanData.emailReachouts}</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-label">ICP Tracking</span>
              <span className="benefit-value">{currentPlanData.icpTracking}</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-label">Credits Worth</span>
              <span className="benefit-value">{currentPlanData.creditsWorth} included</span>
            </div>
            <div className="benefit-item">
              <span className="benefit-label">User Accounts</span>
              <span className="benefit-value">{currentPlanData.userAccounts}</span>
            </div>
          </div>
        </div>
      )}

      <div className="widget-footer">
        <button className="contact-sales-btn" onClick={handleContactSales}>
          <Mail size={18} className="mail-icon" />
          <div className="contact-text">
            <span className="contact-title">Talk to Sales</span>
            <span className="contact-description">Get help choosing the right plan</span>
          </div>
        </button>
        <button className="view-history-btn" onClick={handleViewHistory}>
          <CreditIcon size={18} className="coin-icon" />
          <div className="history-text">
            <span className="history-title">View Credit History</span>
            <span className="history-description">All your in-app transaction logs for you to review</span>
          </div>
        </button>
      </div>
    </div>
  );
};

export default CurrentPlan;
