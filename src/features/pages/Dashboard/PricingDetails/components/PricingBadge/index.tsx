import React from "react";
import "./index.scss";

interface PricingBadgeProps {
  text: string;
  type?: "current" | "trial";
}

const PricingBadge: React.FC<PricingBadgeProps> = ({ text, type }) => {
  return <div className={`pricing-badge pricing-badge--${type}`}>{text}</div>;
};

export default PricingBadge;
