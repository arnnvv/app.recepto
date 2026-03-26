import React from "react";
import { Phone } from "lucide-react";
import Tooltip from "@components/Tooltip";
import { track } from "@services/analytics/mixpanel";
import { CRMEvents } from "@utils/constants/mixpanel-events";
import ContactActionButton from "../ContactActionButton";
import SlackIcon from "@assets/icons/new/slack.svg";
import Styles from "./index.module.scss";
import { EnrichedPersona, ContactDetailsPlatforms, SalesLeadCTA, User } from "@app/types";
import LeadAgents from "@components/LeadAgent";
import LinkedinIcon from "@assets/icons/new/linkedin-dark-gray.svg";
import XIcon from "@assets/icons/new/x.svg";
import VerifiedIcon from "@assets/icons/new/done.svg";
import CopyIcon from "@assets/icons/new/copy-icon.svg";
import EmailIcon from "@assets/icons/new/gmail-gray.svg";

interface ContactItemProps {
  activeContact: EnrichedPersona | SalesLeadCTA;
  displayValue: string;
  contactValue: string;
  link: string;
  type: ContactDetailsPlatforms;
  index: number;
  verified?: boolean;
  name?: string;
  leadId?: string;
  shortCode?: string;
  copiedState: Record<string, boolean>;
  handleCopy: (text: string, tooltipKey: string) => void;
  openingMessage?: string;
  sourceUsers?: User[];
  setIsTooltipOpen?: (isOpen: boolean) => void;
}

const ContactItem: React.FC<ContactItemProps> = ({
  activeContact,
  displayValue,
  contactValue,
  link,
  type,
  index,
  name = "",
  leadId,
  shortCode,
  copiedState,
  handleCopy,
  openingMessage,
  sourceUsers,
  setIsTooltipOpen,
}) => {
  const getTooltipContent = (label: string, tooltipKey: string): JSX.Element => (
    <div
      style={{
        padding: "0.25rem 0.5rem",
        borderRadius: "8px",
        color: "#8e97ab",
        background: "white",
      }}
    >
      {copiedState[tooltipKey] ? "Copied!" : tooltipKey.startsWith("linkedin") ? `Open ${label}` : `Copy ${label}`}
    </div>
  );

  const tooltipKey = `${type}-${index}-${displayValue}`;
  // remove htttps://www.
  const cleanedValue = (value: string) => {
    if (type === ContactDetailsPlatforms.LINKEDIN) {
      return value.replace("https://www.", "");
    }
    return value;
  };

  return (
    <div className={Styles.contactItem} key={`${type}-${displayValue}`}>
      <div className={Styles.contactItemContactItems}>
        <div className={Styles.contactItemContactItem}>
          <span className={Styles.contactItemContactItemValue}>
            {type === ContactDetailsPlatforms.EMAIL ? (
              <img src={EmailIcon} alt="Email" width={18} height={18} />
            ) : type === ContactDetailsPlatforms.WHATSAPP ? (
              <Phone fill="#757575" color="#757575" size={18} strokeWidth={0} />
            ) : type === ContactDetailsPlatforms.SLACK ? (
              <img src={SlackIcon} alt="Slack" width={18} height={18} />
            ) : type === ContactDetailsPlatforms.LINKEDIN ? (
              <img src={LinkedinIcon} alt="Linkedin" width={22} height={22} />
            ) : type === ContactDetailsPlatforms.X ? (
              <img src={XIcon} alt="x" width={18} height={18} />
            ) : null}
            <span className={Styles.contactItemContactItemValue}>
              {cleanedValue(displayValue)}{" "}
              {<img className={Styles.contactItemContactItemVerifiedIcon} src={VerifiedIcon} alt="Verified" />}
            </span>
          </span>
          {type === ContactDetailsPlatforms.SLACK ? (
            <LeadAgents isRipple={false} leadAgents={sourceUsers} />
          ) : (
            <Tooltip content={getTooltipContent(type, tooltipKey)} placement="top" activated={copiedState[tooltipKey]}>
              <button
                className={Styles.contactItemModalFollowupHeaderCopy}
                onClick={() => {
                  if (type === ContactDetailsPlatforms.EMAIL) {
                    track(CRMEvents.CopiedEmail, {
                      email: displayValue,
                      name,
                      leadId,
                      shortCode,
                    });
                  } else if (type === ContactDetailsPlatforms.WHATSAPP) {
                    track(CRMEvents.CopiedPhone, {
                      phone: displayValue,
                      name,
                      leadId,
                      shortCode,
                    });
                  }
                  handleCopy(displayValue, tooltipKey);
                }}
              >
                <img src={CopyIcon} alt="copy" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      <ContactActionButton
        activeContact={activeContact}
        type={type}
        contact={contactValue}
        link={link}
        index={index}
        shortCode={shortCode ?? ""}
        leadId={leadId ?? ""}
        openingMessage={openingMessage}
        setIsTooltipOpen={setIsTooltipOpen}
      />
    </div>
  );
};

export default ContactItem;
