import React, { useState, useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { useDebounce } from "@app/hooks/debounce";
import Styles from "./index.module.scss";

interface UniboxSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  placeholder?: string;
  minWidth?: string | number;
}

const UniboxSearchBar: React.FC<UniboxSearchBarProps> = ({
  value,
  onChange,
  onSearch,
  placeholder = "Search names, emails, or phones...",
  minWidth = "250px",
}) => {
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastPropValueRef = useRef(value);

  // Debounced search trigger
  const debouncedSearch = useDebounce((query: string) => {
    if (query.trim()) {
      onSearch(query.trim());
    } else {
      onSearch("");
    }
  }, 800);

  // Sync local value with prop only when prop changes externally
  useEffect(() => {
    if (value !== lastPropValueRef.current) {
      // Prop changed externally (e.g., parent cleared search)
      setLocalValue(value);
      lastPropValueRef.current = value;
    }
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    lastPropValueRef.current = newValue;
    onChange(newValue); // Update parent immediately for controlled input
    debouncedSearch(newValue); // Trigger debounced search
  };

  const handleClear = () => {
    setLocalValue("");
    onChange("");
    onSearch("");
    inputRef.current?.focus();
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (localValue.trim()) {
        onSearch(localValue.trim());
      } else {
        onSearch("");
      }
    }
  };

  const minWidthValue = typeof minWidth === "number" ? `${minWidth}px` : minWidth;

  return (
    <div className={Styles.uniboxSearchBar} style={{ minWidth: minWidthValue }}>
      <button type="button" className={Styles.uniboxSearchBarIconButton} aria-label="Search">
        <Search size={16} color="#667085" />
      </button>
      <input
        ref={inputRef}
        type="text"
        name="search"
        className={Styles.uniboxSearchBarInput}
        placeholder={placeholder}
        value={localValue}
        onChange={handleChange}
        onKeyDown={handleKeyPress}
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          className={Styles.uniboxSearchBarClearButton}
          aria-label="Clear search"
        >
          <X size={14} color="#667085" strokeWidth={2} />
        </button>
      )}
    </div>
  );
};

export default UniboxSearchBar;
