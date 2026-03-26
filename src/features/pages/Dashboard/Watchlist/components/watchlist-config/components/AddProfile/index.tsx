import styles from "./AddLinkedinProfile.module.scss";
import ProfileCard from "./components/ProfileCard";
import BiPeopleIcon from "@assets/icons/new/bi-people-gray.svg";
import ImportIcon from "@assets/icons/new/import.svg";
import { useRef, useState } from "react";
import { linkedInCSVToJSON } from "@utils/data-utils/csv-to-json";
import { extractLinkedInUsername } from "@utils/data-utils/leads";
import { showToast } from "@components/CustomToast";
import ErrorIcon from "@assets/icons/new/error.svg";
import EmptyImage from "@assets/images/Empty-file.svg";
import useClickOutside from "@hooks/use-click-outside";
import DeleteIcon from "@assets/icons/new/delete.svg";
import ProfileCardShimmer from "./components/ProfileCard/ProfileCardShimmer";
import { ICPProfile } from "@app/types";

type AddLinkedinProfileProps = {
  setPeopleLimit: (people: number) => void;
  peopleLimit: number;
  totalProfiles: number;
  setNumOfSaveChanges: React.Dispatch<React.SetStateAction<number>>;
  setLinkedinProfiles: React.Dispatch<React.SetStateAction<ICPProfile[]>>;
  linkedinProfiles: ICPProfile[];
  isLoadingIcp: boolean;
};

const AddLinkedinProfile = ({
  setPeopleLimit,
  peopleLimit,
  totalProfiles,
  setNumOfSaveChanges,
  setLinkedinProfiles,
  linkedinProfiles,
  isLoadingIcp,
}: AddLinkedinProfileProps) => {
  const [showMenu, setShowMenu] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const linkedinProfileInputRef = useRef<HTMLInputElement>(null);
  const [wrongLinkedinFormat, setWrongLinkedinFormat] = useState(false);
  const noOfChanges = useRef(0);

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

        setPeopleLimit(peopleLimit);

        setNumOfSaveChanges(0);

        // totalprofile is greater than peopleLimit
        const remainingProfiles = totalProfiles > peopleLimit ? totalProfiles - peopleLimit : 0;

        setLinkedinProfiles([...linkedinProfiles, ...setActiveProfiles(data, remainingProfiles)]);

        noOfChanges.current = remainingProfiles;
        setNumOfSaveChanges(noOfChanges.current);

        const limitExceeded = remainingProfiles <= 0;
        if (limitExceeded) {
          showToast.error("Your plan allows no contacts as the limit exceeded", "Contact limit exceeded", {
            position: "top-right",
          });
        }

        setPeopleLimit(
          linkedinProfiles.filter((profile) => profile.is_active).length >= totalProfiles
            ? totalProfiles
            : linkedinProfiles.filter((profile) => profile.is_active).length + remainingProfiles
        );
        setLinkedinProfiles([...linkedinProfiles, ...setActiveProfiles(data, remainingProfiles)]);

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
      } catch (error) {
        showToast.error("Only likedin connection export CSV is supported", "Format not supported", {
          duration: 8000,
          position: "top-right",
        });
      }
    }
  };

  const handleAddProfile = () => {
    if (linkedinProfileInputRef.current) {
      const linkedinUsername = extractLinkedInUsername(linkedinProfileInputRef.current?.value);
      if (!linkedinUsername) {
        setWrongLinkedinFormat(true);
        return;
      }
      if (linkedinProfiles.filter((profile) => profile.is_active).length >= totalProfiles) {
        showToast.error("Your plan allows no contacts as the limit exceeded", "Contact limit exceeded", {
          position: "top-right",
        });
        return;
      }
      setPeopleLimit(linkedinProfiles.filter((profile) => profile.is_active).length + 1);
      noOfChanges.current = Math.abs(noOfChanges.current) + 1;
      setNumOfSaveChanges(Math.abs(noOfChanges.current));
      setLinkedinProfiles([
        {
          name: linkedinUsername,
          title: null,
          company: null,
          photo_url: "",
          linkedin_url: linkedinProfileInputRef.current?.value,
          is_active: true,
        },
        ...linkedinProfiles,
      ]);
      linkedinProfileInputRef.current.value = "";
      setWrongLinkedinFormat(false);
    }
  };
  return (
    <div className={styles.addProfile}>
      <div className={styles.addProfileHeader}>
        <div className={styles.addProfileHeaderTitleSection}>
          <img src={BiPeopleIcon} alt="People Icon" className={styles.addProfileHeaderTitleSectionIcon} />
          <span className={styles.addProfileHeaderTitleSectionTitle}>Add Linkedin Profiles</span>
        </div>
        <div className={styles.addProfileHeaderActions}>
          <div className={styles.addProfileHeaderActionsImportBtn} onClick={handleImportCSV}>
            <img className={styles.addProfileHeaderActionsImportBtnIcon} src={ImportIcon} alt="Import Icon" />
            <span className={styles.addProfileHeaderActionsImportBtnText}>Import CSV</span>
          </div>
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileSelect} style={{ display: "none" }} />
          <div
            className={styles.addProfileHeaderActionsMenuBtn}
            ref={dropdownRef}
            onClick={() => {
              setShowMenu(!showMenu);
            }}
          >
            <img className={styles.addProfileHeaderActionsMenuBtnIcon} src={DeleteIcon} alt="Delete Icon" />
            {showMenu && (
              <button
                className={styles.addProfileHeaderActionsMenuBtnDropdown}
                onClick={() => {
                  setLinkedinProfiles([]);
                  setPeopleLimit(0);
                  setNumOfSaveChanges(0);
                  setShowMenu(false);
                }}
              >
                <img src={DeleteIcon} alt="Delete Icon" className={styles.addProfileHeaderActionsMenuBtnDropdownIcon} />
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
            <span className={styles.addProfileInputContainerErrorText}>Please enter a valid LinkedIn Profile URL</span>
          </div>
        )}
      </div>

      {isLoadingIcp ? (
        <div className={styles.addProfileShimmerContainer}>
          {Array.from({ length: 6 }).map((_, index) => (
            <ProfileCardShimmer key={index} />
          ))}
        </div>
      ) : linkedinProfiles.length === 0 && !isLoadingIcp ? (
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
                    avatar={""}
                    name={profile.name}
                    role={profile.title}
                    onClose={() => {
                      setLinkedinProfiles(
                        linkedinProfiles.map((p) => {
                          return {
                            ...p,
                            is_active: p.linkedin_url === profile.linkedin_url ? false : p.is_active,
                          };
                        })
                      );
                      setPeopleLimit(linkedinProfiles.filter((p) => p.is_active).length - 1);
                      noOfChanges.current = Math.abs(noOfChanges.current) + 1;
                      setNumOfSaveChanges(noOfChanges.current);
                    }}
                  />
                )
            )}
        </div>
      )}
    </div>
  );
};

export default AddLinkedinProfile;
