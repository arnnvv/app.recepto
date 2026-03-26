import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Activity, CircleAlert, Plus, Users, X } from "lucide-react";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import {
  OutreachConfig,
  useCreateOutreachConfigMutation,
  useFetchOutreachConfigsQuery,
} from "@app/services/api/backend";
import Button from "@app/components/Button";
import ContentShimmer from "@app/components/ContentShimmer";
import { useAppSelector } from "@app/store";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { mergeModuleClasses } from "@utils/classes/className";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import ProfileCard from "./components/ProfileCard";
import Styles from "./index.module.scss";

function isDormantFromConfig(config: OutreachConfig): boolean {
  const emailCount = config.unipile_email_count ?? 0;
  const hasLinkedin = config.linkedin_connected === true;
  return emailCount === 0 && !hasLinkedin;
}

const OutreachAccounts: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const companyParam = searchParams.get("company");
  const activeCompany = useAppSelector(selectActiveCompany);
  const effectiveCompanyId = (activeCompany?.id ?? (companyParam?.trim() || "")).trim() || "";
  const [showCreateProfileModal, setShowCreateProfileModal] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);

  useEffect(() => {
    if (!effectiveCompanyId) {
      return;
    }

    const currentCompanyId = searchParams.get("company") ?? "";

    if (currentCompanyId === effectiveCompanyId) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set("company", effectiveCompanyId);
    navigate({ pathname: SETTINGS_ROUTES.OUTREACH_ACCOUNTS, search: nextSearchParams.toString() }, { replace: true });
  }, [effectiveCompanyId, navigate, searchParams]);

  const {
    data: outreachConfigs = [],
    isLoading: isConfigsLoading,
    isError: isConfigsError,
    refetch: refetchConfigs,
  } = useFetchOutreachConfigsQuery({ companyId: effectiveCompanyId || undefined }, { skip: !effectiveCompanyId });

  const [createOutreachConfig, { isLoading: isCreatingProfile }] = useCreateOutreachConfigMutation();

  const sortedConfigs = useMemo(() => {
    return [...outreachConfigs].sort((configA: OutreachConfig, configB: OutreachConfig) => {
      const configADormant = isDormantFromConfig(configA);
      const configBDormant = isDormantFromConfig(configB);

      if (configADormant !== configBDormant) {
        return configADormant ? 1 : -1;
      }

      return configA.name.localeCompare(configB.name);
    });
  }, [outreachConfigs]);

  const profiles = useMemo(
    () => sortedConfigs.map((config) => ({ outreach_config_id: config.id, name: config.name })),
    [sortedConfigs]
  );

  const totalProfiles = sortedConfigs.length;
  const emailEnabledProfiles = sortedConfigs.filter((config) => (config.unipile_email_count ?? 0) > 0).length;
  const linkedinConnectedProfiles = sortedConfigs.filter((config) => config.linkedin_connected === true).length;
  const dormantProfiles = sortedConfigs.filter((config) => isDormantFromConfig(config)).length;

  const handleCreateProfile = async () => {
    const trimmedName = profileName.trim();

    if (!trimmedName) {
      setError("Profile name is required");
      return;
    }

    setError(null);

    try {
      const newProfile = await createOutreachConfig({
        name: trimmedName,
        companyId: effectiveCompanyId || undefined,
      }).unwrap();

      setShowCreateProfileModal(false);
      setProfileName("");

      const profilePath = effectiveCompanyId
        ? `${SETTINGS_ROUTES.OUTREACH_ACCOUNT_PROFILE(newProfile.id)}?company=${effectiveCompanyId}`
        : SETTINGS_ROUTES.OUTREACH_ACCOUNT_PROFILE(newProfile.id);

      navigate(profilePath);
    } catch (requestError: unknown) {
      const message =
        requestError &&
        typeof requestError === "object" &&
        "data" in requestError &&
        requestError.data &&
        typeof (requestError.data as { message?: string }).message === "string"
          ? (requestError.data as { message: string }).message
          : "Failed to create profile. Please try again.";

      setError(message);
      console.error("Failed to create profile:", requestError);
    }
  };

  const handleCheckHealth = () => {
    setIsCheckingHealth(true);
    refetchConfigs().finally(() => {
      setIsCheckingHealth(false);
    });
  };

  const heroContent = (
    <div className={Styles.outreachAccountsPageHeader}>
      <div className={Styles.outreachAccountsHero}>
        <div className={Styles.outreachAccountsHeroTop}>
          <div className={Styles.outreachAccountsHeroCopy}>
            <span className={Styles.outreachAccountsEyebrow}>Settings</span>
            <h1 className={Styles.outreachAccountsPageTitle}>Sender Accounts</h1>
            <p className={Styles.outreachAccountsPageDescription}>
              Organize sender profiles, monitor channel readiness, and jump into email or LinkedIn setup from one place.
            </p>
          </div>

          <div className={Styles.outreachAccountsHeroActions}>
            {profiles.length > 0 && (
              <Button
                variant="whiteOutline"
                onClick={handleCheckHealth}
                title="Check health for all profiles"
                className={Styles.outreachAccountsSecondaryAction}
                disabled={isCheckingHealth}
              >
                {isCheckingHealth ? (
                  <>
                    <span className={Styles.outreachAccountsCheckHealthSpinner} aria-hidden />
                    Checking health
                  </>
                ) : (
                  <>
                    <Activity size={18} />
                    Check health
                  </>
                )}
              </Button>
            )}

            <Button
              variant="primary"
              onClick={() => setShowCreateProfileModal(true)}
              className={Styles.outreachAccountsPrimaryAction}
            >
              <Plus size={18} />
              Add Profile
            </Button>
          </div>
        </div>

        <div className={Styles.outreachAccountsOverviewGrid}>
          <div className={Styles.outreachAccountsOverviewCard}>
            <div className={Styles.outreachAccountsOverviewIcon}>
              <Users size={18} />
            </div>
            <span className={Styles.outreachAccountsOverviewLabel}>Sender Profiles</span>
            <strong className={Styles.outreachAccountsOverviewValue}>{totalProfiles}</strong>
            <span className={Styles.outreachAccountsOverviewCaption}>Sender profiles available for this company</span>
          </div>

          <div className={Styles.outreachAccountsOverviewCard}>
            <div className={Styles.outreachAccountsOverviewIcon}>
              <img src={IconMail} alt="" className={Styles.outreachAccountsOverviewSymbol} />
            </div>
            <span className={Styles.outreachAccountsOverviewLabel}>Email-enabled</span>
            <strong className={Styles.outreachAccountsOverviewValue}>{emailEnabledProfiles}</strong>
            <span className={Styles.outreachAccountsOverviewCaption}>Profiles with at least one connected mailbox</span>
          </div>

          <div className={Styles.outreachAccountsOverviewCard}>
            <div className={Styles.outreachAccountsOverviewIcon}>
              <img src={IconLinkedIn} alt="" className={Styles.outreachAccountsOverviewSymbol} />
            </div>
            <span className={Styles.outreachAccountsOverviewLabel}>LinkedIn connected</span>
            <strong className={Styles.outreachAccountsOverviewValue}>{linkedinConnectedProfiles}</strong>
            <span className={Styles.outreachAccountsOverviewCaption}>
              Profiles with the LinkedIn slot already connected
            </span>
          </div>

          <div className={Styles.outreachAccountsOverviewCard}>
            <div className={Styles.outreachAccountsOverviewIcon}>
              <CircleAlert size={18} />
            </div>
            <span className={Styles.outreachAccountsOverviewLabel}>Dormant</span>
            <strong className={Styles.outreachAccountsOverviewValue}>{dormantProfiles}</strong>
            <span className={Styles.outreachAccountsOverviewCaption}>
              Profiles still missing both email and LinkedIn
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  if (isConfigsLoading) {
    return (
      <div className={Styles.outreachAccounts}>
        {heroContent}
        <div className={mergeModuleClasses(Styles.outreachAccountsLoadingState, Styles.outreachAccountsLoadingShimmer)}>
          <ContentShimmer variant="account-cards" ariaLabel="Loading Sender Accounts" />
        </div>
      </div>
    );
  }

  if (isConfigsError) {
    return (
      <div className={Styles.outreachAccounts}>
        {heroContent}
        <div className={Styles.outreachAccountsErrorState}>
          <h2>Unable to load sender profiles</h2>
          <p>Please refresh and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.outreachAccounts}>
      {heroContent}

      {profiles.length === 0 ? (
        <div className={Styles.outreachAccountsEmptyState}>
          <div className={Styles.outreachAccountsEmptyContent}>
            <div className={Styles.outreachAccountsEmptyIcon}>
              <Plus size={28} />
            </div>
            <h3 className={Styles.outreachAccountsEmptyTitle}>Create your first sender profile</h3>
            <p className={Styles.outreachAccountsEmptyDescription}>
              Start with a profile, then connect email and LinkedIn channels so your team can run outreach from a clean
              operational hub.
            </p>
            <Button
              variant="primary"
              onClick={() => setShowCreateProfileModal(true)}
              className={Styles.outreachAccountsPrimaryAction}
            >
              <Plus size={18} />
              Create Profile
            </Button>
          </div>
        </div>
      ) : (
        <section className={Styles.outreachAccountsProfilesSection}>
          <div className={Styles.outreachAccountsProfilesHeader}>
            <div>
              <h2 className={Styles.outreachAccountsProfilesTitle}>Profiles</h2>
              <p className={Styles.outreachAccountsProfilesDescription}>
                Open any profile to manage channels, review health, and complete setup details.
              </p>
            </div>
          </div>

          <div className={Styles.outreachAccountsProfilesGrid}>
            {sortedConfigs.map((config) => (
              <ProfileCard key={config.id} config={config} />
            ))}
          </div>
        </section>
      )}

      {showCreateProfileModal && (
        <div className={Styles.outreachAccountsModalOverlay} onClick={() => setShowCreateProfileModal(false)}>
          <div className={Styles.outreachAccountsModal} onClick={(event) => event.stopPropagation()}>
            <div className={Styles.outreachAccountsModalHeader}>
              <h2 className={Styles.outreachAccountsModalTitle}>Create New Profile</h2>
              <button
                className={Styles.outreachAccountsModalCloseButton}
                onClick={() => {
                  setShowCreateProfileModal(false);
                  setProfileName("");
                  setError(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className={Styles.outreachAccountsModalContent}>
              <p className={Styles.outreachAccountsModalDescription}>
                Enter a name for your new sender profile. You can add email and LinkedIn channels right after creation.
              </p>

              <div className={Styles.outreachAccountsProfileNameInput}>
                <label htmlFor="profileName" className={Styles.outreachAccountsInputLabel}>
                  Profile Name
                </label>
                <input
                  id="profileName"
                  type="text"
                  className={Styles.outreachAccountsInputField}
                  placeholder="e.g. Sales team, Founder outreach"
                  value={profileName}
                  onChange={(event) => {
                    setProfileName(event.target.value);
                    setError(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && profileName.trim() && !isCreatingProfile) {
                      handleCreateProfile();
                    }
                  }}
                  autoFocus
                />
                {error && <p className={Styles.outreachAccountsErrorMessage}>{error}</p>}
              </div>

              <div className={Styles.outreachAccountsModalActions}>
                <button
                  className={Styles.outreachAccountsCancelButton}
                  onClick={() => {
                    setShowCreateProfileModal(false);
                    setProfileName("");
                    setError(null);
                  }}
                  disabled={isCreatingProfile}
                >
                  Cancel
                </button>
                <button
                  className={Styles.outreachAccountsCreateButton}
                  onClick={handleCreateProfile}
                  disabled={!profileName.trim() || isCreatingProfile}
                >
                  {isCreatingProfile ? "Creating..." : "Create Profile"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OutreachAccounts;
