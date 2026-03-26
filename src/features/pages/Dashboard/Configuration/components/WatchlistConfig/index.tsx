import { useState, useRef } from "react";
import { ICPProfile } from "@app/types";
import { linkedInCSVToJSON } from "@utils/data-utils/csv-to-json";
import { extractLinkedInUsername } from "@utils/data-utils/leads";
import { showToast } from "@components/CustomToast";
import useClickOutside from "@hooks/use-click-outside";
import LoadingIcons from "react-loading-icons";
import { CloudUpload } from "lucide-react";
import BiPeopleIcon from "@assets/icons/new/bi-people-gray.svg";
import ImportIcon from "@assets/icons/new/import.svg";
import DeleteIcon from "@assets/icons/new/delete.svg";
import ErrorIcon from "@assets/icons/new/error.svg";
import EmptyImage from "@assets/images/Empty-file.svg";
import ProfileCard from "./components/ProfileCard";
import ProfileCardShimmer from "./components/ProfileCard/ProfileCardShimmer";
import PeopleLimitCard from "./components/PeopleLimitCard";
import styles from "./index.module.scss";
import WatchlistIcon from "@assets/icons/config/watchlist.png";

type WatchlistConfigProps = {
  linkedinProfiles: ICPProfile[];
  setLinkedinProfiles: (profiles: ICPProfile[]) => void;
  currentProfile: number;
  totalProfiles: number;
  setCurrentProfile: (count: number) => void;
  isLoading?: boolean;
  onSave?: () => void;
  isSaving?: boolean;
  showSuccess?: boolean;
  isDataModified?: boolean;
};

