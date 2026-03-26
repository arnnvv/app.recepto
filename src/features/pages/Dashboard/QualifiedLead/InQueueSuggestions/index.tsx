import type { RefCallback } from "react";
import Lottie from "lottie-react";

import MoreLeadLoadingAnimation from "@assets/animations/more-lead-loading.json";
import { QualifiedLeadCard, QualifiedLeadCardProps } from "../Card";
import Styles from "../index.module.scss";

import { splitIntoColumns } from "@utils/data-utils/splitIntoColumn";

type InQueueSuggestionsProps = {
  leads: QualifiedLeadCardProps[];
  hasMore: boolean;
  isLoading: boolean;
  loadMoreRef: RefCallback<HTMLDivElement>;
};

const InQueueSuggestions = ({ leads, hasMore, isLoading, loadMoreRef }: InQueueSuggestionsProps) => {
  if (leads.length === 0 && !isLoading && !hasMore) {
    return null; // No suggestions found
  }

  const { leftColumn, rightColumn } = splitIntoColumns(leads);

  return (
    <div className={Styles.inQueueSuggestions}>
      <div className={Styles.inQueueSuggestionsHeader}>
        <h3 className={Styles.inQueueSuggestionsTitle}>
          In Queue
          <span
            className={`${Styles.qualifiedLeadHeaderQueueButtonBadge} ${Styles.qualifiedLeadHeaderQueueButtonBadgeDot}`}
            aria-hidden="true"
          />
        </h3>
        <p className={Styles.inQueueSuggestionsSubtitle}>
          These leads matched your criteria but haven't been qualified by Agent Scout yet.
        </p>
      </div>

      <div className={Styles.qualifiedLeadGrid}>
        <div className={Styles.qualifiedLeadGridItem}>
          <div className={Styles.qualifiedLeadGridLeftColumn}>
            {leftColumn.map((lead, index) => (
              <div key={`${lead.leadId}-${index}`}>
                <QualifiedLeadCard {...lead} isQueueModal={true} />
              </div>
            ))}
          </div>
          <div className={Styles.qualifiedLeadGridRightColumn}>
            {rightColumn.map((lead, index) => (
              <div key={`${lead.leadId}-${index}`}>
                <QualifiedLeadCard {...lead} isQueueModal={true} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Loading Sentinel */}
      <div ref={loadMoreRef} className={Styles.qualifiedLeadLoading}>
        {(isLoading || hasMore) && (
          <Lottie style={{ height: "50px", width: "100%" }} animationData={MoreLeadLoadingAnimation} />
        )}
      </div>
    </div>
  );
};

export default InQueueSuggestions;
