import React from "react";
import Styles from "./index.module.scss";

export type SequenceStatusType = "running" | "completed" | "paused" | "error";

interface SequenceStatusProps {
  status: SequenceStatusType;
  displayStatus?: string;
}

const SequenceStatus: React.FC<SequenceStatusProps> = ({ status, displayStatus }) => {
  const statusText = displayStatus || status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className={[
        Styles.sequenceStatus,
        Styles[`sequenceStatus${status.charAt(0).toUpperCase() + status.slice(1)}`],
      ].join(" ")}
    >
      {statusText}
    </span>
  );
};

export default SequenceStatus;
