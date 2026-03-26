import React from "react";
import { Search, X } from "lucide-react";
import styles from "./index.module.scss";
import { SearchableMultipleSelectProps } from "../types";

const SearchableMultipleSelect: React.FC<SearchableMultipleSelectProps> = ({
  value,
  onChange,
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Search...",
  filteredOptions,
}) => {
  const handleOptionChange = (optionValue: string) => {
    const newValue = value.includes(optionValue) ? value.filter((v) => v !== optionValue) : [...value, optionValue];
    onChange(newValue);
  };

  const handleSearchClear = () => {
    onSearchChange("");
  };

  return (
    <div className={styles.searchableSection}>
      <div className={styles.searchContainer}>
        <Search size={14} className={styles.searchIcon} />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className={styles.searchInput}
        />
        {searchTerm && (
          <button className={styles.clearSearch} onClick={handleSearchClear}>
            <X size={14} />
          </button>
        )}
      </div>
      <div className={styles.filterOptions}>
        {filteredOptions.map((option) => (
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
    </div>
  );
};

export default SearchableMultipleSelect;
