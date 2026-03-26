import React, { useState } from "react";
import { Mail, Phone, ChevronDown, ChevronUp, Info, Sparkles } from "lucide-react";
import "./index.scss";
import receptoCoinIcon from "@assets/icons/recepto-coin.svg";

const CreditsInfo: React.FC = () => {
  const [showDetailedPricing, setShowDetailedPricing] = useState(false);

  return (
    <div className="credits-info">
      {/* Compact Header */}
      <div className="credits-info-header">
        <div className="credits-info-header-content">
          <div className="credits-info-header-icon">
            <img src={receptoCoinIcon} alt="Credits" />
          </div>
          <div className="credits-info-header-text">
            <h3 className="credits-info-header-title">When do I use credits?</h3>
            <p className="credits-info-header-subtitle">
              Lead generation & email outreach are free. Credits are only used for enrichment.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Info Cards */}
      <div className="credits-info-cards">
        <div className="credits-info-card">
          <div className="credits-info-card-icon">
            <Mail size={18} />
          </div>
          <div className="credits-info-card-content">
            <div className="credits-info-card-title">Email & Social</div>
            <div className="credits-info-card-price">2-10 credits</div>
            <div className="credits-info-card-desc">Verified emails, LinkedIn, social handles</div>
          </div>
        </div>

        <div className="credits-info-card">
          <div className="credits-info-card-icon">
            <Phone size={18} />
          </div>
          <div className="credits-info-card-content">
            <div className="credits-info-card-title">Phone Numbers</div>
            <div className="credits-info-card-price">1 credit</div>
            <div className="credits-info-card-desc">Direct phone numbers when available</div>
          </div>
        </div>
      </div>

      {/* AI Savings Banner */}
      <div className="credits-info-ai-banner">
        <div className="credits-info-ai-icon">
          <Sparkles size={18} />
        </div>
        <div className="credits-info-ai-text">
          <strong>Scout AI saves 50%</strong> on credits when automatically finding leads
        </div>
      </div>

      {/* Detailed Pricing Toggle */}
      <div className="credits-info-toggle">
        <button className="credits-info-toggle-btn" onClick={() => setShowDetailedPricing(!showDetailedPricing)}>
          <span>View detailed pricing</span>
          {showDetailedPricing ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {showDetailedPricing && (
          <div className="credits-info-detailed">
            <div className="credits-info-detailed-grid">
              {/* Manual Pricing */}
              <div className="credits-info-detailed-section">
                <h5 className="credits-info-detailed-title">Manual Addition</h5>
                <div className="credits-info-pricing-table">
                  <div className="credits-info-table-header">
                    <span>Lead Score</span>
                    <span>Credits</span>
                  </div>
                  <div className="credits-info-table-row">
                    <span>&lt; 50</span>
                    <span>2</span>
                  </div>
                  <div className="credits-info-table-row">
                    <span>50-70</span>
                    <span>6</span>
                  </div>
                  <div className="credits-info-table-row">
                    <span>70+</span>
                    <span>10</span>
                  </div>
                </div>
                <div className="credits-info-phone-note">
                  <Phone size={14} />
                  <span>Phone: 1 credit (on-demand)</span>
                </div>
              </div>

              {/* AI Pricing */}
              <div className="credits-info-detailed-section credits-info-detailed-section--ai">
                <h5 className="credits-info-detailed-title">
                  Scout AI <span className="credits-info-ai-badge">50% off</span>
                </h5>
                <div className="credits-info-pricing-table">
                  <div className="credits-info-table-header credits-info-table-header--ai">
                    <span>Lead Score</span>
                    <span>Credits</span>
                  </div>
                  <div className="credits-info-table-row credits-info-table-row--ai">
                    <span>&lt; 50</span>
                    <span>1</span>
                  </div>
                  <div className="credits-info-table-row credits-info-table-row--ai">
                    <span>50-70</span>
                    <span>3</span>
                  </div>
                  <div className="credits-info-table-row credits-info-table-row--ai">
                    <span>70+</span>
                    <span>5</span>
                  </div>
                </div>
                <div className="credits-info-phone-note credits-info-phone-note--ai">
                  <Phone size={14} />
                  <span>Phone: 1 credit (on-demand)</span>
                </div>
              </div>
            </div>

            <div className="credits-info-tip">
              <Info size={16} />
              <span>
                <strong>Pro tip:</strong> Set Scout's budget to 0 credits to manually control all lead additions
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreditsInfo;
