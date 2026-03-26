import { formatRelativeDate, handleLeadTime } from "@utils/date";
import Styles from "./index.module.scss";
import Avatar from "@components/Avatar";
import HoverToggle from "@app/components/HoverToggle";
type ProfileInfoProps = {
  name: string;
  unlockedTime: string;
  imageUrl?: string | null;
};

const ProfileInfo = ({ name, unlockedTime, imageUrl }: ProfileInfoProps) => {
  const timeAgo = formatRelativeDate(handleLeadTime(unlockedTime));

  return (
    <div className={Styles.profileInfoContainer}>
      <div className={Styles.avatarContainer}>
        <Avatar name={name} src={imageUrl} size="md" className={Styles.profileImage} />
      </div>
      <div className={Styles.textContainer}>
        <p className={Styles.name}>{name}</p>
        <p className={Styles.time}>{timeAgo}</p>
      </div>
      <div className={Styles.hoverToggleWrapper}>
        <HoverToggle />
      </div>
    </div>
  );
};

export default ProfileInfo;
