import React from "react";
import styles from "./ProfileCard.module.scss";
import CloseIcon from "@assets/icons/new/cross.svg";
import Avatar from "@components/Avatar";
interface ProfileCardProps {
  avatar: string | null;
  name: string | null;
  role: string | null;
  onClose?: () => void;
}

const ProfileCard: React.FC<ProfileCardProps> = ({ avatar, name, role, onClose }) => {
  return (
    <div className={styles.profileCard}>
      <div className={styles.profileCardAvatarWrapper}>
        {avatar ? (
          <img className={styles.profileCardAvatarWrapperAvatar} src={avatar} alt="profile-avatar" />
        ) : (
          <Avatar name={name ? name : "Unknown Person"} size="md" />
        )}

        <div className={styles.profileCardAvatarWrapperInfo}>
          <div className={styles.profileCardAvatarWrapperInfoName}>{name ? name : "Unknown Person"}</div>
          <div className={styles.profileCardAvatarWrapperInfoRole}>{role}</div>
        </div>
      </div>

      <div className={styles.profileCardCloseBtn} onClick={onClose} aria-label="Close">
        <img src={CloseIcon} alt="Close" />
      </div>
    </div>
  );
};

export default ProfileCard;
