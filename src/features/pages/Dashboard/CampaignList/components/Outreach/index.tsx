import { memo } from "react";
import Styles from "./index.module.scss";
import EmailIcon from "@assets/icons/new/gmail.svg";
import PhoneIcon from "@assets/icons/new/phone.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";

interface OutreachProps {
  reachout: Array<"email" | "phone" | "linkedin">;
}

const Outreach = memo(({ reachout }: OutreachProps) => {
  const hasAnyOutreach = reachout.includes("email") || reachout.includes("phone") || reachout.includes("linkedin");

  return (
    <div className={Styles.outreach}>
      {hasAnyOutreach ? (
        <>
          {reachout.includes("email") && (
            <div className={Styles.outreachItem}>
              <img src={EmailIcon} alt="Email" className={Styles.outreachIcon} />
            </div>
          )}
          {reachout.includes("phone") && (
            <div className={Styles.outreachItem}>
              <img src={PhoneIcon} alt="Phone" className={Styles.outreachIcon} />
            </div>
          )}
          {reachout.includes("linkedin") && (
            <div className={Styles.outreachItem}>
              <img src={LinkedInIcon} alt="LinkedIn" className={Styles.outreachIcon} />
            </div>
          )}
        </>
      ) : (
        <span className={Styles.outreachOff}>N/A</span>
      )}
    </div>
  );
});

export default Outreach;
