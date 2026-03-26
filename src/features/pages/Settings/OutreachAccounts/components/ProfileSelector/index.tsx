import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Plus } from "lucide-react";
import {
  useFetchOutreachConfigsQuery,
  useCreateOutreachConfigMutation,
  OutreachConfig,
} from "@app/services/api/backend";
import Styles from "./index.module.scss";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useAppSelector } from "@app/store";
import { getErrorMessage } from "@utils/error";

interface ProfileSelectorProps {
  value: string | null;
  onChange: (outreachConfigId: string) => void;
  error?: string;
  skip?: boolean;
  hideLabel?: boolean;
}

const ProfileSelector: React.FC<ProfileSelectorProps> = ({
  value,
  onChange,
  error,
  skip = false,
  hideLabel = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: profiles = [], isLoading } = useFetchOutreachConfigsQuery(
    { companyId: activeCompany?.id },
    {
      skip: skip || !activeCompany?.id,
    }
  );
  const [createOutreachConfig, { isLoading: isCreating }] = useCreateOutreachConfigMutation();

  const selectedProfile = profiles.find((p) => p.id === value);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
        setIsCreatingNew(false);
        setNewProfileName("");
        setCreateError(null);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  // Focus input when creating new profile
  useEffect(() => {
    if (isCreatingNew && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreatingNew]);

  const handleSelectProfile = (profile: OutreachConfig) => {
    onChange(profile.id);
    setIsDropdownOpen(false);
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!newProfileName.trim()) {
      setCreateError("Profile name is required");
      return;
    }

    try {
      const newProfile = await createOutreachConfig({
        name: newProfileName.trim(),
        companyId: activeCompany?.id,
      }).unwrap();
      onChange(newProfile.id);
      setIsCreatingNew(false);
      setNewProfileName("");
      setCreateError(null);
      setIsDropdownOpen(false);
    } catch (err: unknown) {
      setCreateError(getErrorMessage(err) ?? "Failed to create profile. Please try again.");
    }
  };

  return (
    <div className={Styles.profileSelector} ref={dropdownRef}>
      <div className={Styles.profileSelectorGroup}>
        {!hideLabel && (
          <label className={Styles.profileSelectorLabel}>
            Outreach Profile <span className={Styles.required}>*</span>
          </label>
        )}
        <button
          type="button"
          className={`${Styles.profileSelectorButton} ${error ? Styles.profileSelectorButtonError : ""}`}
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          disabled={isLoading}
        >
          <span className={Styles.profileSelectorButtonText}>
            {selectedProfile ? selectedProfile.name : "Select a profile"}
          </span>
          <ChevronDown
            size={18}
            className={`${Styles.profileSelectorButtonIcon} ${isDropdownOpen ? Styles.profileSelectorButtonIconOpen : ""}`}
          />
        </button>
        {error && <span className={Styles.profileSelectorError}>{error}</span>}
      </div>

      {isDropdownOpen && (
        <div className={Styles.profileSelectorDropdown}>
          {!isCreatingNew ? (
            <>
              <div className={Styles.profileSelectorDropdownList}>
                {profiles.length === 0 && !isLoading && (
                  <div className={Styles.profileSelectorDropdownEmpty}>No profiles found</div>
                )}
                {profiles.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    className={`${Styles.profileSelectorDropdownOption} ${value === profile.id ? Styles.profileSelectorDropdownOptionSelected : ""}`}
                    onClick={() => handleSelectProfile(profile)}
                  >
                    {profile.name}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={Styles.profileSelectorDropdownCreate}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCreatingNew(true);
                }}
              >
                <Plus size={16} />
                Create New Profile
              </button>
            </>
          ) : (
            <form className={Styles.profileSelectorCreateForm} onSubmit={handleCreateNew}>
              <div className={Styles.profileSelectorCreateFormGroup}>
                <input
                  ref={inputRef}
                  type="text"
                  className={Styles.profileSelectorCreateFormInput}
                  placeholder="Enter profile name"
                  value={newProfileName}
                  onChange={(e) => {
                    setNewProfileName(e.target.value);
                    setCreateError(null);
                  }}
                  disabled={isCreating}
                />
                {createError && <span className={Styles.profileSelectorCreateFormError}>{createError}</span>}
              </div>
              <div className={Styles.profileSelectorCreateFormActions}>
                <button
                  type="button"
                  className={Styles.profileSelectorCreateFormCancel}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsCreatingNew(false);
                    setNewProfileName("");
                    setCreateError(null);
                  }}
                  disabled={isCreating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={Styles.profileSelectorCreateFormSubmit}
                  disabled={isCreating || !newProfileName.trim()}
                >
                  {isCreating ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default ProfileSelector;
