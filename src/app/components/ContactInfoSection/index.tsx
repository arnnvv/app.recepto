import { EnrichedPersona, EnrichedSocialProfile, ContactDetailsPlatforms, User } from "@app/types";
import ContactItem from "../ContactItem";
import Styles from "./index.module.scss";

interface ContactInfoSectionProps {
  title: string;
  items: Array<EnrichedSocialProfile | string>;
  type: ContactDetailsPlatforms;
  activeContact: EnrichedPersona;
  fullName: string;
  leadId?: string;
  shortCode?: string;
  copiedState: Record<string, boolean>;
  handleCopy: (text: string, tooltipKey: string) => void;
  openingNote: string;
  sourceUsers?: User[];
  setIsTooltipOpen: (isOpen: boolean) => void;
  showDraftPitch?: boolean;
  sourceSlackWorkspace?: string;
}

const getOnlyNumbers = (value: string) => {
  return value.replace(/\D/g, "");
};

const ContactInfoSection: React.FC<ContactInfoSectionProps> = ({
  title,
  items,
  type,
  activeContact,
  fullName,
  leadId,
  shortCode,
  copiedState,
  handleCopy,
  openingNote,
  sourceUsers,
  setIsTooltipOpen,
  sourceSlackWorkspace,
  showDraftPitch = false,
}) => {
  if (!items?.length) return null;

  return (
    <div className={Styles.contactInfoSection}>
      <div className={Styles.contactInfoSectionProfileItem}>
        <div className={Styles.contactInfoSectionProfileItemHeader}>
          <span className={Styles.contactInfoSectionProfileItemContentTitle}>{title}</span>
          {showDraftPitch && <span className={Styles.contactInfoSectionProfileItemContentTitle}>Draft AI Pitch</span>}
        </div>
        {items.map((item, idx) => {
          const isSocialProfile = typeof item !== "string";
          const displayValue = isSocialProfile
            ? type === ContactDetailsPlatforms.SLACK
              ? (sourceSlackWorkspace ?? (item.url || ""))
              : item.url || ""
            : item;

          const contactValue = isSocialProfile
            ? type === ContactDetailsPlatforms.SLACK
              ? item.platform_id || ""
              : item.url || ""
            : item;

          const platformId = isSocialProfile ? item.platform_id || "" : item;

          return (
            <ContactItem
              key={`${platformId}-${idx}`}
              activeContact={activeContact}
              displayValue={displayValue}
              contactValue={contactValue}
              type={type}
              link={
                type === ContactDetailsPlatforms.WHATSAPP
                  ? `https://wa.me/${getOnlyNumbers(displayValue)}?text=${encodeURIComponent(openingNote || "")}`
                  : type === ContactDetailsPlatforms.EMAIL
                    ? `mailto:${displayValue}?body=${encodeURIComponent(openingNote || "")}`
                    : displayValue
              }
              index={idx}
              verified={type !== ContactDetailsPlatforms.SLACK && type !== ContactDetailsPlatforms.X}
              name={fullName}
              leadId={leadId}
              shortCode={shortCode}
              copiedState={copiedState}
              handleCopy={handleCopy}
              openingMessage={openingNote}
              sourceUsers={sourceUsers}
              setIsTooltipOpen={setIsTooltipOpen}
            />
          );
        })}
      </div>
    </div>
  );
};

export default ContactInfoSection;
