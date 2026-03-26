import Sidebar from "@components/Sidebar";
import styles from "./WatchlistConfig.module.scss";
import PeopleLimitCard from "./components/PeopleLimit";
import AddLinkedinProfile from "./components/AddProfile";
import { useEffect, useState } from "react";
import { useAddIcpMutation, useGetIcpProfileQuery } from "@services/api/backend/icp";
import { showToast } from "@components/CustomToast";
import { ICPProfile } from "@app/types";
import { Loader } from "lucide-react";
import { useCompanyId } from "@hooks/use-company-id";

type WatchlistConfigProps = {
  onClose: () => void;
  currentProfile: number;
  totalProfiles: number;
};

const WatchlistConfig = ({ onClose, currentProfile, totalProfiles }: WatchlistConfigProps) => {
  const [peopleLimit, setPeopleLimit] = useState(currentProfile);
  const [numOfSaveChanges, setNumOfSaveChanges] = useState<number>(0);
  const companyId = useCompanyId();

  const [addIcp, { isLoading: isLoadingAddingIcp, isSuccess: isSuccessAddingIcp }] = useAddIcpMutation();
  const { data: icp, isLoading: isLoadingIcp } = useGetIcpProfileQuery({ companyId: companyId ?? "" });

  const [linkedinProfiles, setLinkedinProfiles] = useState<ICPProfile[]>([]);

  useEffect(() => {
    if (icp !== undefined) {
      setLinkedinProfiles(icp);
    }
  }, [icp]);

  const handleAddIcp = async () => {
    await addIcp({
      icp: linkedinProfiles,
      currentProfile: peopleLimit,
      companyId: companyId ?? "",
    });
  };

  useEffect(() => {
    if (isSuccessAddingIcp) {
      showToast.success("Profiles added to watchlist", "Success", {
        position: "top-right",
      });
    }
  }, [isSuccessAddingIcp]);

  return (
    <Sidebar
      header={
        <>
          <div className={styles.watchlistConfigHeader}>Add People to track</div>
        </>
      }
      className={`${styles.sidebarWatchlistConfig}`}
      onClose={onClose}
      footer={
        <div className={styles.footer}>
          <div
            className={`${styles.footerSaveButton} ${isLoadingAddingIcp ? styles.footerSaveButtonDisabled : ""}`}
            onClick={handleAddIcp}
          >
            <div className={styles.footerSaveButtonText}>
              Save Changes ({numOfSaveChanges}){" "}
              {isLoadingAddingIcp && <Loader className={styles.footerSaveButtonLoader} />}
            </div>
          </div>
          <div className={styles.footerTipsBox}>
            <div className={styles.footerTipsBoxTitle}>Useful tips to keep in mind</div>
            <ol className={styles.footerTipsBoxList}>
              <li>Paste full LinkedIn URLs & CSV should contain LinkedIn profile URLs in a column</li>
              <li>AI suggestions are based on your ICP and signals defined in the Configuration page.</li>
            </ol>
          </div>

          {/*
          <div className={styles.footerUpgradeSection}>
            <span className={styles.footerUpgradeSectionTitle}>
              Want to increase the number of profiles you want to track ?
            </span>
            <div className={styles.footerUpgradeSectionButton}>
              <span className={styles.footerUpgradeSectionButtonText}>
                Upgrade Plan
              </span>

              <img
                className={styles.footerUpgradeSectionButtonIcon}
                src={QuestionMarkIcon}
                alt="Question Mark"
              />
            </div>
          </div>

          */}
        </div>
      }
    >
      <div className={`${styles.watchlistConfigContent} `}>
        <PeopleLimitCard currentPeople={peopleLimit} setCurrentPeople={setPeopleLimit} totalPeople={totalProfiles} />
        {/* <div className={styles.profileRecommendationCard}>
          <div className={styles.profileRecommendationCardContent}>
            <div className={styles.profileRecommendationCardContentTitle}>
              Need More Profile Recommendations to Track?
            </div>
            <div className={styles.profileRecommendationCardContentDescription}>
              Let Recepto's AI curate ideal prospects profiles from your
              configuration data.
            </div>
          </div>
          <div className={styles.profileRecommendationCardButton}>
            <img
              className={styles.profileRecommendationCardButtonIcon}
              src={GenerateIcon}
              alt="Generate"
            />
            <span className={styles.profileRecommendationCardButtonText}>
              Generate
            </span>
          </div>
        </div> */}

        <AddLinkedinProfile
          peopleLimit={peopleLimit}
          setPeopleLimit={setPeopleLimit}
          totalProfiles={totalProfiles}
          setNumOfSaveChanges={setNumOfSaveChanges}
          setLinkedinProfiles={setLinkedinProfiles}
          linkedinProfiles={linkedinProfiles}
          isLoadingIcp={isLoadingIcp}
        />
      </div>
    </Sidebar>
  );
};

export default WatchlistConfig;
