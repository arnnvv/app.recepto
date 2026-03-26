import React, { useMemo } from "react";
import Avatar from "@components/Avatar";
import Tooltip from "@components/Tooltip";
import { track } from "@services/analytics/mixpanel";
import { CRMEvents } from "@utils/constants/mixpanel-events";
import SparkleIcon from "@assets/icons/new/sparkle.svg";
import CopyIcon from "@assets/icons/new/copy-icon.svg";
import Styles from "./index.module.scss";
import MailIcon from "@assets/icons/new/mail-darkgray.svg";
import PhoneIcon from "@assets/icons/new/phone-gray.svg";
import { useAppDispatch, useAppSelector } from "@store";
import { getDisplayName, getLinkedinFromEnrichedPersona } from "@utils/data-utils/leads";
import { ContactDetailsPlatforms, EnrichedSocialProfile } from "@app/types";
import LinkedinIcon from "@assets/icons/new/linkedin-blue.svg";
import SlackIcon from "@assets/icons/new/slack.svg";
import XIcon from "@assets/icons/new/x.svg";
import { setSelectedContactIndex } from "@store/slices/lead-sidebar";
import ContactAidraftItem from "../ContactAiDraftItem";
import { LoaderCircle } from "lucide-react";

interface OpeningNoteSectionProps {
  openingNote: string;
  copiedState: Record<string, boolean>;
  handleCopy: (text: string, tooltipKey: string) => void;
  tooltipKey?: string;
  leadId?: string;
  shortCode?: string;
  isContacted?: boolean;
  type?: "email" | "whatsapp" | "slack" | "linkedin" | "X";
  isRecommended?: boolean;
}