const WatchlistConfig = ({
  linkedinProfiles,
  setLinkedinProfiles,
  currentProfile,
  totalProfiles,
  setCurrentProfile,
  isLoading = false,
  onSave,
  isSaving = false,
  showSuccess = false,
  isDataModified = false,
}: WatchlistConfigProps) => {
  const [showMenu, setShowMenu] = useState(false);
  const [wrongLinkedinFormat, setWrongLinkedinFormat] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const linkedinProfileInputRef = useRef<HTMLInputElement>(null);

  useClickOutside(() => {
    setShowMenu(false);
  }, dropdownRef);

  const setActiveProfiles = (data: ICPProfile[], remainingProfiles: number): ICPProfile[] => {
    return data.map((profile, index) => ({
      ...profile,
      is_active: index < remainingProfiles,
    }));
  };

  const handleImportCSV = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      try {
        const data = await linkedInCSVToJSON(fileInputRef.current?.files?.[0] as File);

        const remainingProfiles = totalProfiles > currentProfile ? totalProfiles - currentProfile : 0;

        const newProfiles = setActiveProfiles(data, remainingProfiles);
        setLinkedinProfiles([...linkedinProfiles, ...newProfiles]);

        const activeProfiles = linkedinProfiles.filter((profile) => profile.is_active).length;
        setCurrentProfile(Math.min(activeProfiles + remainingProfiles, totalProfiles));

        const limitExceeded = remainingProfiles <= 0;
        if (limitExceeded) {
          showToast.error("Your plan allows no contacts as the limit exceeded", "Contact limit exceeded", {
            position: "top-right",
          });
        }

        if (data.length > remainingProfiles) {
          showToast.warning(
            `Imported ${remainingProfiles} new contacts successfully. Upgrade for more`,
            "Contact limit reached",
            { position: "top-right" }
          );
        } else {
          showToast.success("CSV imported successfully", "Success", {
            position: "top-right",
          });
        }
      } catch (_error) {
        showToast.error("Only LinkedIn connection export CSV is supported", "Format not supported", {
          duration: 8000,
          position: "top-right",
        });
      }
    }
  };

  const extractLinkedInUrls = (text: string): string[] => {
    if (!text || typeof text !== "string") return [];

    // Split by commas, newlines, or spaces and filter out empty strings
    const items = text
      .split(/[,\n\r\t]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    const linkedInUrls: string[] = [];

    for (const item of items) {
      // Check if the item is a valid LinkedIn URL
      const linkedinUsername = extractLinkedInUsername(item);
      if (linkedinUsername) {
        // Normalize the URL to ensure it's a full LinkedIn URL
        let normalizedUrl = item.trim();
        if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
          normalizedUrl = `https://www.linkedin.com/in/${linkedinUsername}`;
        } else if (normalizedUrl.includes("linkedin.com")) {
          // Ensure it's a valid LinkedIn URL format
          normalizedUrl = normalizedUrl.split("?")[0]; // Remove query parameters
        }
        linkedInUrls.push(normalizedUrl);
      }
    }

    return linkedInUrls;
  };

  const handleAddProfile = () => {
    if (linkedinProfileInputRef.current) {
      const inputValue = linkedinProfileInputRef.current.value.trim();
      if (!inputValue) {
        setWrongLinkedinFormat(true);
        return;
      }

      // Extract all LinkedIn URLs from the input (handles comma-separated values)
      const linkedInUrls = extractLinkedInUrls(inputValue);

      if (linkedInUrls.length === 0) {
        setWrongLinkedinFormat(true);
        return;
      }

      const activeProfilesCount = linkedinProfiles.filter((profile) => profile.is_active).length;
      const remainingSlots = totalProfiles - activeProfilesCount;

      if (remainingSlots <= 0) {
        showToast.error("Your plan allows no contacts as the limit exceeded", "Contact limit exceeded", {
          position: "top-right",
        });
        linkedinProfileInputRef.current.value = "";
        setWrongLinkedinFormat(false);
        return;
      }

      // Add up to the remaining slots
      const urlsToAdd = linkedInUrls.slice(0, remainingSlots);
      const newProfiles: ICPProfile[] = urlsToAdd.map((url) => {
        const linkedinUsername = extractLinkedInUsername(url);
        return {
          name: linkedinUsername || "",
          title: null,
          company: null,
          photo_url: "",
          linkedin_url: url,
          is_active: true,
        };
      });

      setLinkedinProfiles([...newProfiles, ...linkedinProfiles]);
      setCurrentProfile(activeProfilesCount + newProfiles.length);
      linkedinProfileInputRef.current.value = "";
      setWrongLinkedinFormat(false);

      // Show feedback if some URLs were filtered out
      if (linkedInUrls.length > remainingSlots) {
        showToast.warning(
          `Added ${remainingSlots} LinkedIn profile(s). ${linkedInUrls.length - remainingSlots} profile(s) were skipped due to limit.`,
          "Limit reached",
          { position: "top-right" }
        );
      } else if (linkedInUrls.length > 1) {
        showToast.success(`Added ${linkedInUrls.length} LinkedIn profile(s)`, "Success", {
          position: "top-right",
        });
      }
    }
  };

  const handleRemoveProfile = (profileToRemove: ICPProfile) => {
    setLinkedinProfiles(
      linkedinProfiles.map((p) => ({
        ...p,
        is_active: p.linkedin_url === profileToRemove.linkedin_url ? false : p.is_active,
      }))
    );
    setCurrentProfile(linkedinProfiles.filter((p) => p.is_active).length - 1);
  };

  const handleRemoveAllProfiles = () => {
    setLinkedinProfiles([]);
    setCurrentProfile(0);
    setShowMenu(false);
  };

  const renderButtonContent = () => {
    if (isSaving) {
      return (
        <>
          Save
          <LoadingIcons.TailSpin stroke="#fff" strokeWidth={3} width={20} height={20} />
        </>
      );
    } else if (showSuccess) {
      return (
        <>
          Saved
          <CloudUpload width={20} height={20} strokeWidth={2} />
        </>
      );
    } else {
      return "Save";
    }
  };

  return (
    <div className={styles.watchlistConfig}>
      <div className={styles.watchlistConfigHeader}>
        <div className={styles.watchlistConfigHeaderContent}>
          <img className={styles.headerIcon} src={WatchlistIcon} alt="Watchlist" />
          <div className={styles.headerText}>
            <h3 className={styles.watchlistConfigHeaderContentTitle}>LinkedIn Watchlist</h3>
            <p className={styles.watchlistConfigHeaderContentDescription}>
              Add LinkedIn profiles to track and monitor their activities.
            </p>
          </div>
        </div>
        <button
          className={styles.watchlistConfigHeaderSaveButton}
          onClick={onSave}
          disabled={isSaving || !isDataModified || showSuccess}
        >
          {renderButtonContent()}
        </button>
      </div>

      <div className={styles.watchlistConfigContent}>
        <PeopleLimitCard currentPeople={currentProfile} totalPeople={totalProfiles} />

        <div className={styles.addProfile}>
          <div className={styles.addProfileHeader}>
            <div className={styles.addProfileHeaderTitleSection}>
              <img src={BiPeopleIcon} alt="People Icon" className={styles.addProfileHeaderTitleSectionIcon} />
              <span className={styles.addProfileHeaderTitleSectionTitle}>Add LinkedIn Profiles</span>
            </div>
            <div className={styles.addProfileHeaderActions}>
              <div className={styles.addProfileHeaderActionsImportBtn} onClick={handleImportCSV}>
                <img className={styles.addProfileHeaderActionsImportBtnIcon} src={ImportIcon} alt="Import Icon" />
                <span className={styles.addProfileHeaderActionsImportBtnText}>Import CSV</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                style={{ display: "none" }}
              />
              <div
                className={styles.addProfileHeaderActionsMenuBtn}
                ref={dropdownRef}
                onClick={() => setShowMenu(!showMenu)}
              >
                <img className={styles.addProfileHeaderActionsMenuBtnIcon} src={DeleteIcon} alt="Delete Icon" />
                {showMenu && (
                  <button className={styles.addProfileHeaderActionsMenuBtnDropdown} onClick={handleRemoveAllProfiles}>
                    <img
                      src={DeleteIcon}
                      alt="Delete Icon"
                      className={styles.addProfileHeaderActionsMenuBtnDropdownIcon}
                    />
                    <span className={styles.addProfileHeaderActionsMenuBtnDropdownText}>Remove all Profiles</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className={styles.addProfileInputContainer}>
            <div className={styles.addProfileInputContainerInputGroup}>
              <input
                ref={linkedinProfileInputRef}
                className={styles.addProfileInputContainerInputGroupField}
                type="text"
                placeholder="Enter LinkedIn Profile URL"
                onChange={(e) => {
                  if (linkedinProfileInputRef.current) {
                    linkedinProfileInputRef.current.value = e.target.value;
                    setWrongLinkedinFormat(false);
                  }
                }}
              />
              <button className={styles.addProfileInputContainerInputGroupButton} onClick={handleAddProfile}>
                Add +
              </button>
            </div>

            {wrongLinkedinFormat && (
              <div className={styles.addProfileInputContainerError}>
                <img className={styles.addProfileInputContainerErrorIcon} src={ErrorIcon} alt="Error Icon" />
                <span className={styles.addProfileInputContainerErrorText}>
                  Please enter a valid LinkedIn Profile URL
                </span>
              </div>
            )}
          </div>

          {isLoading ? (
            <div className={styles.addProfileShimmerContainer}>
              {Array.from({ length: 6 }).map((_, index) => (
                <ProfileCardShimmer key={index} />
              ))}
            </div>
          ) : linkedinProfiles.length === 0 && !isLoading ? (
            <div className={styles.addProfileEmptyState}>
              <img className={styles.addProfileEmptyStateImage} src={EmptyImage} alt="Empty State" />
              <span className={styles.addProfileEmptyStateText}>
                No contacts added yet. Add LinkedIn URLs, import CSV, or generate ICPs to build your list.
              </span>
            </div>
          ) : (
            <div className={styles.addProfileProfileCardContainer}>
              {linkedinProfiles
                .filter((profile) => profile.is_active)
                .map(
                  (profile, idx) =>
                    idx < totalProfiles && (
                      <ProfileCard
                        key={`${profile.name}-${idx}`}
                        avatar={profile.photo_url || ""}
                        name={profile.name || ""}
                        role={profile.title || ""}
                        onClose={() => handleRemoveProfile(profile)}
                      />
                    )
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WatchlistConfig;
