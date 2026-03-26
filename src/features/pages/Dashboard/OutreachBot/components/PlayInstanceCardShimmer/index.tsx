import Styles from "./index.module.scss";

const PlayInstanceCardShimmer = () => {
  return (
    <div className={Styles.cardLayout}>
      <div className={Styles.bannerShimmer} />
      <div className={Styles.cardContent}>
        <div className={Styles.headerRow}>
          <div className={Styles.iconShimmer} />
          <div className={Styles.textCol}>
            <div className={Styles.titleShimmer} />
            <div className={Styles.subtitleShimmer} />
          </div>
        </div>
        <div className={Styles.statsRow}>
          <div className={Styles.statShimmer} />
          <div className={Styles.statShimmer} />
        </div>
      </div>
      <div className={Styles.templateSection}>
        <div className={Styles.templateShimmer} />
      </div>
    </div>
  );
};

export default PlayInstanceCardShimmer;
