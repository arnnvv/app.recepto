import { memo } from "react";
import { formatRelativeDate, getLatestPlayUpdateTimestamp, handleLeadTime } from "@utils/date";
import Avatar from "@app/components/Avatar";
import Styles from "./index.module.scss";

export type LastUpdatedUser = { user_id: string; name: string; updated_at?: string };

interface LastUpdatedCellProps {
  updatedAt?: string;
  updatedByUsers?: LastUpdatedUser[];
}

const LastUpdatedCell = memo(({ updatedAt, updatedByUsers }: LastUpdatedCellProps) => {
  const hasUsers = updatedByUsers && updatedByUsers.length > 0;
  const lastUser = hasUsers ? updatedByUsers[0] : null;
  const latestUpdatedAt = getLatestPlayUpdateTimestamp({
    updated_at: updatedAt,
    updated_by_users: updatedByUsers,
  });
  const hasTime = Boolean(latestUpdatedAt);

  const tooltipTitle = hasUsers
    ? updatedByUsers
        .map((u) => {
          const userUpdatedAt = u.updated_at ?? latestUpdatedAt;
          return `${u.name} – ${userUpdatedAt ? formatRelativeDate(handleLeadTime(userUpdatedAt)) : ""}`;
        })
        .join("\n")
    : latestUpdatedAt
      ? `Updated ${formatRelativeDate(handleLeadTime(latestUpdatedAt))}`
      : "";

  if (!hasTime && !hasUsers) {
    return <div className={Styles.lastUpdatedCell}>—</div>;
  }

  const rootClassName = Styles.lastUpdatedCell;
  return (
    <div className={rootClassName} title={tooltipTitle}>
      {lastUser && <Avatar name={lastUser.name} size="xs" className={Styles.lastUpdatedCellAvatar} />}
      {latestUpdatedAt && (
        <span className={Styles.lastUpdatedCellTime}>{formatRelativeDate(handleLeadTime(latestUpdatedAt))}</span>
      )}
    </div>
  );
});

LastUpdatedCell.displayName = "LastUpdatedCell";

export default LastUpdatedCell;
