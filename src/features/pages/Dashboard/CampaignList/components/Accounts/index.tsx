import { memo } from "react";
import { Icon } from "@iconify/react";
import Tooltip from "@components/Tooltip";
import Styles from "./index.module.scss";

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const isUpdatedWithinWeek = (updatedAt: string | undefined): boolean => {
  if (!updatedAt || typeof updatedAt !== "string") return false;
  const updated = new Date(updatedAt).getTime();
  if (Number.isNaN(updated)) return false;
  const weekAgo = Date.now() - ONE_WEEK_MS;
  return updated >= weekAgo;
};

interface AccountsProps {
  count: number;
  qualifiedNewlyAdded?: number;
  lastUpdatedAt?: string;
}

const Accounts = memo(({ count, qualifiedNewlyAdded, lastUpdatedAt }: AccountsProps) => {
  const showNewTag = count === 0 && isUpdatedWithinWeek(lastUpdatedAt);

  if (showNewTag) {
    return (
      <div className={Styles.accounts}>
        <div className={Styles.accountsContainer}>
          <span className={Styles.accountsNewTag}>NEW</span>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.accounts}>
      <div className={Styles.accountsContainer}>
        <Icon icon="lsicon:building-filled" width="16" height="16" className={Styles.accountsIcon} />
        <span className={Styles.accountsCount}>{count}</span>
        <span className={Styles.accountsLabel}>accounts</span>
        {(qualifiedNewlyAdded ?? 0) > 0 && (
          <Tooltip content={`${qualifiedNewlyAdded} new accounts added in the last week`} placement="top">
            <div className={Styles.accountsNewBadge}>+{qualifiedNewlyAdded}</div>
          </Tooltip>
        )}
      </div>
    </div>
  );
});

export default Accounts;
