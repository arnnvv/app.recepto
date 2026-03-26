import React from "react";
import { Linkedin, ExternalLink } from "lucide-react";
import Styles from "./ProfileUrlCell.module.scss";

interface ProfileUrlCellProps {
  url: string;
}

const ProfileUrlCell: React.FC<ProfileUrlCellProps> = ({ url }) => {
  return (
    <div className={Styles.urlCell}>
      <Linkedin size={16} className={Styles.icon} />
      <a href={url} target="_blank" rel="noopener noreferrer" className={Styles.url}>
        {url}
      </a>
      <ExternalLink size={14} className={Styles.externalIcon} />
    </div>
  );
};

export default ProfileUrlCell;
