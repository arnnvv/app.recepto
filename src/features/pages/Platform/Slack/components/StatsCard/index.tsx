import React from "react";
import Styles from "./index.module.scss";

const StatsSection: React.FC = () => {
  return (
    <div className={Styles.statsSection}>
      <div className={Styles.statItem}>
        <div className={Styles.statItemLabel}>Instant Insights</div>
        <div className={Styles.statItemText}>Identify high-intent leads directly in your Slack channels.</div>
      </div>
      <div className={Styles.statItem}>
        <div className={Styles.statItemLabel}>One-Click Enrich</div>
        <div className={Styles.statItemText}>Find right decision makers without leaving your workflow.</div>
      </div>
    </div>
  );
};

export default StatsSection;
