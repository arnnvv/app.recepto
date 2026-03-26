import React from "react";
import { X } from "lucide-react";
import { SelectedFilter } from "../types";
import styles from "./index.module.scss";

interface FilterTagProps {
  filter: SelectedFilter;
  onRemove: (filterType: string, filterValue: string) => void;
}

const FilterTag: React.FC<FilterTagProps> = ({ filter, onRemove }) => {
  return (
    <div className={styles.filterTag}>
      <span>{filter.displayLabel}</span>
      <button className={styles.removeTag} onClick={() => onRemove(filter.type, filter.value)}>
        <X size={12} />
      </button>
    </div>
  );
};

export default FilterTag;
