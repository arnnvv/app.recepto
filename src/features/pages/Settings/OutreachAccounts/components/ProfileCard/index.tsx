import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import Avatar from "@app/components/Avatar";
import type { OutreachConfig } from "@app/services/api/backend";
import { mergeModuleClasses } from "@utils/classes/className";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import Styles from "./index.module.scss";

interface ProfileCardProps {
  config: OutreachConfig;
}

const pluralize = (count: number, singular: string, plural: string) => (count === 1 ? singular : plural);

const ProfileCard: React.FC<ProfileCardProps> = ({ config }) => {
  const navigate = useNavigate();

  const emailCount = config.unipile_email_count ?? 0;
  const linkedinCount = config.linkedin_connected === true ? 1 : 0;
  const profilePictureUrl = config.linkedin_profile_picture_url_large ?? null;
  const hasEmail = emailCount > 0;
  const hasLinkedin = linkedinCount > 0;
  const isDormant = !hasEmail && !hasLinkedin;
  const connectedChannelCount = Number(hasEmail) + Number(hasLinkedin);
  const summaryLine =
    connectedChannelCount > 0
      ? `${connectedChannelCount} ${pluralize(connectedChannelCount, "channel", "channels")} connected`
      : "No channels connected yet";
  const rootClassName = mergeModuleClasses(Styles.profileCard, isDormant ? Styles.profileCardDormant : "");
  const channelIndicators = [
    {
      id: "email",
      label: "Email",
      value: String(emailCount),
      isActive: hasEmail,
      statusLabel: hasEmail ? pluralize(emailCount, "mailbox", "mailboxes") : "Not connected",
      icon: IconMail,
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      value: String(linkedinCount),
      isActive: hasLinkedin,
      statusLabel: hasLinkedin ? pluralize(linkedinCount, "account", "accounts") : "Not connected",
      icon: IconLinkedIn,
    },
  ];
  const handleOpenProfile = () => {
    navigate(SETTINGS_ROUTES.OUTREACH_ACCOUNT_PROFILE(config.id));
  };

  return (
    <div
      className={rootClassName}
      onClick={handleOpenProfile}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleOpenProfile();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className={Styles.profileCardHeader}>
        <div className={Styles.profileCardIdentity}>
          <div className={Styles.profileCardAvatar}>
            <Avatar name={config.name} size="lg" src={profilePictureUrl} />
          </div>
          <div className={Styles.profileCardCopy}>
            <h3 className={Styles.profileCardName}>{config.name}</h3>
            <p className={Styles.profileCardMeta}>{summaryLine}</p>
          </div>
        </div>
      </div>

      <div className={Styles.profileCardBody}>
        <div className={Styles.profileCardIndicators}>
          {channelIndicators.map((indicator) => {
            const indicatorClassName = mergeModuleClasses(
              Styles.profileCardIndicator,
              indicator.isActive ? Styles.profileCardIndicatorActive : Styles.profileCardIndicatorIdle
            );
            const indicatorBadgeClassName = mergeModuleClasses(
              Styles.profileCardIndicatorBadge,
              indicator.isActive ? Styles.profileCardIndicatorBadgeActive : Styles.profileCardIndicatorBadgeIdle
            );

            return (
              <div
                key={indicator.id}
                className={indicatorClassName}
                aria-label={`${indicator.label}: ${indicator.value}`}
              >
                <div className={Styles.profileCardIndicatorIcon}>
                  <img src={indicator.icon} alt="" className={Styles.profileCardIndicatorSymbol} />
                  <span className={indicatorBadgeClassName}>{indicator.value}</span>
                </div>
                <div className={Styles.profileCardIndicatorCopy}>
                  <span className={Styles.profileCardIndicatorLabel}>{indicator.label}</span>
                  <span className={Styles.profileCardIndicatorMeta}>{indicator.statusLabel}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={Styles.profileCardFooter}>
        <span className={Styles.profileCardFooterLabel}>View sender profile</span>
        <ArrowRight size={16} />
      </div>
    </div>
  );
};

export default ProfileCard;
