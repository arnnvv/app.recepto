import { useState } from "react";
import styles from "./index.module.scss";
import CloseIcon from "@assets/icons/new/cross.svg";

type ProfileCardProps = {
  avatar: string;
  name: string;
  role: string;
  onClose: () => void;
};

const ProfileCard = ({ avatar, name, role, onClose }: ProfileCardProps) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={styles.profileCard}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.profileCardAvatar}>
        {avatar ? (
          <img src={avatar} alt={name} className={styles.profileCardAvatarImage} />
        ) : (
          <div className={styles.profileCardAvatarPlaceholder}>{name.charAt(0).toUpperCase()}</div>
        )}
      </div>

      <div className={styles.profileCardContent}>
        <div className={styles.profileCardContentName}>{name}</div>
        {role && <div className={styles.profileCardContentRole}>{role}</div>}
      </div>

      {isHovered && (
        <button className={styles.profileCardCloseButton} onClick={onClose}>
          <img src={CloseIcon} alt="Remove" className={styles.profileCardCloseButtonIcon} />
        </button>
      )}
    </div>
  );
};

export default ProfileCard;
