import React from "react";
import { Plus, ArrowRight, Zap } from "lucide-react";
import "./index.scss";
import receptoCoinIcon from "@assets/icons/recepto-coin.svg";
import { useNavigate } from "react-router-dom";

interface CreditsAddonCardProps {
  currentCredits?: number;
  lowCreditsThreshold?: number;
  onNavigateToCredits?: () => void;
  className?: string;
  variant?: "compact" | "standard" | "prominent";
}

const CreditsAddonCard: React.FC<CreditsAddonCardProps> = ({
  currentCredits = 0,
  lowCreditsThreshold = 50,
  onNavigateToCredits,
  className = "",
  variant = "standard",
}) => {
  const isLowCredits = currentCredits <= lowCreditsThreshold;
  const navigate = useNavigate();

  const handleNavigateToCredits = () => {
    if (onNavigateToCredits) {
      onNavigateToCredits();
    } else {
      // Default navigation - replace with your routing logic
      navigate("/dashboard/purchase-credits");
    }
  };

  const getVariantContent = () => {
    switch (variant) {
      case "compact":
        return (
          <div className="credits-addon-card-compact-content">
            <div className="credits-addon-card-compact-info">
              <span className="credits-addon-card-credits-count">{currentCredits}</span>
              <span className="credits-addon-card-credits-label">credits</span>
            </div>
            <button className="credits-addon-card-compact-button" onClick={handleNavigateToCredits}>
              <Plus size={16} />
            </button>
          </div>
        );

      case "prominent":
        return (
          <div className="credits-addon-card-prominent-content">
            <div className="credits-addon-card-prominent-header">
              <div className="credits-addon-card-icon-large">
                <img src={receptoCoinIcon} alt="Credits" className="credits-addon-card-icon-image" />
              </div>
              <div className="credits-addon-card-prominent-text">
                <h3 className="credits-addon-card-prominent-title">
                  {isLowCredits ? "Running Low on Credits?" : "Need More Credits?"}
                </h3>
                <p className="credits-addon-card-prominent-subtitle">
                  {isLowCredits
                    ? `Only ${currentCredits} credits remaining. Top up to continue enriching leads.`
                    : `You have ${currentCredits} credits. Get more to scale your lead enrichment.`}
                </p>
              </div>
            </div>
            <button className="credits-addon-card-prominent-button" onClick={handleNavigateToCredits}>
              <span>Buy Add-On Credits</span>
              <ArrowRight size={20} />
            </button>
          </div>
        );

      default: // standard
        return (
          <div className="credits-addon-card-standard-content">
            <div className="credits-addon-card-header">
              <div className="credits-addon-card-icon">
                <img src={receptoCoinIcon} alt="Credits" className="credits-addon-card-icon-image" />
              </div>
              <div className="credits-addon-card-info">
                <div className="credits-addon-card-balance">
                  <span className="credits-addon-card-credits-count">{currentCredits}</span>
                  <span className="credits-addon-card-credits-label">Credits Available</span>
                </div>
                {isLowCredits && (
                  <div className="credits-addon-card-warning">
                    <Zap size={14} />
                    <span>Running low</span>
                  </div>
                )}
              </div>
            </div>
            <button className="credits-addon-card-button" onClick={handleNavigateToCredits}>
              <Plus size={16} />
              <span>Add Credits</span>
            </button>
          </div>
        );
    }
  };

  return (
    <div
      className={`credits-addon-card credits-addon-card--${variant} ${isLowCredits ? "credits-addon-card--low" : ""} ${className}`}
    >
      {getVariantContent()}
    </div>
  );
};

export default CreditsAddonCard;
