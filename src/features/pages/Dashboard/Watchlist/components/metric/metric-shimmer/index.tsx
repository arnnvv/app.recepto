import styles from "./index.module.scss";

const WatchlistMetricsShimmer = () => {
  return (
    <div className={styles.metricsShimmerWrapper}>
      {[...Array(4)].map((_, idx) => (
        <div className={styles.metricShimmerCard} key={idx}>
          <div className={styles.metricTopRow}>
            <div className={styles.numberShimmer} />
            <div className={styles.iconShimmer} />
          </div>
          <div className={styles.labelShimmer} />
          <div className={styles.buttonShimmer} />
        </div>
      ))}
    </div>
  );
};

export default WatchlistMetricsShimmer;
