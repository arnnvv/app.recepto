import Styles from "./index.module.scss";

const SmartListBuilderCardShimmer = () => {
  return (
    <div className={Styles.smartListBuilderCardShimmer}>
      <div className={Styles.iconSection}>
        <div className={Styles.iconShimmer} />
      </div>

      <div className={Styles.contentSection}>
        <div className={Styles.titleSection}>
          <div className={Styles.titleShimmer} />
          <div className={Styles.badges}>
            <div className={Styles.badgeShimmer} />
            <div className={Styles.separatorShimmer} />
            <div className={Styles.badgeShimmer} />
          </div>
          <div className={Styles.leadsShimmer} />
        </div>
        <div className={Styles.descriptionShimmer} />
      </div>

      <div className={Styles.creditSection}>
        <div className={Styles.creditValue}>
          <div className={Styles.creditIconShimmer} />
          <div className={Styles.creditTextShimmer} />
        </div>
        <div className={Styles.perTextShimmer} />
        <div className={Styles.sliderShimmer} />
      </div>
    </div>
  );
};

export default SmartListBuilderCardShimmer;
