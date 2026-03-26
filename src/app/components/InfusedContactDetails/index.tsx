import { useEffect, useState, useMemo, useCallback } from "react";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import { EnrichedPersona, ContactDetailsPlatforms, User } from "@app/types";
import ProfileSection from "../ProfileSection";
import OpeningNoteSection from "../OpeningNoteSection";
import ContactEnrichmentLoader from "../../../features/pages/Dashboard/Campaign/components/EnrichmentLoader";
import { getDisplayName, getLinkedinFromEnrichedPersona } from "@utils/data-utils/leads";
import ContactItemSkeleton from "../ContactItem/ContactItemSkeleton";
import Tooltip from "@components/Tooltip";
import { useLeadLinkQuery } from "@services/api";
import { handleLeadTime } from "@utils/date";
import { DAY, MINUTE } from "@utils/constants/time";
import ContactInfoSection from "../ContactInfoSection";
import Styles from "./index.module.scss";

interface InfusedContactDetailsProps {
  activeContact: EnrichedPersona;
  activeIndex?: number;
  openingNote?: string;
  leadId?: string;
  shortCode?: string;
  mode?: "crm" | "lead-view";
  sourceSlackWorkspace?: string;
  sourceUsers?: User[];
  isRipple?: boolean;
  isContacted?: boolean;
  setIsTooltipOpen?: (isOpen: boolean) => void;
  isRecommended?: boolean;
}

