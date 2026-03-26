import { memo } from "react";
import Styles from "./index.module.scss";
import LinkedInIcon from "@assets/icons/new/linkedin-dark-blue.svg";
import EmailIcon from "@assets/icons/new/email-dark-blue.svg";
import { getCountInThousands } from "@utils/data-utils/leads";

interface ContactsEnrichedProps {
  emailCount: number;
  linkedinCount: number;
}

const ContactsEnriched = memo(({ emailCount, linkedinCount }: ContactsEnrichedProps) => (
  <div className={Styles.contactsEnriched}>
    <div className={Styles.contactsEnrichedBadge}>
      <img src={EmailIcon} alt="Email" /> {getCountInThousands(emailCount)}
    </div>
    <div className={Styles.contactsEnrichedBadge}>
      <img src={LinkedInIcon} alt="LinkedIn" /> {getCountInThousands(linkedinCount)}
    </div>
  </div>
));

export default ContactsEnriched;
