import Styles from "./index.module.scss";
import LinkedInIcon from "@assets/icons/new/linkedin-dark-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-dark-blue.svg";
import XIcon from "@assets/icons/new/x-dark-blue.svg";
import EmailIcon from "@assets/icons/new/email-dark-blue.svg";
import SlackIcon from "@assets/icons/new/slack.svg";

type ContactType = "linkedins" | "emails" | "phones" | "twitters" | "slacks";

type ContactCountsProps = {
  count: number;
  type: ContactType;
};

const ContactCounts = ({ count, type }: ContactCountsProps) => {
  const getIcon = (contactType: ContactType) => {
    switch (contactType) {
      case "linkedins":
        return LinkedInIcon;
      case "emails":
        return EmailIcon;
      case "phones":
        return PhoneIcon;
      case "twitters":
        return XIcon;
      case "slacks":
        return SlackIcon;
      default:
        return null;
    }
  };

  const icon = getIcon(type);

  return (
    <div className={Styles.contactCounts}>
      <div className={Styles.contactCountsEnriched}>
        <div className={Styles.contactCountsEnrichedBadge}>
          {icon && <img src={icon} alt={type} />} {count}
        </div>
      </div>
    </div>
  );
};

export default ContactCounts;
