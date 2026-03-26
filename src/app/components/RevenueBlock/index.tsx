import React from "react";
import RangeInput from "../RangeInput";
import Styles from "./index.module.scss";

interface RevenueBlockProps {
  minRevenue: string;
  onMinRevenueChange: (value: string) => void;
  maxRevenue: string;
  onMaxRevenueChange: (value: string) => void;
}

const RevenueBlock: React.FC<RevenueBlockProps> = ({
  minRevenue,
  onMinRevenueChange,
  maxRevenue,
  onMaxRevenueChange,
}) => {
  return (
    <div className={Styles.revenueBlock}>
      <div className={Styles.revenueBlockHeader}>
        <div className={Styles.revenueBlockTitle}>Revenue</div>
      </div>

      <div className={Styles.revenueBlockContent}>
        <RangeInput
          minValue={minRevenue}
          onMinChange={onMinRevenueChange}
          maxValue={maxRevenue}
          onMaxChange={onMaxRevenueChange}
          minPlaceholder="Min revenue"
          maxPlaceholder="Max revenue"
          unit="USD"
        />
      </div>
    </div>
  );
};

export default RevenueBlock;
