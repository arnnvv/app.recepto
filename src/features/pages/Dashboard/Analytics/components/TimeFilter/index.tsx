import React, { useState, useRef, useEffect } from "react";
import "./index.scss";

interface TimeOption {
  value: string;
  label: string;
}

interface TimeFilterProps {
  selectedPeriod?: string;
  className?: string;
  onChange?: (period: string) => void;
  timeOptions?: TimeOption[]; // New prop to control available options
}

const TimeFilter: React.FC<TimeFilterProps> = ({
  selectedPeriod = "Weekly",
  className = "",
  onChange,
  timeOptions, // Custom time options prop
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState(selectedPeriod);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Default time options if none provided
  const defaultTimeOptions: TimeOption[] = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "quarterly", label: "Quarterly" },
    { value: "yearly", label: "Yearly" },
  ];

  // Use provided timeOptions or fall back to defaults
  const availableOptions = timeOptions || defaultTimeOptions;

  // TODO(aryan-dhankani): Use effect to close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option: TimeOption) => {
    setSelected(option.label);
    setIsOpen(false);
    onChange?.(option.value);
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className={`time-filter-container ${className}`} ref={dropdownRef}>
      <div className={`time-filter-dropdown ${isOpen ? "open" : ""}`} onClick={toggleDropdown}>
        <span>{selected}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`chevron ${isOpen ? "rotated" : ""}`}>
          <path
            d="M3 4.5L6 7.5L9 4.5"
            stroke="#6B7280"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {isOpen && (
        <div className="time-filter-menu">
          {availableOptions.map((option) => (
            <button
              key={option.value}
              className={`time-filter-option ${selected === option.label ? "active" : ""}`}
              onClick={() => handleSelect(option)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default TimeFilter;
