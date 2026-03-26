import DeleteIcon from "@assets/icons/new/delete.svg";
import PhoneIcon from "@assets/icons/new/phone-blue.svg";
import EmailIcon from "@assets/icons/new/mail-blue.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import XIcon from "@assets/icons/new/x.svg";
import OutSocialIcon from "@assets/icons/new/other-social.svg";
import Styles from "./index.module.scss";

type ContactProps = {
  content: string | null;
  type: string;
  onChange: (value: string) => void;
  onDelete: VoidCallback;
};

const Contact = ({ type, content, onChange, onDelete }: ContactProps) => {
  return (
    <div className={Styles.contactContainer}>
      <div className={Styles.contactContainerInput}>
        <input
          className={Styles.contactContainerInputInput}
          type="text"
          name={type}
          value={content ?? ""}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        />
        <img
          className={Styles.contactContainerInputIcon}
          src={
            type === "phone"
              ? PhoneIcon
              : type === "email"
                ? EmailIcon
                : type === "linkedin"
                  ? LinkedInIcon
                  : type === "X"
                    ? XIcon
                    : OutSocialIcon
          }
          alt={type}
        />
      </div>
      <div className={Styles.contactContainerDelete} onClick={onDelete}>
        <img className={Styles.contactContainerDeleteIcon} src={DeleteIcon} alt="delete" />
      </div>
    </div>
  );
};

export default Contact;
