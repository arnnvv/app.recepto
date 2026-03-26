// import React, { useState } from "react";
import Styles from "./index.module.scss";
import BirdIcon from "@assets/animations/sleepy-bird.gif";
import CreditIcon from "@/app/assets/icons/new/credit-icon.svg";
import CustomSlider from "@components/CustomSlider";
// import Button from "@/app/components/Button";
import { useNavigate } from "react-router-dom";

type SmartListBuilderCardProps = {
  credit: number;
  maxCredit: number;
  per: string;
  onCreditChange: (value: number) => void;
};

const SmartListBuilderCard = ({ credit, maxCredit, per, onCreditChange }: SmartListBuilderCardProps) => {
  const navigate = useNavigate();

  const handleCreditChange = (value: number) => {
    onCreditChange(value);
  };

  const handleConfigureClick = () => {
    navigate("/dashboard/agent-scout");
  };

  return (
    <div className={Styles.smartListBuilderCard}>
      <div className={Styles.smartListBuilderCardIcon}>
        <img className={Styles.smartListBuilderCardIconImage} src={BirdIcon} alt="BirdIcon" />
      </div>
      <div className={Styles.smartListBuilderCardContent}>
        <div className={Styles.smartListBuilderCardContentTitle}>
          <div className={Styles.smartListBuilderCardContentTitleLeft}>
            <span className={Styles.smartListBuilderCardContentTitleText}>Scout </span>
            {/* <div className={Styles.smartListBuilderCardContentTitleBadges}>
              <span className={Styles.smartListBuilderCardContentTitleBadgesBadge}>AI</span>
              <div className={Styles.smartListBuilderCardContentTitleBadgesBadgeSeparator}></div>
              <span className={Styles.smartListBuilderCardContentTitleBadgesBadge}>Beta</span>
            </div> */}
            <div className={Styles.smartListBuilderCardContentTitleLeads}>
              <span className={Styles.smartListBuilderCardContentTitleLeadsText}>2x leads</span>
            </div>
          </div>
          <button onClick={handleConfigureClick} className={Styles.smartListBuilderCardContentConfigureButton}>
            Configure
          </button>
        </div>

        <div className={Styles.smartListBuilderCardContentDescription}>
          Auto-qualifies hot leads the moment they surface, campaigns them at half-price{" "}
        </div>
      </div>

      <div className={Styles.smartListBuilderCardCredit}>
        <div className={Styles.smartListBuilderCardCreditValue}>
          <div className={Styles.smartListBuilderCardCreditValueIcon}>
            <img className={Styles.smartListBuilderCardCreditValueIconImage} src={CreditIcon} alt="CreditCardIcon" />
            <span className={Styles.smartListBuilderCardCreditValueIconText}>{credit}</span>
          </div>
          <div className={Styles.smartListBuilderCardCreditValuePer}>
            <span>credits/{per}</span>
          </div>
        </div>
        <CustomSlider
          value={credit}
          onChange={handleCreditChange}
          variant="secondary"
          step={5}
          min={0}
          max={maxCredit}
        />
      </div>

      {/* Config moved to dedicated page */}
    </div>
  );
};

export default SmartListBuilderCard;
