import React, { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import Styles from "./index.module.scss";

export interface DropdownItem {
  label: string | React.ReactNode;
  value: string | number;
  icon?: React.ReactNode;
  disabled?: boolean;
  index: number;
  group?: string;
  destructive?: boolean;
  searchText?: string;
}

export interface DropdownProps {
  trigger: string | React.ReactNode;
  items: DropdownItem[];
  width?: string;
  onSelect?: (item: DropdownItem) => void;
  scrollable?: boolean;
  className?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  menuMaxHeight?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  trigger,
  items,
  width = "200px",
  onSelect = () => {},
  scrollable = false,
  className = "",
  disabled = false,
  searchable = false,
  searchPlaceholder = "Search",
  menuMaxHeight = "320px",
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
      setIsOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [handleClickOutside]);

  useEffect(() => {
    if (!isOpen && searchQuery) {
      setSearchQuery("");
    }
  }, [isOpen, searchQuery]);

  const handleSelect = useCallback(
    (item: DropdownItem) => {
      if (!item.disabled) {
        onSelect(item);
        setIsOpen(false);
      }
    },
    [onSelect]
  );

  const handleTriggerClick = useCallback(() => {
    if (!disabled) {
      setIsOpen((prev) => !prev);
    }
  }, [disabled]);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!normalizedSearchQuery) {
      return items;
    }

    return items.filter((item) => {
      const textSource =
        item.searchText ??
        (typeof item.label === "string" ? item.label : "") ??
        (typeof item.value === "string" ? item.value : "");

      return textSource.toLowerCase().includes(normalizedSearchQuery);
    });
  }, [items, normalizedSearchQuery]);

  const dropdownClassName = [Styles.dropdown, className].join(" ");
  const dropdownTriggerClassName = [
    Styles.dropdownTrigger,
    isOpen ? Styles.isOpen : "",
    disabled ? Styles.isDisabled : "",
  ].join(" ");
  const dropdownChevronClassName = [Styles.dropdownChevron, isOpen ? Styles.isOpen : ""].join(" ");
  const dropdownMenuClassName = [
    Styles.dropdownMenu,
    isOpen ? Styles.isOpen : "",
    scrollable ? Styles.isScrollable : "",
    searchable ? Styles.isSearchable : "",
  ].join(" ");
  const hasSearchResults = filteredItems.length > 0;

  return (
    <div ref={dropdownRef} className={dropdownClassName} style={{ width }} data-testid="dropdown-container">
      <button
        type="button"
        onClick={handleTriggerClick}
        className={dropdownTriggerClassName}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className={Styles.dropdownTriggerText}>{trigger}</span>
        <ChevronDown className={dropdownChevronClassName} aria-hidden="true" />
      </button>

      <div className={dropdownMenuClassName} role="menu">
        {searchable ? (
          <div className={Styles.dropdownSearch}>
            <Search className={Styles.dropdownSearchIcon} size={16} aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className={Styles.dropdownSearchInput}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
            {searchQuery ? (
              <button
                type="button"
                className={Styles.dropdownSearchClear}
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
        <div className={Styles.dropdownMenuContent} style={{ maxHeight: menuMaxHeight }}>
          {hasSearchResults ? (
            filteredItems.map((item, index) => {
              const dropdownItemClassName = [Styles.dropdownItem, item.disabled ? Styles.isDisabled : ""].join(" ");

              return (
                <button
                  key={`${item.value}-${index}`}
                  onClick={() => handleSelect(item)}
                  className={dropdownItemClassName}
                  disabled={item.disabled}
                  role="menuitem"
                  tabIndex={isOpen ? 0 : -1}
                >
                  {item.icon && <span className={Styles.dropdownItemIcon}>{item.icon}</span>}
                  <span className={Styles.dropdownItemLabel}>{item.label}</span>
                </button>
              );
            })
          ) : (
            <div className={Styles.dropdownEmptyState} role="status">
              No organizations found
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dropdown;
