import Styles from "./index.module.scss";

const StatsCardShimmer = () => {
  return (
    <div className={Styles.statsCardShimmer}>
      {/* Header */}
      <div className={Styles.header}>
        <div className={Styles.headerLeft}>
          <div className={Styles.channelIconShimmer} />
          <div className={Styles.titleShimmer} />
        </div>
        <div className={Styles.timePeriodShimmer} />
      </div>

      {/* Main Value Area */}
      <div className={Styles.mainArea}>
        <div className={Styles.valueShimmer} />
        <div className={Styles.forecastLabelShimmer} />
      </div>

      {/* Segments */}
      <div className={Styles.segments}>
        <div className={Styles.segment}>
          <div className={Styles.segmentLabelShimmer} />
          <div className={Styles.segmentBarShimmer} />
        </div>
        <div className={Styles.segment}>
          <div className={Styles.segmentLabelShimmer} />
          <div className={Styles.segmentBarShimmer} />
        </div>
      </div>
    </div>
  );
};

export default StatsCardShimmer;
