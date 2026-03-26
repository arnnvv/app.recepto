import React from "react";
// import AvatarWithFallback from "@app/components/AvatarWithFallback";
// import { generateConsistentAvatar } from "@utils/avatar/generateConsistentAvatar";
import Styles from "./ProfileNameCell.module.scss";

interface ProfileNameCellProps {
  name: string;
}

const ProfileNameCell: React.FC<ProfileNameCellProps> = ({ name }) => {
  // const avatarConfig = generateConsistentAvatar(profileUrl, name);

  return (
    <div className={Styles.nameCell}>
      {/* <AvatarWithFallback src={null} alt={name} config={avatarConfig} /> */}
      <span className={Styles.name}>{name}</span>
    </div>
  );
};

export default ProfileNameCell;
