import { useEffect, useState, useMemo, useRef } from "react";
import WatchlistConfig from "../components/WatchlistConfig";
import { useAddIcpMutation } from "@services/api/backend/icp";
import { useGetIcpProfileQuery } from "@services/api/backend/icp";
import { useFetchUserQuery } from "@services/api";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { ICPProfile } from "@app/types";
import styles from "./index.module.scss";

const WatchlistConfigPage = () => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();
  const [addIcp, { isLoading: isUpdatingWatchlist, isSuccess: isWatchlistUpdateSuccess }] = useAddIcpMutation();
  const { data: icpProfiles, isLoading: isLoadingIcp } = useGetIcpProfileQuery({
    companyId: activeCompany?.id ?? user?.company.id ?? "",
  });

  const [linkedinProfiles, setLinkedinProfiles] = useState<ICPProfile[]>([]);
  const [currentProfile, setCurrentProfile] = useState<number>(0);
  const [totalProfiles] = useState<number>(100); // This should come from user plan data
  const [showSuccess, setShowSuccess] = useState(false);
  const successTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [initialValues, setInitialValues] = useState({
    linkedinProfiles: [] as ICPProfile[],
    currentProfile: 0,
  });

  // Initialize watchlist data
  useEffect(() => {
    if (icpProfiles !== undefined) {
      const activeProfiles = icpProfiles.filter((profile: ICPProfile) => profile.is_active);
      setLinkedinProfiles(icpProfiles);
      setCurrentProfile(activeProfiles.length);
      setInitialValues({
        linkedinProfiles: icpProfiles,
        currentProfile: activeProfiles.length,
      });
    }
  }, [icpProfiles]);

  const isWatchlistModified = useMemo(() => {
    return (
      linkedinProfiles.length !== initialValues.linkedinProfiles.length ||
      currentProfile !== initialValues.currentProfile ||
      linkedinProfiles.some((profile, index) => {
        const initialProfile = initialValues.linkedinProfiles[index];
        return (
          !initialProfile ||
          profile.name !== initialProfile.name ||
          profile.is_active !== initialProfile.is_active ||
          profile.linkedin_url !== initialProfile.linkedin_url
        );
      })
    );
  }, [linkedinProfiles, currentProfile, initialValues]);

  useEffect(() => {
    if (isWatchlistModified && showSuccess) {
      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
        successTimerRef.current = null;
      }
      setShowSuccess(false);
    }
  }, [isWatchlistModified, showSuccess]);

  useEffect(() => {
    if (isWatchlistUpdateSuccess) {
      setShowSuccess(true);

      setInitialValues({
        linkedinProfiles: [...linkedinProfiles],
        currentProfile: currentProfile,
      });

      if (successTimerRef.current) {
        clearTimeout(successTimerRef.current);
      }

      successTimerRef.current = setTimeout(() => {
        setShowSuccess(false);
        successTimerRef.current = null;
      }, 3000);

      return () => {
        if (successTimerRef.current) {
          clearTimeout(successTimerRef.current);
          successTimerRef.current = null;
        }
      };
    }
  }, [isWatchlistUpdateSuccess, linkedinProfiles, currentProfile]);

  const handleSave = async () => {
    if (linkedinProfiles.length > 0 || currentProfile !== initialValues.currentProfile) {
      await addIcp({
        icp: linkedinProfiles,
        currentProfile: currentProfile,
        companyId: activeCompany?.id ?? user?.company.id ?? "",
      });
    }
  };

  return (
    <div className={styles.watchlistConfigPage}>
      <WatchlistConfig
        linkedinProfiles={linkedinProfiles}
        setLinkedinProfiles={setLinkedinProfiles}
        currentProfile={currentProfile}
        totalProfiles={totalProfiles}
        setCurrentProfile={setCurrentProfile}
        isLoading={isLoadingIcp}
        onSave={handleSave}
        isSaving={isUpdatingWatchlist}
        showSuccess={showSuccess}
        isDataModified={isWatchlistModified}
      />
    </div>
  );
};

export default WatchlistConfigPage;
