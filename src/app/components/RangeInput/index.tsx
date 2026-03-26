import React from "react";
import Styles from "./index.module.scss";

interface RangeInputProps {
  minValue: string;
  maxValue: string;
  onMinChange: (value: string) => void;
  onMaxChange: (value: string) => void;
  minPlaceholder?: string;
  maxPlaceholder?: string;
  label?: string;
  unit?: string;
  type?: "number" | "text";
  className?: string;
}

const RangeInput: React.FC<RangeInputProps> = ({
  minValue,
  maxValue,
  onMinChange,
  onMaxChange,
  minPlaceholder = "Min",
  maxPlaceholder = "Max",
  label,
  unit,
  type = "number",
  className = "",
}) => {
  const handleWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.currentTarget.blur();
  };

  return (
    <div className={`${Styles.rangeInput} ${className}`}>
      {label && <label className={Styles.rangeInputLabel}>{label}</label>}

      <div className={Styles.rangeInputRow}>
        <input
          className={Styles.rangeInputField}
          type={type}
          placeholder={minPlaceholder}
          value={minValue}
          onChange={(e) => onMinChange(e.target.value)}
          onWheel={handleWheel}
        />
        <span className={Styles.rangeInputDash}>—</span>
        <input
          className={Styles.rangeInputField}
          type={type}
          placeholder={maxPlaceholder}
          value={maxValue}
          onChange={(e) => onMaxChange(e.target.value)}
          onWheel={handleWheel}
        />
        {unit && <span className={Styles.rangeInputUnit}>{unit}</span>}
      </div>
    </div>
  );
};

export default RangeInput;
