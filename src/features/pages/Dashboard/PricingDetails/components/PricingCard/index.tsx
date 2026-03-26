import React, { useMemo, useState } from "react";
import CurrentPlan from "../CurrentPlan";
import BuyPlanButton from "./BuyPlanButton";
import { useCurrencyDetection } from "@app/hooks/useCurrencyDetection";
import { TrendingUp, Handshake, Building2, Zap } from "lucide-react";
import "./index.scss";

interface PricingPlan {
  name: string;
  planType?: string;
  price: string;
  originalPrice?: string;
  period: string;
  description: string;
  badge: string | null;
  features: {
    [category: string]: string[];
  };
  cost?: {
    USD?: {
      total: number;
      price: number;
      tax: number;
    };
    INR?: {
      total: number;
      price: number;
      tax: number;
    };
  };
  basePriceUSD?: number;
}

interface PricingCardProps {
  plan: PricingPlan;
  isPopular?: boolean;
  isEnterprise?: boolean;
  currentPlan?: "starter" | "growth" | "professional" | "enterprise" | null;
  isOnTrial?: boolean;
  expiryDate?: string;
}

const PricingCard: React.FC<PricingCardProps> = ({
  plan,
  isPopular,
  isEnterprise,
  currentPlan,
  isOnTrial,
  expiryDate,
}) => {
  const { currency } = useCurrencyDetection();
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const shouldShowCurrentPlan = currentPlan && plan.name.toLowerCase() === currentPlan && !isOnTrial;
  const isCurrentPlan = currentPlan === plan?.name.toLowerCase();

  // Get price breakdown for tax display
  const priceBreakdown = useMemo(() => {
    if (plan.cost) {
      if (currency === "INR" && plan.cost.INR) {
        return {
          basePrice: plan.cost.INR.price,
          tax: plan.cost.INR.tax,
          total: plan.cost.INR.total,
          currency: "INR",
          symbol: "₹",
        };
      } else if (currency === "USD" && plan.cost.USD) {
        return {
          basePrice: plan.cost.USD.price,
          tax: plan.cost.USD.tax,
          total: plan.cost.USD.total,
          currency: "USD",
          symbol: "$",
        };
      }
    }
    return null;
  }, [plan.cost, currency]);

  // Convert price using backend data or fallback to manual conversion
  const displayPrice = useMemo(() => {
    const formatINR = (amount: number) => {
      if (amount >= 10000000) return `${+(amount / 10000000).toFixed(2)} Cr`;
      if (amount >= 100000) return `${+(amount / 100000).toFixed(2)} Lacs`;
      return Math.round(amount).toLocaleString("en-IN", { maximumFractionDigits: 0 });
    };

    if (plan.cost) {
      if (currency === "INR" && plan.cost.INR) {
        return `₹${formatINR(plan.cost.INR.total)}`;
      } else if (currency === "USD" && plan.cost.USD) {
        return `$${Math.round(plan.cost.USD.total).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
      }
    }

    if (plan.basePriceUSD && currency !== "USD") {
      const convertedAmount = plan.basePriceUSD * 88; // INR conversion
      return `₹${formatINR(convertedAmount)}`;
    }

    return plan.price;
  }, [plan.price, plan.basePriceUSD, plan.cost, currency]);

  const cardClasses = ["pricing-card", isPopular && "pricing-card--popular", isEnterprise && "pricing-card--enterprise"]
    .filter(Boolean)
    .join(" ");

  const getButtonClass = () => {
    if (isCurrentPlan && !isOnTrial) return "pricing-card__button--current";
    if (isPopular) return "pricing-card__button--popular";
    if (isEnterprise) return "pricing-card__button--enterprise";
    return "";
  };

  const getButtonText = () => {
    if (isCurrentPlan && !isOnTrial) return "Renew Plan";
    if (isEnterprise) return "Book a demo";
    return "Get started";
  };

  const getDisplayName = (name: string) => {
    const nameMap: { [key: string]: string } = {
      starter: "Starter",
      growth: "Growth",
      professional: "Professional",
      enterprise: "Enterprise",
    };
    return nameMap[name.toLowerCase()] || name;
  };

  const getPlanIcon = (name: string) => {
    const iconProps = { size: 28, strokeWidth: 1.5 }; // Increased size slightly
    switch (name.toLowerCase()) {
      case "starter":
        return <Zap {...iconProps} />;
      case "growth":
        return <TrendingUp {...iconProps} />;
      case "professional":
        return <Handshake {...iconProps} />;
      case "enterprise":
        return <Building2 {...iconProps} />;
      default:
        return <Zap {...iconProps} />;
    }
  };

  // Truncate description logic
  const descriptionLimit = 70; // Adjust char limit as needed
  const isLongText = plan.description.length > descriptionLimit;
  const displayDescription =
    isLongText && !isDescriptionExpanded ? `${plan.description.slice(0, descriptionLimit)}... ` : plan.description;

  return (
    <div className={cardClasses}>
      {/* Current plan indicator */}
      {(shouldShowCurrentPlan || (isOnTrial && isCurrentPlan)) && (
        <CurrentPlan
          currentPlan={shouldShowCurrentPlan ? currentPlan : undefined}
          isOnTrial={isOnTrial && isCurrentPlan}
          expiryDate={expiryDate}
        />
      )}

      <div className="pricing-card__header">
        {/* Badge for popular plan - now inside header */}
        {isPopular && (
          <div className={`pricing-card__badge ${isEnterprise ? "pricing-card__badge--enterprise" : ""}`}>
            Most Popular
          </div>
        )}

        <div className={`pricing-card__icon pricing-card__icon--${plan.name.toLowerCase()}`}>
          {getPlanIcon(plan.name)}
        </div>
        <h3 className="pricing-card__name">{getDisplayName(plan.name)}</h3>
        <p className="pricing-card__description">
          {displayDescription}
          {isLongText && (
            <span className="pricing-card__see-more" onClick={() => setIsDescriptionExpanded((prev) => !prev)}>
              {isDescriptionExpanded ? "See less" : "See more"}
            </span>
          )}
        </p>

        <div className="pricing-card__price">
          <div className="pricing-card__price-container">
            <span className="pricing-card__price-amount">{displayPrice}</span>
            {plan.price !== "Custom" && plan.price !== "Get in touch" && (
              <span className="pricing-card__price-period">/{plan.period}</span>
            )}
          </div>

          {priceBreakdown && priceBreakdown.tax > 0 && (
            <div className="pricing-card__tax-info">
              <span className="pricing-card__base-price">
                Base: {priceBreakdown.symbol}
                {priceBreakdown.basePrice.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </span>
              <span className="pricing-card__tax">
                + Tax: {priceBreakdown.symbol}
                {priceBreakdown.tax.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </span>
            </div>
          )}
        </div>

        {/* Button moved to header */}
        <div className="pricing-card__action">
          <BuyPlanButton
            currency={currency}
            isOnTrial={isOnTrial}
            currentPlan={currentPlan ?? undefined}
            buttonText={getButtonText()}
            className={`pricing-card__button ${getButtonClass()}`}
            disabled={false}
            plan={plan.name}
          />
        </div>
      </div>

      <div className="pricing-card__features">
        {isEnterprise && <div className="pricing-card__contact-info">Custom pricing based on your needs</div>}
        {Object.entries(plan.features).map(([category, features]) => (
          <div key={category} className="pricing-card__feature-category">
            {Object.keys(plan.features).length > 1 && <h4 className="pricing-card__feature-title">{category}</h4>}
            <ul className="pricing-card__feature-list">
              {features.map((feature, index) => (
                <li key={index} className="pricing-card__feature-item">
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PricingCard;
