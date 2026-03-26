import React, { useState, useCallback, useRef, useEffect } from "react";
import Styles from "./index.module.scss";

export interface DropdownItem {
  label: string | React.ReactNode;
  value: string | number;
  icon?: React.ReactNode;
  disabled?: boolean;
  index: number;
  group?: string;
  destructive?: boolean;
}

export interface SidebarDropdownProps {
  trigger: string | React.ReactNode;
  items: DropdownItem[];
  width?: string;
  onSelect?: (item: DropdownItem) => void;
  scrollable?: boolean;
  className?: string;
  disabled?: boolean;
  position?: "default" | "upward-right";
}

export const SidebarDropdown: React.FC<SidebarDropdownProps> = ({
  trigger,
  items,
  width = "200px",
  onSelect = () => {},
  scrollable = false,
  className = "",
  disabled = false,
  position = "default",
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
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

  return (
    <div
      ref={dropdownRef}
      className={[Styles.dropdown, className].join(" ")}
      style={{ width }}
      data-testid="sidebar-dropdown-container"
    >
      <button
        type="button"
        onClick={handleTriggerClick}
        className={[Styles.dropdownTrigger, isOpen ? Styles.isOpen : "", disabled ? Styles.isDisabled : ""].join(" ")}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className={Styles.dropdownTriggerText}>{trigger}</span>
      </button>

      <div
        className={[
          Styles.dropdownMenu,
          isOpen ? Styles.isOpen : "",
          scrollable ? Styles.isScrollable : "",
          position === "upward-right" ? Styles.upwardRight : "",
        ].join(" ")}
        role="menu"
      >
        <div className={Styles.dropdownMenuContent}>
          {(() => {
            const groupedItems: { [key: string]: DropdownItem[] } = {};

            // Group items by their group property
            items.forEach((item) => {
              const group = item.group || "default";
              if (!groupedItems[group]) {
                groupedItems[group] = [];
              }
              groupedItems[group].push(item);
            });

            const groupOrder = ["settings", "preferences", "data", "help", "account", "default"];
            const orderedGroups = groupOrder.filter((group) => groupedItems[group]);

            return orderedGroups.map((groupName, groupIndex) => (
              <div key={groupName} role="group">
                {groupedItems[groupName].map((item, itemIndex) => (
                  <button
                    key={`${item.value}-${itemIndex}`}
                    onClick={() => handleSelect(item)}
                    className={[
                      Styles.dropdownItem,
                      item.disabled ? Styles.isDisabled : "",
                      item.destructive ? Styles.isDestructive : "",
                    ].join(" ")}
                    disabled={item.disabled}
                    role="menuitem"
                    tabIndex={isOpen ? 0 : -1}
                  >
                    <span className={Styles.dropdownItemLabel}>{item.label}</span>
                    {item.icon && <span className={Styles.dropdownItemIcon}>{item.icon}</span>}
                  </button>
                ))}
                {groupIndex < orderedGroups.length - 1 && <div className={Styles.dropdownSeparator} role="separator" />}
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
};

export default SidebarDropdown;
