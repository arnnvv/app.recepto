import Styles from "./index.module.scss";

const LeadCardSkeleton = ({ isLeadLinkView }: { isLeadLinkView?: boolean }) => (
  <div className={Styles.shimmerContainer}>
    <div className={Styles.shimmerContainerProfile} />
    <div className={Styles.shimmerContent}>
      <div className={Styles.shimmerHeader}>
        <div className={Styles.shimmerInfo}>
          <div className={Styles.shimmerName} />
          <div className={Styles.shimmerNetwork} />
        </div>
        {!isLeadLinkView && (
          <div className={Styles.shimmerActions}>
            <div className={Styles.contact} />
            <div className={Styles.like} />
            <div className={Styles.like} />
            <div className={Styles.like} />
          </div>
        )}
      </div>
      <div className={Styles.shimmerBody}>
        <div className={Styles.line} />
        <div className={Styles.line} />
      </div>
      <div className={Styles.shimmerMeta}>
        <div className={Styles.time} />
        <div className={Styles.receptoNet} />
      </div>
    </div>
  </div>
);

export default LeadCardSkeleton;
