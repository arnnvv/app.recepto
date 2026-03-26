import React from "react";
import { FilterOption } from "../types";
import styles from "./index.module.scss";

export interface SingleSelectProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  sectionId: string;
}

const SingleSelect: React.FC<SingleSelectProps> = ({ options, value, onChange, sectionId }) => {
  return (
    <div className={styles.filterOptions}>
      {options.map((option) => (
        <label key={option.value} className={styles.filterOption}>
          <input
            type="radio"
            name={sectionId}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            disabled={option.disabled}
          />
          <span
            className={styles.radioLabel}
            style={{
              backgroundColor: option.backgroundColor,
              borderColor: option.borderColor,
              color: option.textColor,
              border: `2px solid ${option.borderColor}`,
            }}
          >
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
};

export default SingleSelect;
