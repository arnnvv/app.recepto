import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { useFetchOutreachConfigsQuery, OutreachConfig } from "@app/services/api/backend";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useAppSelector } from "@app/store";
import type { PremiumStatus } from "@app/hooks/use-linkedin-draft-configs";
import { mapOutreachConfigsToAccounts, useAutoSelectSenderAccount } from "@utils/services/outreach";
import Styles from "./index.module.scss";

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

function getAccountTypeLabel(premiumStatus: PremiumStatus | undefined): string {
  if (premiumStatus === "sales_navigator") return "Sales Navigator";
  if (premiumStatus === "premium") return "Premium";
  return "Free";
}

interface FromSenderSelectorProps {
  value: string | null;
  onChange: (outreachConfigId: string) => void;
  skip?: boolean;
  /** Optional externally filtered profiles list (used in method-scoped flows). */
  profilesOverride?: OutreachConfig[];
  /** Whether each outreach config's LinkedIn account is connected to the platform (Recepto). */
  platformConnectedByConfigId?: Record<string, boolean>;
  connectionStatusByConfigId?: Record<string, boolean>;
  /** Config ids for which get-user-connection failed; show "Couldn't verify" instead of "Not in prospect's 1st degree". */
  connectionCheckFailedByConfigId?: Record<string, boolean>;
  premiumStatusByConfigId?: Record<string, PremiumStatus | undefined>;
  connectionStatusLoading?: boolean;
  /** Email mode: per-config email addresses; only show configs with at least one email. */
  emailsByConfigId?: Record<string, string[]>;
  /** Selected from_email when config has multiple; used in email mode. */
  selectedFromEmail?: string | null;
  onFromEmailChange?: (email: string) => void;
}

