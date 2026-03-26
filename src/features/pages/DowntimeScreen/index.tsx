import Styles from "./index.module.scss";

const DowntimeScreen = () => {
  return (
    <div className={Styles.downtimeScreen}>
      <div className={Styles.downtimeScreenContainer}>
        <h1 className={Styles.downtimeScreenTitle}>Scheduled Maintenance</h1>
        <p className={Styles.downtimeScreenMessage}>
          Our service is currently undergoing planned maintenance to bring you new features and improvements.
        </p>
        <p className={Styles.downtimeScreenMessage}>We expect to be back online in a few minutes.</p>
        <p className={Styles.downtimeScreenMessage}>Thank you for your patience and understanding.</p>
        <p className={Styles.downtimeScreenContact}>
          If you need immediate assistance, please contact{" "}
          <a href="mailto:contact@recepto.ai" className={Styles.downtimeScreenContactLink}>
            contact@recepto.ai
          </a>
          .
        </p>
      </div>
    </div>
  );
};

export default DowntimeScreen;
