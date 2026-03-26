import { useState, useRef, useEffect } from "react";
import Styles from "./index.module.scss";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import WhatsAppIcon from "@assets/icons/new/whatsapp.svg";
import GmailIcon from "@assets/icons/new/gmail.svg";
import SlackIcon from "@assets/icons/new/slack.svg";
import AiDraftIcon from "@assets/icons/new/ai-draft.svg";
import DrownArrow from "@assets/icons/new/down-arrow-white.svg";
import { EnrichedPersona, ContactDetailsPlatforms, SalesLeadCTA } from "@app/types";
import { useDispatch } from "react-redux";
import { openDraftModal } from "@store/slices/lead-sidebar";
import XIcon from "@assets/icons/new/x.svg";
import { useRequestLeadOpeningNoteMutation } from "@services/api/backend/leads";
import { showToast } from "@components/CustomToast";

const DropdownItem = [
  {
    icon: LinkedInIcon,
    type: ContactDetailsPlatforms.LINKEDIN,
  },
  {
    icon: WhatsAppIcon,
    type: ContactDetailsPlatforms.WHATSAPP,
  },
  {
    icon: GmailIcon,
    type: ContactDetailsPlatforms.EMAIL,
  },
  {
    icon: SlackIcon,
    type: ContactDetailsPlatforms.SLACK,
  },
  {
    icon: XIcon,
    type: ContactDetailsPlatforms.X,
  },
];

interface DraftDropdownProps {
  contact: EnrichedPersona | SalesLeadCTA;
  shortCode: string;
  leadId: string;
  openingNote?: string;
}

const DraftDropdown = ({ contact, shortCode, leadId, openingNote }: DraftDropdownProps) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const dispatch = useDispatch();
  const [requestLeadOpeningNote] = useRequestLeadOpeningNoteMutation();

  const isCTA = contact.type === "people";

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !(dropdownRef.current as any).contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const hasSocialProfile = (platform: string) =>
    isCTA
      ? (contact as SalesLeadCTA)?.linkedin
      : (contact as EnrichedPersona)?.profile?.contact?.verified_social_profiles?.some(
          (profile: any) => profile.platform?.toLowerCase() === platform.toLowerCase()
        );

  const hasWhatsApp = () => {
    if (isCTA) {
      const ctaContact = contact as SalesLeadCTA;
      return Array.isArray(ctaContact?.phone) && ctaContact.phone.length > 0;
    }
    const personaContact = contact as EnrichedPersona;
    return (
      Array.isArray(personaContact?.profile?.contact?.verified_phone_numbers) &&
      personaContact.profile.contact.verified_phone_numbers.length > 0
    );
  };

  const hasGmail = () => {
    if (isCTA) {
      const ctaContact = contact as SalesLeadCTA;
      return Array.isArray(ctaContact?.email) && ctaContact.email.length > 0;
    }
    const personaContact = contact as EnrichedPersona;
    return (
      Array.isArray(personaContact?.profile?.contact?.verified_emails) &&
      personaContact.profile.contact.verified_emails.length > 0
    );
  };

  const filteredDropdownItems = DropdownItem.filter((item) => {
    if (item.type === ContactDetailsPlatforms.LINKEDIN) return hasSocialProfile("linkedin");
    if (item.type === ContactDetailsPlatforms.SLACK && !isCTA) return hasSocialProfile("slack");
    if (item.type === ContactDetailsPlatforms.X && !isCTA) return hasSocialProfile("X");
    if (item.type === ContactDetailsPlatforms.WHATSAPP) return hasWhatsApp();
    if (item.type === ContactDetailsPlatforms.EMAIL) return hasGmail();
    return false;
  });

  const getContact = (type: ContactDetailsPlatforms) => {
    if (type === ContactDetailsPlatforms.LINKEDIN)
      return (contact as EnrichedPersona).profile?.contact?.verified_social_profiles?.filter(
        (profile: any) => profile.platform?.toLowerCase() === "linkedin"
      )[0].url;
    if (type === ContactDetailsPlatforms.SLACK)
      return (contact as EnrichedPersona).profile?.contact?.verified_social_profiles?.filter(
        (profile: any) => profile.platform?.toLowerCase() === "slack"
      )[0].url;
    if (type === ContactDetailsPlatforms.X)
      return (contact as EnrichedPersona).profile?.contact?.verified_social_profiles?.filter(
        (profile: any) => profile.platform?.toLowerCase() === "x"
      )[0].url;
    if (type === ContactDetailsPlatforms.WHATSAPP)
      return (contact as EnrichedPersona).profile?.contact?.verified_phone_numbers?.[0];
    if (type === ContactDetailsPlatforms.EMAIL)
      return (contact as EnrichedPersona).profile?.contact?.verified_emails?.[0];
  };

  const handleOpenDraftModal = async (item: any) => {
    if (isCTA) {
      showToast.error("You can't generate a opening note for it.");
      return;
    }
    dispatch(
      openDraftModal({
        profile: contact as EnrichedPersona,
        type: item.type,
      })
    );
    const contactOfSelectedType = getContact(item.type);
    if (!openingNote) {
      await requestLeadOpeningNote({
        short_code: shortCode,
        lead_id: leadId,
        persona_id: (contact as EnrichedPersona).id,
        contact: contactOfSelectedType ?? "",
        platform: item.type,
      });
    }
  };

  return (
    <div className={Styles.draftDropdown} ref={dropdownRef}>
      <button className={Styles.draftDropdownButton} onClick={() => setOpen((o) => !o)}>
        <img className={Styles.draftDropdownButtonAiDraftIcon} src={AiDraftIcon} alt="AI Draft" />
        <span className={Styles.draftDropdownButtonText}>Draft AI Pitch</span>
        <img className={Styles.draftDropdownButtonDownArrowIcon} src={DrownArrow} alt="Down Arrow" />
      </button>
      {open && (
        <div className={Styles.draftDropdownMenu}>
          {filteredDropdownItems.map((item) => (
            <div
              className={Styles.draftDropdownMenuItem}
              key={item.type}
              onClick={() => {
                handleOpenDraftModal(item);
              }}
            >
              Generate draft
              <img src={item.icon} alt={item.type} className={Styles.draftDropdownMenuItemIcon} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DraftDropdown;
