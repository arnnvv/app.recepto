import styles from "./ProfileCardShimmer.module.scss";

const ProfileCardShimmer: React.FC = () => {
  return (
    <div className={styles.profileCardShimmer}>
      <div className={styles.profileCardShimmerAvatarWrapper}>
        <div className={styles.profileCardShimmerAvatarWrapperAvatar} />
        <div className={styles.profileCardShimmerAvatarWrapperInfo}>
          <div className={styles.profileCardShimmerAvatarWrapperInfoLine} />
          <div className={styles.profileCardShimmerAvatarWrapperInfoLineShort} />
        </div>
      </div>
      <div className={styles.profileCardShimmerCloseBtn} />
    </div>
  );
};

export default ProfileCardShimmer;
