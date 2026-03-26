import styles from "./index.module.scss";
const WatchlistCardShimmer = () => (
  <div className={styles.card}>
    <div className={styles.header}>
      <div className={styles.avatar} />
      <div className={styles.headerText}>
        <div className={styles.name} />
        <div className={styles.role} />
      </div>
      <div className={styles.profileButton} />
    </div>
    <div className={styles.timeContainer}>
      <div className={styles.time} />
      <div className={styles.time} />
    </div>

    <div className={styles.footer}>
      <div className={styles.summaryContainer}>
        <div className={styles.summary} />
        <div className={styles.summary} />
        <div className={styles.summary} />
      </div>
      <div className={styles.scoreBar} />
    </div>
  </div>
);

export default WatchlistCardShimmer;
