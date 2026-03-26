import React from "react";
import Styles from "./StatusCell.module.scss";

interface StatusCellProps {
  isAuthenticated: boolean;
}

const StatusCell: React.FC<StatusCellProps> = ({ isAuthenticated }) => {
  return (
    <span className={`${Styles.statusPill} ${isAuthenticated ? Styles.statusActive : Styles.statusInactive}`}>
      {isAuthenticated ? "Active" : "Inactive"}
    </span>
  );
};

export default StatusCell;
