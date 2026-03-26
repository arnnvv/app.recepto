import React from "react";
import Styles from "./WarmupToggleCell.module.scss";

interface WarmupToggleCellProps {
  enabled: boolean;
  accountId: number;
  onToggle: (accountId: number, enabled: boolean) => void;
  isUpdating?: boolean;
}

const WarmupToggleCell: React.FC<WarmupToggleCellProps> = ({ enabled, accountId, onToggle, isUpdating = false }) => {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isUpdating) {
      onToggle(accountId, !enabled);
    }
  };

  return (
    <div className={Styles.warmupToggleCell}>
      <div className={Styles.toggleWrapper}>
        <button
          className={`${Styles.toggleSwitch} ${enabled ? Styles.enabled : Styles.disabled} ${isUpdating ? Styles.updating : ""}`}
          onClick={handleClick}
          disabled={isUpdating}
          title={enabled ? "Click to disable warmup" : "Click to enable warmup"}
          role="switch"
          aria-checked={enabled}
        >
          <span className={Styles.slider}>
            <span className={Styles.thumb} />
          </span>
        </button>
        <span className={Styles.label}>{enabled ? "Yes" : "No"}</span>
      </div>
    </div>
  );
};

export default WarmupToggleCell;
