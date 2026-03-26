import React from "react";
// import AvatarWithFallback from "@app/components/AvatarWithFallback";
// import { generateConsistentAvatar } from "@utils/avatar/generateConsistentAvatar";
import Styles from "./NameCell.module.scss";

interface NameCellProps {
  name: string;
  email: string;
}

const NameCell: React.FC<NameCellProps> = ({ name }) => {
  // const avatarConfig = generateConsistentAvatar(email, name);

  return (
    <div className={Styles.nameCell}>
      {/* <AvatarWithFallback src={null} alt={name} config={avatarConfig} /> */}
      <span className={Styles.name}>{name}</span>
    </div>
  );
};

export default NameCell;
