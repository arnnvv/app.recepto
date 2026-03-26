import styles from "./index.module.scss";

const ProfileCardShimmer = () => {
  return (
    <div className={styles.profileCardShimmer}>
      <div className={styles.profileCardShimmerAvatar} />
      <div className={styles.profileCardShimmerContent}>
        <div className={styles.profileCardShimmerContentName} />
        <div className={styles.profileCardShimmerContentRole} />
      </div>
    </div>
  );
};

export default ProfileCardShimmer;
