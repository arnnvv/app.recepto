import Styles from "./index.module.scss";
import LinkedInIcon from "@assets/icons/new/linkedin-dark-gray.svg";
import PhoneIcon from "@assets/icons/new/phone-gray.svg";
import EmailIcon from "@assets/icons/new/mail-darkgray.svg";
import CopyIcon from "@assets/icons/leadsidebar/copy-icon.svg";
import Tooltip from "@components/Tooltip";
import { useState } from "react";

type ContactType = "linkedin" | "email" | "phone";

type ContactItemProps = {
  type: ContactType;
  value: string;
  index: number;
  copiedState: Record<string, boolean>;
  handleCopy: (text: string, tooltipKey: string) => void;
  compact?: boolean;
};

const getOnlyNumbers = (value: string) => {
  return value.replace(/\D/g, "");
};

const ContactItem = ({ type, value, copiedState, index, handleCopy, compact = false }: ContactItemProps) => {
  const [isHover, setIsHover] = useState(false);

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
    }
  };

  const getCopyValue = (type: ContactType, value: string) => {
    if (type === "email") {
      return "mailto:" + value;
    } else if (type === "phone") {
      return "wa.me/" + value;
    } else if (type === "linkedin") {
      return "https://www.linkedin.com/in/" + value;
    }
    return value;
  };

  return (
    <div
      className={`${Styles.contactItem} ${compact ? Styles.contactItemCompact : ""}`}
      onMouseEnter={() => setIsHover(true)}
      onMouseLeave={() => setIsHover(false)}
      onClick={() => {
        if (type === "email") {
          window.open(`mailto:${value}`, "_blank");
        } else if (type === "phone") {
          window.open(`https://wa.me/${getOnlyNumbers(value)}`, "_blank");
        } else if (type === "linkedin") {
          const linkedinUrl = value.startsWith("http") ? value : `https://www.linkedin.com/in/${value}`;
          window.open(linkedinUrl, "_blank");
        }
      }}
    >
      <div className={Styles.contactItemContainer}>
        <img className={Styles.contactItemIcon} src={getIcon(type)} alt={type} />
        <div className={Styles.contactItemValue}>{value}</div>
      </div>

      {!compact && (
        <Tooltip content={getTooltipContent(type, tooltipKey)} placement="top">
          <button
            className={`${Styles.contactItemCopyBtn} ${!isHover ? Styles.hidden : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleCopy(getCopyValue(type, value), tooltipKey);
            }}
          >
            <img src={CopyIcon} alt="copy-icon" />
          </button>
        </Tooltip>
      )}
    </div>
  );
};

export default ContactItem;
