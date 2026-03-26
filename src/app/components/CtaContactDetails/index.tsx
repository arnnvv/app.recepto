import { useEffect, useMemo, useState } from "react";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";

import { ContactDetailsPlatforms, SalesLeadCTA } from "@app/types";
import ProfileSection from "../ProfileSection";
import OpeningNoteSection from "../OpeningNoteSection";
import ContactItem from "../ContactItem";
import { getDisplayName } from "@utils/data-utils/leads";
import ContactItemSkeleton from "../ContactItem/ContactItemSkeleton";
import ContactEnrichmentLoader from "../../../features/pages/Dashboard/Campaign/components/EnrichmentLoader";
import Tooltip from "@components/Tooltip";
import { useLeadLinkQuery } from "@services/api";
import { handleLeadTime } from "@utils/date";
import { DAY, MINUTE } from "@utils/constants/time";
import Styles from "./index.module.scss";

interface CTAContactDetailsProps {
  activeCTA: SalesLeadCTA;
  isRecommended: boolean;
  openingNote?: string;
  leadId: string;
  shortCode: string;
  mode?: "crm" | "lead-view";
  isContacted?: boolean;
}

const getOnlyNumbers = (value: string) => {
  return value.replace(/\D/g, "");
};

const CTAContactDetails: React.FC<CTAContactDetailsProps> = ({
  activeCTA,
  isRecommended,
  openingNote = "",
  leadId,
  shortCode,
  mode = "crm",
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
  const handleCopy = (text: string, tooltipKey: string) => {
    if (openingNote === "") {
      return;
    }
    copyToClipboard(text);

    setCopiedState({
      ...copiedState,
      [tooltipKey]: true,
    });

    setTimeout(() => {
      setCopiedState({
        ...copiedState,
        [tooltipKey]: false,
      });
    }, 1000);
  };

  const isElapsedSevenMinutes = useMemo(() => {
    if (leadDetails && leadDetails.is_contacted && leadDetails.enrichment_type === "ctas") {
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
    if (leadDetails && leadDetails.is_contacted && leadDetails.enrichment_type === "ctas") {
      const unlockedTime = handleLeadTime(leadDetails.unlocked_at!);
      const currentTime = new Date();
      if (currentTime.getTime() - unlockedTime.getTime() > DAY) {
        return true;
      }
      return false;
    }
    return false;
  }, [leadDetails?.unlocked_at]);

  useEffect(() => {
    if (isTooltipOpen || isHoveringTooltip) {
      const timer = setTimeout(() => {
        setShowTooltip(true);
      }, 200);
      return () => clearTimeout(timer);
    } else if (!isTooltipOpen && !isHoveringTooltip) {
      const timer = setTimeout(() => {
        setShowTooltip(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isTooltipOpen, setShowTooltip, isHoveringTooltip]);
  if (!activeCTA) return null;

  const showLoader = activeCTA.is_enrichment_pending || (!activeCTA.is_cta_available && !isElapsedOneDay);

  return (
    <Tooltip
      content={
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
      }
      placement="right"
      disabled={(mode === "crm" ? true : false) || !showTooltip}
      activated={showTooltip}
    >
      <div className={Styles.ctaContactDetails}>
        <div className={Styles.ctaContactDetailsBody}>
          <ProfileSection
            contact={activeCTA}
            isRecommended={isRecommended}
            name={getDisplayName({
              first_name: activeCTA.name,
              linkedin: activeCTA.linkedin,
            })}
            role={activeCTA.title}
            showLoading={showLoader}
            shortCode={shortCode ?? ""}
            leadId={leadId ?? ""}
            openingNote={openingNote}
          />
          <div className={Styles.ctaContactDetailsContactInfo}>
            {activeCTA.linkedin && (
              <div className={Styles.ctaContactDetailsContactInfoProfileItem}>
                <div className={Styles.ctaContactDetailsContactInfoProfileItemHeader}>
                  <span className={Styles.ctaContactDetailsContactInfoProfileItemContentTitle}>LinkedIn Profiles</span>

                  <span className={Styles.ctaContactDetailsContactInfoProfileItemContentTitle}>Draft AI Pitch</span>
                </div>
                <ContactItem
                  activeContact={activeCTA}
                  displayValue={activeCTA.linkedin}
                  contactValue={activeCTA.linkedin}
                  type={ContactDetailsPlatforms.LINKEDIN}
                  link={activeCTA.linkedin}
                  index={0}
                  verified={true}
                  name={activeCTA.name}
                  leadId={leadId}
                  shortCode={shortCode}
                  copiedState={copiedState}
                  handleCopy={handleCopy}
                  openingMessage={openingNote}
                  setIsTooltipOpen={setIsTooltipOpen}
                />
              </div>
            )}

            {activeCTA.phone &&
              activeCTA.phone?.length !== 0 &&
              activeCTA.phone?.map((phone, idx) => (
                <div className={Styles.ctaContactDetailsContactInfoProfileItem} key={`${phone}-${idx}`}>
                  <div className={Styles.ctaContactDetailsContactInfoProfileItemHeader}>
                    <span className={Styles.ctaContactDetailsContactInfoProfileItemContentTitle}>
                      {idx === 0 && "Phone Numbers"}
                    </span>

                    {!activeCTA.linkedin && (
                      <span className={Styles.ctaContactDetailsContactInfoProfileItemContentTitle}>
                        {idx === 0 && "Draft AI Pitch"}
                      </span>
                    )}
                  </div>
                  <ContactItem
                    activeContact={activeCTA}
                    displayValue={phone}
                    contactValue={phone}
                    link={`https://wa.me/${getOnlyNumbers(phone)}?text=${encodeURIComponent(openingNote || "")}`}
                    type={ContactDetailsPlatforms.WHATSAPP}
                    index={idx}
                    verified={true}
                    name={activeCTA.name}
                    leadId={leadId}
                    shortCode={shortCode}
                    copiedState={copiedState}
                    handleCopy={handleCopy}
                    openingMessage={openingNote}
                    setIsTooltipOpen={setIsTooltipOpen}
                  />
                </div>
              ))}

            {activeCTA.email &&
              activeCTA.email?.length !== 0 &&
              activeCTA.email?.map((email, idx) => (
                <div className={Styles.ctaContactDetailsContactInfoProfileItem} key={`${email}-${idx}`}>
                  <div className={Styles.ctaContactDetailsContactInfoProfileItemHeader}>
                    <span className={Styles.ctaContactDetailsContactInfoProfileItemContentTitle}>
                      {idx === 0 && "Emails"}
                    </span>

                    {!(activeCTA.linkedin || activeCTA.phone) && (
                      <span className={Styles.ctaContactDetailsContactInfoProfileItemContentTitle}>
                        {idx === 0 && "Draft AI Pitch"}
                      </span>
                    )}
                  </div>
                  <ContactItem
                    activeContact={activeCTA}
                    displayValue={email}
                    contactValue={email}
                    link={`mailto:${email}?body=${encodeURIComponent(openingNote || "")}`}
                    type={ContactDetailsPlatforms.EMAIL}
                    index={idx}
                    verified={true}
                    name={activeCTA.name}
                    leadId={leadId}
                    shortCode={shortCode}
                    copiedState={copiedState}
                    handleCopy={handleCopy}
                    openingMessage={openingNote}
                    setIsTooltipOpen={setIsTooltipOpen}
                  />
                </div>
              ))}

            {showLoader && (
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

export default CTAContactDetails;
