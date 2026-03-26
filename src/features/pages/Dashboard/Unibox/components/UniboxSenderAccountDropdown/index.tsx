import React, { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown, Search } from "lucide-react";
import { getPlayColorScheme } from "@utils/color-scheme";
import Avatar from "@components/Avatar";
import type { OutreachConfig } from "@app/services/api/backend";
import GmailIcon from "@assets/icons/new/gmail.svg";
import LinkedinIcon from "@assets/icons/linkedin-large.svg";
import Styles from "./index.module.scss";

interface UniboxSenderAccountDropdownProps {
  configs: OutreachConfig[];
  value: string | undefined;
  onChange: (configId: string | undefined) => void;
  className?: string;
}

const UniboxSenderAccountDropdown: React.FC<UniboxSenderAccountDropdownProps> = ({
  configs,
  value,
  onChange,
  className = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredConfigs = !searchQuery.trim()
    ? configs
    : configs.filter((c) => c.name?.toLowerCase().includes(searchQuery.toLowerCase()));

  const selectedConfig = value ? configs.find((c) => c.id === value) : null;

  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
      setIsOpen(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      setSearchQuery("");
      queueMicrotask(() => searchInputRef.current?.focus());
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, handleClickOutside]);

  const handleSelect = useCallback(
    (configId: string | undefined) => {
      onChange(configId);
      setIsOpen(false);
    },
    [onChange]
  );

  const rootClassName = [Styles.uniboxSenderAccountDropdown, className].filter(Boolean).join(" ");
  const triggerClassName = [Styles.trigger, isOpen ? Styles.triggerOpen : ""].filter(Boolean).join(" ");

  return (
    <div className={rootClassName} ref={dropdownRef} style={{ minWidth: "200px" }}>
      <button
        type="button"
        className={triggerClassName}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <div className={Styles.triggerContent}>
          {selectedConfig ? (
            <>
              <Avatar
                name={selectedConfig.name}
                size="sm"
                src={selectedConfig.linkedin_profile_picture_url_large ?? undefined}
                primaryColor={getPlayColorScheme(selectedConfig.name).primary}
              />
              <span className={Styles.triggerName}>{selectedConfig.name}</span>
            </>
          ) : (
            <>
              <span className={Styles.triggerAvatarAll}>All</span>
              <span className={Styles.triggerName}>All Sender Accounts</span>
            </>
          )}
        </div>
        <ChevronDown size={16} className={Styles.chevron} aria-hidden />
      </button>

      {isOpen && (
        <div className={Styles.dropdown} role="listbox">
          <div className={Styles.searchWrap}>
            <Search size={16} className={Styles.searchIcon} aria-hidden />
            <input
              ref={searchInputRef}
              type="text"
              className={Styles.searchInput}
              placeholder="Search sender account"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              aria-label="Search sender account"
            />
          </div>

          <div className={Styles.list}>
            <button
              type="button"
              className={[Styles.option, !value ? Styles.optionSelected : ""].filter(Boolean).join(" ")}
              onClick={() => handleSelect(undefined)}
              role="option"
              aria-selected={!value}
            >
              <span className={Styles.optionAvatar} data-variant="all">
                All
              </span>
              <span className={Styles.optionName}>All Sender Accounts</span>
            </button>

            {filteredConfigs.length === 0 && searchQuery.trim() ? (
              <div className={Styles.empty}>No sender accounts match your search</div>
            ) : (
              filteredConfigs.map((config) => {
                const isSelected = value === config.id;
                const colorScheme = getPlayColorScheme(config.name);
                const hasEmail = (config.unipile_email_count ?? 0) > 0;
                const hasLinkedIn = config.linkedin_connected === true;

                return (
                  <button
                    key={config.id}
                    type="button"
                    className={[Styles.option, isSelected ? Styles.optionSelected : ""].filter(Boolean).join(" ")}
                    onClick={() => handleSelect(config.id)}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <Avatar
                      name={config.name}
                      size="sm"
                      src={config.linkedin_profile_picture_url_large ?? undefined}
                      primaryColor={colorScheme.primary}
                      className={Styles.optionAvatar}
                    />
                    <span className={Styles.optionName}>{config.name}</span>
                    <div className={Styles.optionIcons}>
                      {hasEmail && (
                        <img src={GmailIcon} alt="Email" className={Styles.platformIcon} width={16} height={16} />
                      )}
                      {hasLinkedIn && (
                        <img src={LinkedinIcon} alt="LinkedIn" className={Styles.platformIcon} width={16} height={16} />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default UniboxSenderAccountDropdown;
