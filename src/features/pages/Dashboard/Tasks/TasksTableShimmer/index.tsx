import Styles from "./index.module.scss";

const TasksTableShimmer = ({ rows = 8 }: { rows?: number }) => {
  const skeletonRows = Array.from({ length: rows }, (_, index) => index);

  return (
    <div className={Styles.tasksTableShimmer}>
      <div className={Styles.tableWrapper}>
        <div className={Styles.table}>
          <div className={Styles.tableHeader}>
            <div className={Styles.headerRow}>
              <div className={Styles.cellTask}>
                <div className={Styles.headerTextShimmer} />
              </div>
              <div className={Styles.cellPlay}>
                <div className={Styles.headerTextShimmer} />
              </div>
              <div className={Styles.cellPriority}>
                <div className={Styles.headerTextShimmer} />
              </div>
              <div className={Styles.cellLeads}>
                <div className={Styles.headerTextShimmer} />
              </div>
              <div className={Styles.cellDueSince}>
                <div className={Styles.headerTextShimmer} />
              </div>
              <div className={Styles.cellOwner}>
                <div className={Styles.headerTextShimmer} />
              </div>
            </div>
          </div>

          <div className={Styles.tableBody}>
            {skeletonRows.map((index) => (
              <div key={index} className={Styles.bodyRow}>
                <div className={Styles.cellTask}>
                  <div className={Styles.taskCell}>
                    <div className={Styles.taskIconShimmer} />
                    <div className={Styles.taskContent}>
                      <div className={Styles.taskTypeShimmer} />
                      <div className={Styles.taskMetaShimmer} />
                    </div>
                  </div>
                </div>
                <div className={Styles.cellPlay}>
                  <div className={Styles.playBadgeShimmer} />
                </div>
                <div className={Styles.cellPriority}>
                  <div className={Styles.priorityIndicatorShimmer}>
                    <div className={Styles.priorityBarShimmer} />
                    <div className={Styles.priorityBarShimmer} />
                    <div className={Styles.priorityBarShimmer} />
                  </div>
                </div>
                <div className={Styles.cellLeads}>
                  <div className={Styles.leadsProgressShimmer}>
                    <div className={Styles.progressBarShimmer} />
                    <div className={Styles.leadsCountShimmer} />
                  </div>
                </div>
                <div className={Styles.cellDueSince}>
                  <div className={Styles.dueSinceShimmer} />
                </div>
                <div className={Styles.cellOwner}>
                  <div className={Styles.ownerBadgeShimmer} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TasksTableShimmer;
