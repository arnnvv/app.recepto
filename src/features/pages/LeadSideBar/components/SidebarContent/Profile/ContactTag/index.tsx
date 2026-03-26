import Styles from "./index.module.scss";
import LinkedInIcon from "@assets/icons/new/linkedin-dark-gray.svg";
import PhoneIcon from "@assets/icons/new/phone-gray.svg";
import XIcon from "@assets/icons/new/x.svg";
import EmailIcon from "@assets/icons/new/mail-darkgray.svg";
import SlackIcon from "@assets/icons/new/slack.svg";

type ContactType = "linkedin" | "email" | "phone" | "X" | "slack";

type ContactTagProps = {
  type: ContactType;
  count: number;
  value?: string;
};

const ContactTag = ({ type, count, value }: ContactTagProps) => {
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
      case "slack":
        return SlackIcon;
    }
  };

  const formatValue = (val: string | undefined, contactType: ContactType) => {
    if (!val) return null;
    if (contactType === "email") return val;
    if (contactType === "phone") return val;
    if (contactType === "linkedin") return val;
    if (contactType === "X") return val;
    if (contactType === "slack") return val;
    return val;
  };

  return (
    <div className={Styles.contactTag}>
      <img className={Styles.contactTagIcon} src={getIcon(type)} alt={type} />
      {value ? (
        <span className={Styles.contactTagValue}>{formatValue(value, type)}</span>
      ) : (
        <span className={Styles.contactTagType}>
          {type !== "X" && type.slice(0, 1).toUpperCase() + type.slice(1).toLowerCase()}
        </span>
      )}
      {count > 1 && <span className={Styles.contactTagCount}>+{count - 1}</span>}
    </div>
  );
};

export default ContactTag;
