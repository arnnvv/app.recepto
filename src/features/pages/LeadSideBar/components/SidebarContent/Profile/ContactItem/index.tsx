import Styles from "./index.module.scss";
import LinkedInIcon from "@assets/icons/new/linkedin-dark-gray.svg";
import PhoneIcon from "@assets/icons/new/phone-gray.svg";
import XIcon from "@assets/icons/new/x.svg";
import EmailIcon from "@assets/icons/new/mail-darkgray.svg";
import SlackIcon from "@assets/icons/new/slack.svg";
import CopyIcon from "@assets/icons/leadsidebar/copy-icon.svg";
import { Send } from "lucide-react";
import Tooltip from "@components/Tooltip";
import { track } from "@services/analytics/mixpanel";
import { CRMEvents } from "@utils/constants/mixpanel-events";

type ContactType = "linkedin" | "email" | "phone" | "X" | "slack" | "twitter";

type ContactItemProps = {
  type: ContactType;
  value: string;
  index: number;
  copiedState: Record<string, boolean>;
  sourceSlackWorkspace?: string;
  handleCopy: (text: string, tooltipKey: string) => void;
  onOpenDraftMessage?: (method: "email" | "linkedin") => void;
};

const getOnlyNumbers = (value: string) => {
  return value.replace(/\D/g, "");
};

const ContactItem = ({
  type,
  value,
  sourceSlackWorkspace,
  copiedState,
  index,
  handleCopy,
  onOpenDraftMessage,
}: ContactItemProps) => {
  const confirmExternalNavigation = (url: string): boolean => {
    return window.confirm(`You are about to open an external link:\n${url}\n\nDo you want to continue?`);
  };

  const openExternalUrl = () => {
    let urlToOpen = "";

    if (type === "email") {
      urlToOpen = `mailto:${value}`;
    } else if (type === "phone") {
      urlToOpen = `https://wa.me/${getOnlyNumbers(value)}`;
    } else if (type === "linkedin") {
      const linkedinUrl = value.startsWith("http") ? value : `https://www.linkedin.com/in/${value}`;
      urlToOpen = linkedinUrl;
    } else if (type === "X" || type === "twitter") {
      const xUrl = value.startsWith("http") ? value : `https://x.com/${value}`;
      urlToOpen = xUrl;
    } else if (type === "slack") {
      urlToOpen = value;
    }

    if (!urlToOpen) return;

    if (!confirmExternalNavigation(urlToOpen)) {
      return;
    }

    window.open(urlToOpen, "_blank");
  };

  const handleRowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const isEmailOrLinkedIn = type === "email" || type === "linkedin";
    if (isEmailOrLinkedIn && onOpenDraftMessage) {
      onOpenDraftMessage(type);
    } else {
      openExternalUrl();
    }
  };

  const getTooltipContent = (label: string, tooltipKey: string): JSX.Element => (
    <div
      style={{
        padding: "0.25rem 0.5rem",
        borderRadius: "8px",
        color: "#8e97ab",
        background: "white",
      }}
    >
      {copiedState[tooltipKey] ? "Copied!" : `Copy ${label}`}
    </div>
  );

  const tooltipKey = `${type}-${value}-${index}`;

  const getIcon = (contactType: ContactType) => {
    switch (contactType) {
      case "linkedin":
        return LinkedInIcon;
      case "email":
        return EmailIcon;
      case "phone":
        return PhoneIcon;
      case "X":
        return XIcon;
      case "twitter":
        return XIcon;
      case "slack":
        return SlackIcon;
    }
  };

  const getCopyValue = (type: ContactType, value: string) => {
    if (type === "email") {
      return "mailto:" + value;
    } else if (type === "phone") {
      return "wa.me/" + value;
    } else if (type === "linkedin") {
      return "https://www.linkedin.com/in/" + value;
    } else if (type === "X" || type === "twitter") {
      return "https://x.com/" + value;
    } else if (type === "slack") {
      return sourceSlackWorkspace ? sourceSlackWorkspace : value;
    }
    return value;
  };
  const isLinkType =
    type === "email" ||
    type === "linkedin" ||
    type === "phone" ||
    type === "X" ||
    type === "twitter" ||
    type === "slack";

  const showDraftBtn = (type === "email" || type === "linkedin") && onOpenDraftMessage;

  const rowContent = (
    <>
      <div className={Styles.contactItemContainer}>
        <img className={Styles.contactItemIcon} src={getIcon(type)} alt={type} />
        <div className={Styles.contactItemValueWrapper}>
          {isLinkType ? (
            <button
              type="button"
              className={Styles.contactItemValueLink}
              onClick={(e) => {
                e.stopPropagation();
                openExternalUrl();
              }}
            >
              {sourceSlackWorkspace ? sourceSlackWorkspace : value}
            </button>
          ) : (
            <div className={Styles.contactItemValue}>{sourceSlackWorkspace ? sourceSlackWorkspace : value}</div>
          )}
        </div>
      </div>

      <div className={Styles.contactItemActions}>
        {showDraftBtn && (
          <Tooltip content="Draft with AI" placement="top">
            <button
              type="button"
              className={Styles.contactItemSendBtn}
              onClick={(e) => {
                e.stopPropagation();
                onOpenDraftMessage?.(type);
              }}
            >
              <Send size={14} strokeWidth={2.2} />
            </button>
          </Tooltip>
        )}
        <Tooltip content={getTooltipContent(type, tooltipKey)} placement="top">
          <button
            type="button"
            className={Styles.contactItemCopyBtn}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();

              if (type === "email") {
                track(CRMEvents.CopiedEmail, {
                  email: value,
                });
              } else if (type === "phone") {
                track(CRMEvents.CopiedPhone, {
                  phone: value,
                });
              }

              handleCopy(getCopyValue(type, value), tooltipKey);
            }}
          >
            <img src={CopyIcon} alt="copy-icon" />
          </button>
        </Tooltip>
      </div>
    </>
  );

  return (
    <div className={Styles.contactItem} onClick={handleRowClick}>
      {rowContent}
    </div>
  );
};

export default ContactItem;
