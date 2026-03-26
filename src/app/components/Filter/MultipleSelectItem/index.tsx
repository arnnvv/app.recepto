import React from "react";
import styles from "./index.module.scss";
import { MultipleSelectProps } from "../types";

const MultipleSelect: React.FC<MultipleSelectProps> = ({ options, value, onChange }) => {
  const handleOptionChange = (optionValue: string) => {
    const newValue = value.includes(optionValue) ? value.filter((v) => v !== optionValue) : [...value, optionValue];
    onChange(newValue);
  };

  return (
    <div className={styles.filterOptions}>
      {options.map((option) => (
        <label key={option.value} className={styles.filterOption}>
          <input
            className={styles.filterOptionCheckbox}
            type="checkbox"
            checked={value.includes(option.value)}
            onChange={() => handleOptionChange(option.value)}
            disabled={option.disabled}
          />
          <span className={styles.checkboxLabel}>{option.label}</span>
        </label>
      ))}
    </div>
  );
};

export default MultipleSelect;
