import React from "react";
import PhoneIcon from "@assets/icons/new/contact-phone.svg";
import Styles from "./index.module.scss";

const ContactItemSkeleton: React.FC = () => {
  return (
    <div className={Styles.contactItemSkeleton}>
      <div className={Styles.contactItemSkeletonTextContainer}>
        <img className={Styles.contactItemSkeletonTextIcon} src={PhoneIcon} alt="Phone" />
        <div className={Styles.contactItemSkeletonText} />
      </div>
      <div className={Styles.contactItemSkeletonContactContainer}>
        <div className={Styles.contactItemSkeletonContactIcon} />
      </div>
    </div>
  );
};

export default ContactItemSkeleton;