const FromSenderSelector: React.FC<FromSenderSelectorProps> = ({
  value,
  onChange,
  skip = false,
  profilesOverride,
  platformConnectedByConfigId,
  connectionStatusByConfigId,
  connectionCheckFailedByConfigId,
  premiumStatusByConfigId,
  connectionStatusLoading = false,
  emailsByConfigId,
  selectedFromEmail = null,
  onFromEmailChange,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const activeCompany = useAppSelector(selectActiveCompany);
  const isEmailMode = emailsByConfigId != null;

  const { data: allProfiles = [], isLoading } = useFetchOutreachConfigsQuery(
    { companyId: activeCompany?.id },
    { skip: skip || !activeCompany?.id }
  );

  const profiles = React.useMemo(() => {
    const list = profilesOverride ?? allProfiles;
    return list.filter((p) => {
      if (isEmailMode) {
        return (
          (emailsByConfigId?.[p.id] && emailsByConfigId[p.id].length > 0) ||
          (p.unipile_email_count ?? 0) > 0 ||
          platformConnectedByConfigId?.[p.id] !== undefined
        );
      } else {
        return p.linkedin_connected !== undefined || platformConnectedByConfigId?.[p.id] !== undefined;
      }
    });
  }, [profilesOverride, allProfiles, isEmailMode, emailsByConfigId, platformConnectedByConfigId]);

  const selectedProfile = profiles.find((p) => p.id === value);
  const selectedEmails = value ? (emailsByConfigId?.[value] ?? []) : [];
  const hasMultipleEmails = selectedEmails.length > 1;
  const displayFromEmail =
    isEmailMode && selectedEmails.length > 0
      ? selectedFromEmail && selectedEmails.includes(selectedFromEmail)
        ? selectedFromEmail
        : selectedEmails[0]
      : null;

  const accounts = useMemo(() => {
    return mapOutreachConfigsToAccounts(
      profiles,
      isEmailMode ? (platformConnectedByConfigId ?? {}) : {},
      !isEmailMode ? (platformConnectedByConfigId ?? {}) : {},
      emailsByConfigId ?? {},
      isEmailMode
    );
  }, [profiles, platformConnectedByConfigId, emailsByConfigId, isEmailMode]);

  useAutoSelectSenderAccount({
    accounts,
    selectedAccountId: value,
    setSelectedAccountId: (id) => {
      if (id && id !== value) {
        onChange(id);
      }
    },
    isEmailMode,
    isLinkedInMode: !isEmailMode,
    connectionStatusByConfigId,
    connectionStatusLoading: isLoading || connectionStatusLoading,
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isDropdownOpen]);

  const handleSelect = (profile: OutreachConfig) => {
    onChange(profile.id);
    setIsDropdownOpen(false);
  };

  const rootClassName = Styles.fromSenderSelector;
  const triggerClassName = [
    Styles.fromSenderSelectorTrigger,
    isDropdownOpen ? Styles.fromSenderSelectorTriggerOpen : "",
  ]
    .filter(Boolean)
    .join(" ");
  const isTriggerDisabled = isLoading || connectionStatusLoading;

  return (
    <div className={rootClassName} ref={dropdownRef}>
      <span className={Styles.fromSenderSelectorLabel}>From:</span>
      <button
        type="button"
        className={triggerClassName}
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        disabled={isTriggerDisabled}
      >
        <span className={Styles.fromSenderSelectorAvatar}>
          {selectedProfile ? getInitials(selectedProfile.name) : "—"}
        </span>
        <span className={Styles.fromSenderSelectorNameWrap}>
          <span className={Styles.fromSenderSelectorName}>
            {connectionStatusLoading
              ? isEmailMode
                ? "Loading email accounts..."
                : "Checking if prospect is in your network..."
              : selectedProfile
                ? selectedProfile.name
                : isEmailMode
                  ? "Select email profile"
                  : "Select sender profile"}
          </span>
          {isEmailMode && displayFromEmail && !connectionStatusLoading && (
            <span className={Styles.fromSenderSelectorFromEmailTop}>{displayFromEmail}</span>
          )}
        </span>
        <ChevronDown size={16} className={Styles.fromSenderSelectorChevron} />
      </button>

      {isDropdownOpen && (
        <div className={Styles.fromSenderSelectorDropdown}>
          <div className={Styles.fromSenderSelectorDropdownList}>
            {profiles.length === 0 && !isLoading && (
              <div className={Styles.fromSenderSelectorDropdownEmpty}>
                {isEmailMode ? "No email profiles" : "No profiles found"}
              </div>
            )}
            {profiles.map((profile) => {
              const isSelected = value === profile.id;
              const fromHook = platformConnectedByConfigId?.[profile.id];
              const unipileEmailCount =
                isEmailMode && "unipile_email_count" in profile
                  ? (profile as OutreachConfig).unipile_email_count
                  : undefined;
              const fromProfileEmail = typeof unipileEmailCount === "number" ? unipileEmailCount > 0 : undefined;
              const fromProfileLinkedIn =
                !isEmailMode && "linkedin_connected" in profile
                  ? (profile as OutreachConfig).linkedin_connected === true
                  : undefined;
              const platformConnected = isEmailMode
                ? (fromHook ?? fromProfileEmail)
                : (fromHook ?? fromProfileLinkedIn);
              const connected = connectionStatusByConfigId?.[profile.id];
              const connectionFailed = connectionCheckFailedByConfigId?.[profile.id];
              const premiumStatus = premiumStatusByConfigId?.[profile.id];
              const optionClassName = [
                Styles.fromSenderSelectorOption,
                isSelected ? Styles.fromSenderSelectorOptionSelected : "",
              ]
                .filter(Boolean)
                .join(" ");
              const platformBadgeClassName = [
                Styles.fromSenderSelectorPlatformBadge,
                platformConnected === true ? Styles.fromSenderSelectorPlatformBadgeActive : "",
                platformConnected === false ? Styles.fromSenderSelectorPlatformBadgeInactive : "",
              ]
                .filter(Boolean)
                .join(" ");
              const connectionBadgeClassName = [
                Styles.fromSenderSelectorConnectionBadge,
                connected === true ? Styles.fromSenderSelectorConnectionBadgeConnected : "",
                connected === false && !connectionFailed ? Styles.fromSenderSelectorConnectionBadgeNotConnected : "",
                connectionFailed ? Styles.fromSenderSelectorConnectionBadgeUnknown : "",
              ]
                .filter(Boolean)
                .join(" ");
              const accountBadgeClassName = [
                Styles.fromSenderSelectorAccountBadge,
                premiumStatus === "sales_navigator" ? Styles.fromSenderSelectorAccountBadgeSalesNav : "",
                premiumStatus === "premium" ? Styles.fromSenderSelectorAccountBadgePremium : "",
                premiumStatus === "standard" || premiumStatus === undefined
                  ? Styles.fromSenderSelectorAccountBadgeFree
                  : "",
              ]
                .filter(Boolean)
                .join(" ");
              const profileEmails = emailsByConfigId?.[profile.id] ?? [];
              const emailCount = profileEmails.length;
              const singleEmail = emailCount === 1 ? profileEmails[0] : null;
              const showBadges =
                platformConnectedByConfigId != null ||
                connectionStatusByConfigId != null ||
                premiumStatusByConfigId != null ||
                emailsByConfigId != null;
              return (
                <button
                  key={profile.id}
                  type="button"
                  className={optionClassName}
                  onClick={() => handleSelect(profile)}
                >
                  <span className={Styles.fromSenderSelectorOptionAvatar}>{getInitials(profile.name)}</span>
                  <div className={Styles.fromSenderSelectorOptionContent}>
                    <span className={Styles.fromSenderSelectorOptionName}>{profile.name}</span>
                    {showBadges && (
                      <div className={Styles.fromSenderSelectorOptionBadges}>
                        {platformConnectedByConfigId != null && (
                          <span
                            className={platformBadgeClassName}
                            title={isEmailMode ? "Email connected to Recepto" : "LinkedIn connected to Recepto"}
                          >
                            <span
                              className={
                                platformConnected === true
                                  ? Styles.fromSenderSelectorPlatformDotActive
                                  : Styles.fromSenderSelectorPlatformDotInactive
                              }
                            />
                            {platformConnected === true ? "Active" : "Disconnected"}
                          </span>
                        )}
                        {emailsByConfigId != null && (emailCount > 0 || platformConnectedByConfigId == null) && (
                          <span className={Styles.fromSenderSelectorEmailCountBadge} title={singleEmail ?? undefined}>
                            {emailCount === 0
                              ? "Not connected"
                              : (singleEmail ?? `${emailCount} email${emailCount > 1 ? "s" : ""}`)}
                          </span>
                        )}
                        {premiumStatusByConfigId != null && (
                          <span className={accountBadgeClassName}>{getAccountTypeLabel(premiumStatus)}</span>
                        )}
                        {connectionStatusByConfigId != null && (
                          <span
                            className={connectionBadgeClassName}
                            title={
                              connectionFailed
                                ? "We couldn't verify if this prospect is in this profile's network"
                                : undefined
                            }
                          >
                            {connected === true
                              ? "Prospect's 1st degree"
                              : connectionFailed
                                ? "Couldn't verify degree of connection"
                                : "Not in prospect's 1st degree"}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isEmailMode && selectedProfile && selectedEmails.length > 0 && hasMultipleEmails && onFromEmailChange && (
        <div className={Styles.fromSenderSelectorFromEmailRow}>
          <span className={Styles.fromSenderSelectorFromEmailLabel}>From address:</span>
          <select
            className={Styles.fromSenderSelectorFromEmailSelect}
            value={selectedFromEmail ?? selectedEmails[0] ?? ""}
            onChange={(e) => onFromEmailChange(e.target.value)}
            aria-label="Select from email address"
          >
            {selectedEmails.map((email) => (
              <option key={email} value={email}>
                {email}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

export default FromSenderSelector;