const InfusedContactDetails: React.FC<InfusedContactDetailsProps> = ({
  activeContact,
  openingNote = "",
  leadId,
  shortCode,
  isRipple,
  sourceSlackWorkspace,
  sourceUsers,
  mode = "crm",
  isRecommended,
}) => {
  const [copiedState, setCopiedState] = useState<Record<string, boolean>>({});
  const { copyToClipboard } = useCopyToClipboard();
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isHoveringTooltip, setIsHoveringTooltip] = useState(false);
  const { data: leadDetails } = useLeadLinkQuery(
    {
      short_code: shortCode ?? "",
    },
    {
      skip: !shortCode || mode !== "crm",
    }
  );

  const handleCopy = useCallback(
    (text: string, tooltipKey: string) => {
      if (!text && openingNote === "") return;

      copyToClipboard(text);
      setCopiedState((prev) => ({
        ...prev,
        [tooltipKey]: true,
      }));

      setTimeout(() => {
        setCopiedState((prev) => ({
          ...prev,
          [tooltipKey]: false,
        }));
      }, 1000);
    },
    [copyToClipboard, openingNote]
  );

  if (!activeContact) return null;

  const profile = activeContact.profile;
  const profileLinkedin = getLinkedinFromEnrichedPersona(profile);
  const fullName = getDisplayName({
    first_name: profile?.first_name,
    middle_name: profile?.middle_name,
    last_name: profile?.last_name,
    linkedin: profileLinkedin,
  });
  const image = profile?.images?.[0] ?? undefined;
  const designation = profile?.current_employment?.designation;

  const isElapsedSevenMinutes = useMemo(() => {
    if (leadDetails && leadDetails.is_contacted && leadDetails.enrichment_type === "infuse") {
      const unlockedTime = handleLeadTime(leadDetails.unlocked_at!);
      const currentTime = new Date();
      if (currentTime.getTime() - unlockedTime.getTime() > 7 * MINUTE) {
        return true;
      }
      return false;
    }
    return false;
  }, [leadDetails?.unlocked_at]);

  const isElapsedOneDay = useMemo(() => {
    if (leadDetails && leadDetails.is_contacted && leadDetails.enrichment_type === "infuse") {
      const unlockedTime = handleLeadTime(leadDetails.unlocked_at!);
      const currentTime = new Date();
      if (currentTime.getTime() - unlockedTime.getTime() > DAY) {
        return true;
      }
      return false;
    }
    return false;
  }, [leadDetails?.unlocked_at]);

  const showLoader = activeContact?.is_enrichment_pending || (!activeContact?.is_cta_available && !isElapsedOneDay);

  const verifiedProfiles = useMemo(
    () => ({
      linkedin:
        profile.contact?.verified_social_profiles?.filter(
          (prof) => prof.platform === ContactDetailsPlatforms.LINKEDIN
        ) || [],
      slack:
        profile.contact?.verified_social_profiles?.filter((prof) => prof.platform === ContactDetailsPlatforms.SLACK) ||
        [],
      x: profile.contact?.verified_social_profiles?.filter((prof) => prof.platform === ContactDetailsPlatforms.X) || [],
      phones: profile.contact?.verified_phone_numbers || [],
      emails: profile.contact?.verified_emails || [],
    }),
    [profile.contact]
  );

  useEffect(() => {
    if (isTooltipOpen || isHoveringTooltip) {
      const timer = setTimeout(() => setShowTooltip(true), 200);
      return () => clearTimeout(timer);
    } else {
      const timer = setTimeout(() => setShowTooltip(false), 500);
      return () => clearTimeout(timer);
    }
  }, [isTooltipOpen, isHoveringTooltip]);

  const tooltipContent = useMemo(
    () => (
      <div
        style={{
          width: "400px",
          backgroundColor: "white",
          borderRadius: "8px",
        }}
        onMouseEnter={() => setIsHoveringTooltip(true)}
        onMouseLeave={() => setIsHoveringTooltip(false)}
      >
        <OpeningNoteSection
          openingNote={openingNote}
          copiedState={copiedState}
          handleCopy={handleCopy}
          tooltipKey="opening-note-infused"
          leadId={leadId}
          shortCode={shortCode}
          isContacted={false}
        />
      </div>
    ),
    [openingNote, copiedState, handleCopy, leadId, shortCode]
  );

  return (
    <Tooltip
      content={tooltipContent}
      placement="right"
      disabled={mode === "crm" || !showTooltip}
      activated={showTooltip}
    >
      <div className={Styles.infusedContactDetails}>
        <div className={`${Styles.infusedContactDetailsBody} ${showLoader ? "loader" : ""}`}>
          <ProfileSection
            name={fullName}
            image={image}
            role={designation}
            showLoading={showLoader}
            shortCode={shortCode ?? ""}
            leadId={leadId ?? ""}
            openingNote={openingNote}
            isRecommended={isRecommended}
            contact={activeContact}
          />
          <div className={Styles.infusedContactDetailsContactInfo}>
            <ContactInfoSection
              title="LinkedIn Profiles"
              items={verifiedProfiles.linkedin}
              type={ContactDetailsPlatforms.LINKEDIN}
              activeContact={activeContact}
              fullName={fullName}
              leadId={leadId}
              shortCode={shortCode}
              copiedState={copiedState}
              handleCopy={handleCopy}
              openingNote={openingNote}
              sourceUsers={sourceUsers}
              setIsTooltipOpen={setIsTooltipOpen}
              showDraftPitch={true}
            />

            <ContactInfoSection
              title="Phone Numbers"
              items={verifiedProfiles.phones}
              type={ContactDetailsPlatforms.WHATSAPP}
              activeContact={activeContact}
              fullName={fullName}
              leadId={leadId}
              shortCode={shortCode}
              copiedState={copiedState}
              handleCopy={handleCopy}
              openingNote={openingNote}
              sourceUsers={sourceUsers}
              setIsTooltipOpen={setIsTooltipOpen}
              showDraftPitch={!verifiedProfiles.linkedin.length}
            />

            <ContactInfoSection
              title="Emails"
              items={verifiedProfiles.emails}
              type={ContactDetailsPlatforms.EMAIL}
              activeContact={activeContact}
              fullName={fullName}
              leadId={leadId}
              shortCode={shortCode}
              copiedState={copiedState}
              handleCopy={handleCopy}
              openingNote={openingNote}
              sourceUsers={sourceUsers}
              setIsTooltipOpen={setIsTooltipOpen}
              showDraftPitch={!verifiedProfiles.linkedin.length && !verifiedProfiles.phones.length}
            />

            {!isRipple && sourceSlackWorkspace && (
              <ContactInfoSection
                title="Other Contacts"
                items={verifiedProfiles.slack}
                type={ContactDetailsPlatforms.SLACK}
                activeContact={activeContact}
                fullName={fullName}
                leadId={leadId}
                sourceSlackWorkspace={sourceSlackWorkspace}
                shortCode={shortCode}
                copiedState={copiedState}
                handleCopy={handleCopy}
                openingNote={openingNote}
                sourceUsers={sourceUsers}
                setIsTooltipOpen={setIsTooltipOpen}
                showDraftPitch={
                  !verifiedProfiles.linkedin.length &&
                  !verifiedProfiles.phones.length &&
                  !verifiedProfiles.emails.length
                }
              />
            )}

            <ContactInfoSection
              title="Other Contacts"
              items={verifiedProfiles.x}
              type={ContactDetailsPlatforms.X}
              activeContact={activeContact}
              fullName={fullName}
              leadId={leadId}
              shortCode={shortCode}
              copiedState={copiedState}
              handleCopy={handleCopy}
              openingNote={openingNote}
              sourceUsers={sourceUsers}
              setIsTooltipOpen={setIsTooltipOpen}
              showDraftPitch={
                !verifiedProfiles.linkedin.length &&
                !verifiedProfiles.slack.length &&
                !verifiedProfiles.phones.length &&
                !verifiedProfiles.emails.length
              }
            />

            {showLoader && !isElapsedSevenMinutes && (
              <>
                <ContactItemSkeleton />
                <ContactItemSkeleton />
              </>
            )}
          </div>
          {showLoader && mode === "crm" && <ContactEnrichmentLoader isLong={isElapsedSevenMinutes} />}
        </div>
      </div>
    </Tooltip>
  );
};

export default InfusedContactDetails;
