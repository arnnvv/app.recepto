import React from "react";
import { Mail, ExternalLink } from "lucide-react";
import Styles from "./EmailCell.module.scss";

interface EmailCellProps {
  email: string;
}

const getVendorIcon = (email: string) => {
  const domain = email.split("@")[1]?.toLowerCase();

  if (domain?.includes("gmail")) {
    return "gmail";
  } else if (domain?.includes("outlook") || domain?.includes("hotmail") || domain?.includes("live")) {
    return "outlook";
  }
  return "generic";
};

const EmailCell: React.FC<EmailCellProps> = ({ email }) => {
  const vendorType = getVendorIcon(email);

  return (
    <div className={Styles.emailCell}>
      <Mail size={16} className={`${Styles.icon} ${Styles[vendorType]}`} />
      <span className={Styles.email}>{email}</span>
      <ExternalLink size={14} className={Styles.externalIcon} />
    </div>
  );
};

export default EmailCell;