const OpeningNoteSection: React.FC<OpeningNoteSectionProps> = ({
  openingNote,
  copiedState,
  handleCopy,
  tooltipKey = "opening-note",
  leadId,
  shortCode,
  isContacted,
  isRecommended,
}) => {
  const draftModalData = useAppSelector((state) => state.leadSidebar.draftModalData);
  const dispatch = useAppDispatch();
  const selectedContactIndex = useAppSelector((state) => state.leadSidebar.selectedContactIndex);

  const profile = useMemo(() => draftModalData?.profile?.profile, [draftModalData]);

  const profileLinkedin = useMemo(() => getLinkedinFromEnrichedPersona(profile), [profile]);

  const fullName = useMemo(
    () =>
      getDisplayName({
        first_name: profile?.first_name,
        middle_name: profile?.middle_name,
        last_name: profile?.last_name,
        linkedin: profileLinkedin,
      }),
    [profile, profileLinkedin]
  );

  const image = profile?.images?.[0] ?? undefined;
  const designation = profile?.current_employment?.designation;

  const getTooltipContent = (label: string, key: string): JSX.Element => (
    <div
      style={{
        padding: "0.25rem 0.25rem",
        fontSize: "12px",
        borderRadius: "8px",
        color: "#8e97ab",
        background: "white",
      }}
    >
      {copiedState[key] ? "Copied!" : `Copy ${label}`}
    </div>
  );

  if (!openingNote)
    return (
      <div className={Styles.openingNoteSectionShimmer}>
        <LoaderCircle className={Styles.openingNoteSectionShimmerLoader} color="#8e97ab" size={24} />
      </div>
    );

  const renderContactItems = () => {
    if (!draftModalData) return null;

    const { type, index, profile: profileData, cta } = draftModalData;
    const contactData = profileData?.profile?.contact;
    const verifiedProfiles = contactData?.verified_social_profiles || [];
    const verifiedEmails = contactData?.verified_emails || [];
    const verifiedPhones = contactData?.verified_phone_numbers || [];

    const getIcon = (platform: string) => {
      switch (platform) {
        case ContactDetailsPlatforms.LINKEDIN:
          return <img src={LinkedinIcon} alt="Linkedin" width={16} height={16} />;
        case ContactDetailsPlatforms.SLACK:
          return <img src={SlackIcon} alt="Slack" width={18} height={18} />;
        case ContactDetailsPlatforms.X:
          return <img src={XIcon} alt="X" width={18} height={18} />;
        case ContactDetailsPlatforms.EMAIL:
          return <img src={MailIcon} alt="Email" width={18} height={18} />;
        case ContactDetailsPlatforms.WHATSAPP:
          return <img src={PhoneIcon} alt="Whatsapp" width={18} height={18} />;
        default:
          return null;
      }
    };

    const renderProfileContacts = () => {
      if (
        type === ContactDetailsPlatforms.LINKEDIN ||
        type === ContactDetailsPlatforms.SLACK ||
        type === ContactDetailsPlatforms.X
      ) {
        const filteredProfiles = verifiedProfiles.filter((p: any) => p.platform === type);
        const profilesToShow = index !== undefined ? [filteredProfiles[index]].filter(Boolean) : filteredProfiles;

        return profilesToShow.map((profile: EnrichedSocialProfile, idx: number) => (
          <ContactAidraftItem
            key={`${profile.url} ${idx}`}
            icon={getIcon(type)}
            value={profile.url || ""}
            index={idx}
            selectedIndex={selectedContactIndex ?? 0}
            onSelect={(idx: number) => dispatch(setSelectedContactIndex(idx))}
            onCopy={() => handleCopy(profile.url || "", `${tooltipKey}-contact-${idx}`)}
            tooltipKey={`${tooltipKey}-contact-${idx}`}
            copiedState={copiedState}
            type={type}
          />
        ));
      }

      if (type === ContactDetailsPlatforms.EMAIL) {
        const emailsToShow = index !== undefined ? [verifiedEmails[index]].filter(Boolean) : verifiedEmails;

        return emailsToShow.map((email: string, idx: number) => (
          <ContactAidraftItem
            key={`${email} ${idx}`}
            icon={getIcon(type)}
            value={email}
            index={idx}
            selectedIndex={selectedContactIndex ?? 0}
            onSelect={(idx: number) => dispatch(setSelectedContactIndex(idx))}
            onCopy={() => handleCopy(email, `${tooltipKey}-contact-${idx}`)}
            tooltipKey={`${tooltipKey}-contact-${idx}`}
            copiedState={copiedState}
            type={type}
          />
        ));
      }

      if (type === ContactDetailsPlatforms.WHATSAPP) {
        const phonesToShow = index !== undefined ? [verifiedPhones[index]].filter(Boolean) : verifiedPhones;

        return phonesToShow.map((phone: string, idx: number) => (
          <ContactAidraftItem
            key={`${phone} ${idx}`}
            icon={getIcon(type)}
            value={phone || ""}
            index={idx}
            selectedIndex={selectedContactIndex ?? 0}
            onSelect={(idx: number) => dispatch(setSelectedContactIndex(idx))}
            onCopy={() => handleCopy(phone || "", `${tooltipKey}-contact-${idx}`)}
            tooltipKey={`${tooltipKey}-contact-${idx}`}
            copiedState={copiedState}
            type={type}
          />
        ));
      }

      return null;
    };

    const renderCtaContacts = () => {
      if (!cta) return null;

      if (type === ContactDetailsPlatforms.LINKEDIN && cta.linkedin) {
        return (
          <ContactAidraftItem
            icon={getIcon(type)}
            value={cta.linkedin}
            index={0}
            selectedIndex={selectedContactIndex ?? 0}
            onSelect={() => dispatch(setSelectedContactIndex(0))}
            onCopy={() => handleCopy(cta.linkedin || "", `${tooltipKey}-cta`)}
            tooltipKey={`${tooltipKey}-cta`}
            copiedState={copiedState}
            type={type}
          />
        );
      }

      if (type === ContactDetailsPlatforms.EMAIL && cta.email) {
        const emailsToShow = index !== undefined ? [cta.email[index]].filter(Boolean) : cta.email;

        return emailsToShow.map((email: string, idx: number) => (
          <ContactAidraftItem
            key={`${email} ${idx}`}
            icon={getIcon(type)}
            value={email}
            index={idx}
            selectedIndex={selectedContactIndex ?? 0}
            onSelect={(idx: number) => dispatch(setSelectedContactIndex(idx))}
            onCopy={() => handleCopy(email, `${tooltipKey}-cta-${idx}`)}
            tooltipKey={`${tooltipKey}-cta-${idx}`}
            copiedState={copiedState}
            type={type}
          />
        ));
      }

      if (type === ContactDetailsPlatforms.WHATSAPP && cta.phone) {
        const phonesToShow = index !== undefined ? [cta.phone[index]].filter(Boolean) : cta.phone;

        return phonesToShow.map((phone: string, idx: number) => (
          <ContactAidraftItem
            key={`${phone} ${idx}`}
            icon={getIcon(type)}
            value={phone}
            index={idx}
            selectedIndex={selectedContactIndex ?? 0}
            onSelect={(idx: number) => dispatch(setSelectedContactIndex(idx))}
            onCopy={() => handleCopy(phone, `${tooltipKey}-cta-${idx}`)}
            tooltipKey={`${tooltipKey}-cta-${idx}`}
            copiedState={copiedState}
            type={type}
          />
        ));
      }

      return null;
    };

    return (
      <>
        {renderProfileContacts()}
        {renderCtaContacts()}
      </>
    );
  };

  return (
    <div className={Styles.openingNoteSection}>
      <div className={Styles.openingNoteSectionHeader}>
        <div className={Styles.openingNoteSectionHeaderTitle}>
          <img className={Styles.openingNoteSectionHeaderTitleIcon} src={SparkleIcon} alt="sparkle" />
          <span className={Styles.openingNoteSectionHeaderTitleText}>
            Copy Message to{" "}
            {draftModalData && draftModalData.type.slice(0).charAt(0).toUpperCase() + draftModalData.type.slice(1)} Chat
          </span>
        </div>
        <Tooltip
          content={getTooltipContent("message", tooltipKey)}
          placement="top"
          // activated={copiedState[tooltipKey]}
        >
          <button
            className={Styles.openingNoteSectionHeaderCopy}
            onClick={() => {
              if (leadId && shortCode && openingNote) {
                track(CRMEvents.CopiedOpeningMessage, {
                  message: openingNote,
                  leadId,
                  shortCode,
                });
              }
              handleCopy(openingNote, tooltipKey);
            }}
          >
            <img src={CopyIcon} alt="copy" />
          </button>
        </Tooltip>
      </div>

      <div className={Styles.openingNoteSectionMessageContainer}>
        <span className={`${Styles.openingNoteSectionMessage} ${isContacted ? "" : "contacted"}`}>{openingNote}</span>
        {isContacted && draftModalData && (
          <>
            {draftModalData.profile && (
              <div className={Styles.openingNoteSectionProfileContainerWrapper}>
                <div className={Styles.openingNoteSectionProfileContainerWrapperContent}>
                  <div className={Styles.openingNoteSectionProfileContainer}>
                    <span className={Styles.openingNoteSectionProfileContainerTitle}>To</span>
                    <div className={Styles.openingNoteSectionBodyProfileContent}>
                      <Avatar
                        name={fullName || "Unknown"}
                        src={image}
                        size="md"
                        className={Styles.openingNoteSectionBodyProfileImage}
                      />
                      <div className={Styles.openingNoteSectionBodyProfileInfo}>
                        <div className={Styles.openingNoteSectionBodyProfileInfoContent}>
                          <span className={Styles.openingNoteSectionBodyProfileInfoContentName}>{fullName}</span>
                          {isRecommended && (
                            <div className={Styles.openingNoteSectionBodyProfileRecommended}>
                              <span className={Styles.openingNoteSectionBodyProfileRecommendedText}>Recommended</span>
                            </div>
                          )}
                        </div>
                        <span className={Styles.openingNoteSectionBodyProfileInfoRole}>{designation}</span>
                      </div>
                    </div>
                  </div>
                  {renderContactItems()}
                </div>
              </div>
            )}

            {draftModalData.cta && (
              <div className={Styles.openingNoteSectionProfileContainerWrapper}>
                <div className={Styles.openingNoteSectionProfileContainer}>
                  <span className={Styles.openingNoteSectionProfileContainerTitle}>To</span>
                  <div className={Styles.openingNoteSectionBodyProfileContent}>
                    <Avatar
                      name={
                        getDisplayName({
                          first_name: draftModalData.cta.name,
                          linkedin: draftModalData.cta.linkedin,
                        }) || "Unknown"
                      }
                      size="md"
                      className={Styles.openingNoteSectionBodyProfileImage}
                    />
                    <div className={Styles.openingNoteSectionBodyProfileInfo}>
                      <div className={Styles.openingNoteSectionBodyProfileInfoContent}>
                        <span className={Styles.openingNoteSectionBodyProfileInfoContentName}>
                          {getDisplayName({
                            first_name: draftModalData.cta.name,
                            linkedin: draftModalData.cta.linkedin,
                          })}
                        </span>
                        {true && (
                          <div className={Styles.openingNoteSectionBodyProfileRecommended}>
                            <span className={Styles.openingNoteSectionBodyProfileRecommendedText}>Recommended</span>
                          </div>
                        )}
                      </div>
                      <span className={Styles.openingNoteSectionBodyProfileInfoRole}>{draftModalData.cta.title}</span>
                    </div>
                  </div>
                </div>
                {renderContactItems()}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default OpeningNoteSection;
