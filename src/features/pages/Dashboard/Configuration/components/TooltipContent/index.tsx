import styles from "./index.module.scss";

type TooltipContentProps = {
  data: any;
  type: "configuration" | "filters";
};

const TooltipContent = ({ data, type }: TooltipContentProps) => {
  if (!data) {
    return <div className={styles.noData}>No conditions</div>;
  }

  if (type === "configuration") {
    return (
      <div className={styles.tooltipInnerContent}>
        <div className={styles.group}>
          <div className={styles.groupTitle}>Posts should include these keywords</div>
          <div className={styles.tags}>
            {data.keywords.slice(0, 3).map((keyword: string) => (
              <span key={keyword} className={`${styles.tag} ${styles.keyword}`}>
                {keyword}
              </span>
            ))}
            {data.keywords.length > 3 && (
              <span className={`${styles.tag} ${styles.keyword}`}>+ {data.keywords.length - 3}</span>
            )}
          </div>
        </div>

        <div className={styles.group}>
          <div className={styles.groupTitle}>Track authors of the posts</div>
          <span className={`${styles.tag} ${data.trackAuthors ? styles.yes : styles.no}`}>
            {data.trackAuthors ? "Yes" : "No"}
          </span>
        </div>

        <div className={styles.group}>
          <div className={styles.groupTitle}>Track people commenting on the post</div>
          <span className={`${styles.tag} ${data.trackCommenters ? styles.yes : styles.no}`}>
            {data.trackCommenters ? "Yes" : "No"}
          </span>
        </div>

        <div className={styles.group}>
          <div className={styles.groupTitle}>Track people reacting to the post</div>
          <span className={`${styles.tag} ${data.trackReactors ? styles.yes : styles.no}`}>
            {data.trackReactors ? "Yes" : "No"}
          </span>
        </div>

        <div className={styles.group}>
          <div className={styles.groupTitle}>Include only intent signals from the last</div>
          <span className={`${styles.tag} ${styles.keyword}`}>{data.lastDays} days</span>
        </div>
      </div>
    );
  }

  if (type === "filters") {
    return (
      <div className={styles.tooltipInnerContent}>
        {data.personas && data.personas.length > 0 && (
          <div className={styles.group}>
            <div className={styles.groupTitle}>Audiences / Personas</div>
            <div className={styles.tags}>
              {data.personas.map((persona: string) => (
                <span key={persona} className={`${styles.tag} ${styles.persona}`}>
                  {persona}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};

export default TooltipContent;
