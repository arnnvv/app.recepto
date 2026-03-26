import Styles from "./index.module.scss";

const CommentSkeleton = () => (
  <div className={Styles.commentSkeleton}>
    <div className={`${Styles.commentSkeletonText} ${Styles.commentSkeletonTextLong}`}></div>
    <div className={Styles.commentSkeletonFooter}>
      <div className={Styles.commentSkeletonFooterUser}>
        <div className={Styles.commentSkeletonFooterUserAvatar}></div>
        <div className={Styles.commentSkeletonFooterUserName}></div>
      </div>
      <div className={Styles.commentSkeletonFooterActions}>
        <div className={Styles.commentSkeletonFooterActionsEdit}></div>
        <div className={Styles.commentSkeletonFooterActionsTime}></div>
      </div>
    </div>
  </div>
);

export default CommentSkeleton;
