import React from "react";
import { MessageCircle } from "lucide-react";

interface PricingFooterProps {
  onContactSales?: () => void;
  variant?: "default" | "inline";
  showIcon?: boolean;
  supportText?: string;
  ctaText?: string;
  buttonText?: string;
}

const PricingDetailsFooter: React.FC<PricingFooterProps> = ({
  onContactSales,
  variant = "default",
  showIcon = true,
  supportText = "All plans include 24/7 support and a 14-day free trial",
  ctaText = "Need a custom solution?",
  buttonText = "Contact our sales team",
}) => {
  const handleContactSales = () => {
    if (onContactSales) {
      onContactSales();
    } else {
      // Default action - open email or navigate to contact page
      const subject = encodeURIComponent("Custom Solution Inquiry");
      const body = encodeURIComponent(`Hi Recepto Team,

I'm interested in discussing a custom solution for my organization.

Could you please reach out to discuss:
- Custom pricing options
- Enterprise features
- Implementation timeline
- Support requirements

Looking forward to hearing from you.

Best regards`);

      window.open(`mailto:sales@recepto.ai?subject=${subject}&body=${body}`, "_blank");
    }
  };

  return (
    <div className={`pricing-details-footer ${variant === "inline" ? "pricing-details-footer--inline" : ""}`}>
      <p className="pricing-details-footer-support-text">{supportText}</p>

      <div className="pricing-details-footer-cta-wrapper">
        <span className="pricing-details-footer-cta-text">{ctaText}</span>

        <button onClick={handleContactSales} className="pricing-details-footer-contact">
          {showIcon && <MessageCircle size={16} className="pricing-details-footer-contact-icon" />}
          {buttonText}
        </button>
      </div>
    </div>
  );
};

export default PricingDetailsFooter;
