import React from "react";
import { Check, Plus, RotateCw, UserCog } from "lucide-react";
import Avatar from "@components/Avatar";
import { getPlayColorScheme } from "@utils/color-scheme";
import GmailIcon from "@app/assets/icons/new/gmail.svg";
import LinkedInIcon from "@app/assets/icons/new/linkedin-blue.svg";
import LinkedInIconGray from "@app/assets/icons/new/linkedin-dark-gray.svg";
import type { OutreachConfig } from "@services/api/backend";
import Styles from "../index.module.scss";

const LINKEDIN_PREMIUM_IMG = "/images/linkedinprem.png";
const LINKEDIN_SALESNAV_IMG = "/images/salesnav.png";

interface ProfileCardWithStatusProps {
  profile: OutreachConfig;
  isSelected: boolean;
  onToggle: () => void;
  emailPlatformConnected: Record<string, boolean>;
  linkedInPlatformConnected: Record<string, boolean>;
  emailsByConfigId: Record<string, string[]>;
  premiumStatusByConfigId: Record<string, "standard" | "sales_navigator" | "premium" | undefined>;
}

/** Category from API; null maps to "Other" */
const ProfileCardWithStatus: React.FC<ProfileCardWithStatusProps> = ({
  profile,
  isSelected,
  onToggle,
  emailPlatformConnected,
  linkedInPlatformConnected,
  emailsByConfigId,
  premiumStatusByConfigId,
}) => {
  const hasEmail = (emailsByConfigId[profile.id]?.length ?? 0) > 0 || emailPlatformConnected[profile.id] !== undefined;
  const isEmailConnected =
    emailPlatformConnected[profile.id] === true || (emailsByConfigId[profile.id]?.length ?? 0) > 0;
  const hasLinkedIn = profile.linkedin_connected !== undefined || linkedInPlatformConnected[profile.id] !== undefined;
  const isLinkedInConnected = profile.linkedin_connected === true || linkedInPlatformConnected[profile.id] === true;

  const cardClassName = [Styles.profileCard, isSelected ? Styles.profileCardSelected : ""].filter(Boolean).join(" ");

  const emailIconClass = [
    Styles.profileCardChannelIconWrap,
    !isEmailConnected ? Styles.profileCardChannelIconWrapInactive : "",
  ]
    .filter(Boolean)
    .join(" ");
  const linkedInIconClass = [
    Styles.profileCardChannelIconWrap,
    !isLinkedInConnected ? Styles.profileCardChannelIconWrapInactive : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type="button" className={cardClassName} onClick={onToggle}>
      <span className={Styles.profileCardCheck}>{isSelected ? <Check size={14} strokeWidth={2.5} /> : null}</span>
      <span className={Styles.profileCardAvatar}>
        <Avatar
          name={profile.name}
          size="md"
          src={profile.linkedin_profile_picture_url_large ?? undefined}
          primaryColor={getPlayColorScheme(profile.name).primary}
        />
      </span>
      <div className={Styles.profileCardBody}>
        <span className={Styles.profileCardName}>{profile.name}</span>
        <div className={Styles.profileCardChannels}>
          {!hasEmail && !hasLinkedIn && <span className={Styles.profileChannelTagMuted}>No channels connected</span>}
        </div>
      </div>
      <div className={Styles.profileCardChannelIcons}>
        <div className={Styles.profileCardChannelIconWrapper}>
          <div className={emailIconClass}>
            <img src={GmailIcon} alt="Email" width={16} height={16} />
          </div>
          {hasEmail && !isEmailConnected ? (
            <span className={Styles.profileCardChannelBadgeReconnect} title="Reconnect in Settings">
              <RotateCw size={8} strokeWidth={2.5} />
            </span>
          ) : !hasEmail ? (
            <span className={Styles.profileCardChannelBadgePlus} title="Add in Settings">
              <Plus size={8} strokeWidth={2.5} />
            </span>
          ) : null}
        </div>
        <div className={Styles.profileCardChannelIconWrapper}>
          <div className={linkedInIconClass}>
            <img
              src={
                premiumStatusByConfigId[profile.id] === "sales_navigator"
                  ? LINKEDIN_SALESNAV_IMG
                  : premiumStatusByConfigId[profile.id] === "premium"
                    ? LINKEDIN_PREMIUM_IMG
                    : isLinkedInConnected
                      ? LinkedInIcon
                      : LinkedInIconGray
              }
              alt={
                premiumStatusByConfigId[profile.id] === "sales_navigator"
                  ? "Sales Navigator"
                  : premiumStatusByConfigId[profile.id] === "premium"
                    ? "Premium"
                    : "LinkedIn"
              }
              width={16}
              height={16}
            />
          </div>
          {hasLinkedIn && !isLinkedInConnected ? (
            <span className={Styles.profileCardChannelBadgeReconnect} title="Reconnect in Settings">
              <RotateCw size={8} strokeWidth={2.5} />
            </span>
          ) : !hasLinkedIn ? (
            <span className={Styles.profileCardChannelBadgePlus} title="Add in Settings">
              <Plus size={8} strokeWidth={2.5} />
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
};

interface SelectOutreachProfileStepProps {
  isLoadingProfiles: boolean;
  profiles: OutreachConfig[] | undefined;
  selectedProfileIds: string[];
  toggleProfile: (id: string) => void;
  emailPlatformConnected: Record<string, boolean>;
  linkedInPlatformConnected: Record<string, boolean>;
  emailsByConfigId: Record<string, string[]>;
  premiumStatusByConfigId: Record<string, "standard" | "sales_navigator" | "premium" | undefined>;
}

export function SelectOutreachProfileStep({
  isLoadingProfiles,
  profiles,
  selectedProfileIds,
  toggleProfile,
  emailPlatformConnected,
  linkedInPlatformConnected,
  emailsByConfigId,
  premiumStatusByConfigId,
}: SelectOutreachProfileStepProps) {
  return (
    <div className={Styles.aiOnboardingPanel}>
      <div className={Styles.panelInnerCol}>
        <p className={Styles.stepDescription}>
          Select one or more sender profiles. Messages will be sent from the accounts connected to these profiles.
        </p>
        {isLoadingProfiles ? (
          <div className={Styles.loadingSkeletonProfileList} aria-label="Loading profiles" role="status">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={Styles.loadingSkeletonProfileCard}>
                <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonProfileAvatar}`} />
                <div>
                  <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonProfileName}`} />
                  <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonProfileMeta}`} />
                </div>
              </div>
            ))}
          </div>
        ) : profiles?.length === 0 ? (
          <div className={Styles.emptyBlock}>
            <div className={Styles.emptyBlockIcon}>
              <UserCog size={32} strokeWidth={1.5} />
            </div>
            <p className={Styles.emptyBlockTitle}>No Sender Accounts found</p>
            <p className={Styles.emptyBlockDescription}>
              Add a Sender Account in Settings to connect your email and LinkedIn.
            </p>
          </div>
        ) : (
          <div className={Styles.profileList}>
            {profiles?.map((profile: OutreachConfig) => (
              <ProfileCardWithStatus
                key={profile.id}
                profile={profile}
                isSelected={selectedProfileIds.includes(profile.id)}
                onToggle={() => toggleProfile(profile.id)}
                emailPlatformConnected={emailPlatformConnected}
                linkedInPlatformConnected={linkedInPlatformConnected}
                emailsByConfigId={emailsByConfigId ?? {}}
                premiumStatusByConfigId={premiumStatusByConfigId ?? {}}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
