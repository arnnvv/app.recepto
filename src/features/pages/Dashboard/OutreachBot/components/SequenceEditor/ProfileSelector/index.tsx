import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Mail, Users } from "lucide-react";
import { Icon } from "@iconify/react";
import ContentShimmer from "@app/components/ContentShimmer";
import Styles from "./index.module.scss";
import { OutreachConfig, useFetchOutreachConfigAccountsQuery } from "@services/api/backend";

interface ProfileSelectorProps {
  profiles: OutreachConfig[];
  selectedProfileIds: string[];
  onSelectProfiles: (profileIds: string[]) => void;
  isLoading?: boolean;
}

// Separate component for each profile option to properly use hooks
interface ProfileOptionProps {
  profile: OutreachConfig;
  isSelected: boolean;
  onToggle: (profileId: string) => void;
  shouldFetchAccounts: boolean;
}

const ProfileOption: React.FC<ProfileOptionProps> = ({ profile, isSelected, onToggle, shouldFetchAccounts }) => {
  const { data: accounts } = useFetchOutreachConfigAccountsQuery(profile.id, {
    skip: !shouldFetchAccounts,
  });

  const emailCount = accounts?.emails?.length || 0;
  const linkedinCount = accounts?.linkedin_accounts?.length || 0;

  return (
    <button
      key={profile.id}
      className={`${Styles.profileOption} ${isSelected ? Styles.selected : ""}`}
      onClick={() => onToggle(profile.id)}
      type="button"
    >
      <div className={`${Styles.checkbox} ${isSelected ? Styles.checked : ""}`}>
        {isSelected && <Check size={12} />}
      </div>

      <div className={Styles.profileInfo}>
        <div className={Styles.profileHeader}>
          <div className={Styles.profileAvatar}>{profile.name.charAt(0).toUpperCase()}</div>
          <span className={Styles.profileName}>{profile.name}</span>
        </div>

        {/* Connected Accounts */}
        <div className={Styles.accountsRow}>
          {emailCount > 0 && (
            <div className={Styles.accountBadge}>
              <Mail size={12} />
              <span>
                {emailCount} email{emailCount > 1 ? "s" : ""}
              </span>
            </div>
          )}
          {linkedinCount > 0 && (
            <div className={Styles.accountBadge}>
              <Icon icon="mdi:linkedin" width={12} height={12} />
              <span>{linkedinCount} LinkedIn</span>
            </div>
          )}
          {emailCount === 0 && linkedinCount === 0 && (
            <div className={Styles.noAccountsBadge}>
              <span>No accounts connected</span>
            </div>
          )}
        </div>
      </div>
    </button>
  );
};

const ProfileSelector: React.FC<ProfileSelectorProps> = ({
  profiles,
  selectedProfileIds,
  onSelectProfiles,
  isLoading = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggleProfile = (profileId: string) => {
    if (selectedProfileIds.includes(profileId)) {
      onSelectProfiles(selectedProfileIds.filter((id) => id !== profileId));
    } else {
      onSelectProfiles([...selectedProfileIds, profileId]);
    }
  };

  const handleSelectAll = () => {
    if (selectedProfileIds.length === profiles.length) {
      onSelectProfiles([]);
    } else {
      onSelectProfiles(profiles.map((p) => p.id));
    }
  };

  // Get display text for selector button
  const getSelectorDisplayText = () => {
    if (selectedProfileIds.length === 0) {
      return <span className={Styles.placeholder}>Select sender profiles</span>;
    }

    if (selectedProfileIds.length === 1) {
      const profile = profiles.find((p) => p.id === selectedProfileIds[0]);
      if (profile) {
        return (
          <div className={Styles.selectedProfile}>
            <div className={Styles.profileAvatar}>{profile.name.charAt(0).toUpperCase()}</div>
            <span className={Styles.profileName}>{profile.name}</span>
          </div>
        );
      }
    }

    return (
      <div className={Styles.selectedMultiple}>
        <div className={Styles.avatarStack}>
          {selectedProfileIds.slice(0, 3).map((id, i) => {
            const profile = profiles.find((p) => p.id === id);
            return profile ? (
              <div
                key={id}
                className={Styles.stackedAvatar}
                style={{ zIndex: 3 - i, marginLeft: i > 0 ? "-8px" : "0" }}
              >
                {profile.name.charAt(0).toUpperCase()}
              </div>
            ) : null;
          })}
        </div>
        <span className={Styles.selectedCount}>{selectedProfileIds.length} profiles selected</span>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className={Styles.profileSelector}>
        <ContentShimmer variant="list" rows={4} ariaLabel="Loading profiles" />
      </div>
    );
  }

  return (
    <div className={Styles.profileSelector} ref={dropdownRef}>
      <div className={Styles.label}>
        <Users size={16} />
        <span>Sender Profiles</span>
      </div>

      <button
        className={`${Styles.selector} ${isOpen ? Styles.open : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        {getSelectorDisplayText()}
        <ChevronDown size={16} className={Styles.chevron} />
      </button>

      {isOpen && (
        <div className={Styles.dropdown}>
          {profiles.length === 0 ? (
            <div className={Styles.emptyState}>
              <Icon icon="mdi:account-plus-outline" width={24} height={24} />
              <p>No profiles found</p>
              <a href="/settings/outreach-accounts" className={Styles.createLink}>
                Create a profile
              </a>
            </div>
          ) : (
            <>
              {/* Select All Option */}
              <button className={Styles.selectAllOption} onClick={handleSelectAll} type="button">
                <div
                  className={`${Styles.checkbox} ${selectedProfileIds.length === profiles.length ? Styles.checked : ""}`}
                >
                  {selectedProfileIds.length === profiles.length && <Check size={12} />}
                </div>
                <span>Select All</span>
                <span className={Styles.selectAllCount}>({profiles.length})</span>
              </button>

              <div className={Styles.divider}></div>

              {/* Profile List */}
              <div className={Styles.profileList}>
                {profiles.map((profile) => (
                  <ProfileOption
                    key={profile.id}
                    profile={profile}
                    isSelected={selectedProfileIds.includes(profile.id)}
                    onToggle={handleToggleProfile}
                    shouldFetchAccounts={isOpen}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ProfileSelector;
