import React from "react";
import RangeInput from "../RangeInput";
import Styles from "./index.module.scss";

interface CompanySizeBlockProps {
  minEmployees: string;
  onMinEmployeesChange: (value: string) => void;
  maxEmployees: string;
  onMaxEmployeesChange: (value: string) => void;
}

const CompanySizeBlock: React.FC<CompanySizeBlockProps> = ({
  minEmployees,
  onMinEmployeesChange,
  maxEmployees,
  onMaxEmployeesChange,
}) => {
  return (
    <div className={Styles.companySizeBlock}>
      <div className={Styles.companySizeBlockHeader}>
        <div className={Styles.companySizeBlockTitle}>Company Size</div>
      </div>

      <div className={Styles.companySizeBlockContent}>
        <RangeInput
          minValue={minEmployees}
          onMinChange={onMinEmployeesChange}
          maxValue={maxEmployees}
          onMaxChange={onMaxEmployeesChange}
          minPlaceholder="Min employees"
          maxPlaceholder="Max employees"
          unit="employees"
        />
      </div>
    </div>
  );
};

export default CompanySizeBlock;
