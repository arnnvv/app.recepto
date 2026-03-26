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
};

const ContactTag = ({ type, count }: ContactTagProps) => {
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
  return (
    <div className={Styles.contactTag}>
      <img className={Styles.contactTagIcon} src={getIcon(type)} alt={type} />
      <span className={Styles.contactTagType}>
        {type !== "X" && type.slice(0, 1).toUpperCase() + type.slice(1).toLowerCase()}
        {type === "X" && type}
      </span>
      {count > 1 && <span className={Styles.contactTagCount}>{count}</span>}
    </div>
  );
};

export default ContactTag;
