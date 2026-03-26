import React from "react";
import { Users } from "lucide-react";
import Styles from "./ConnectionsCell.module.scss";

interface ConnectionsCellProps {
  count?: number;
}

const ConnectionsCell: React.FC<ConnectionsCellProps> = ({ count }) => {
  return (
    <div className={Styles.connectionsCell}>
      <Users size={16} className={Styles.icon} />
      <span className={Styles.count}>{(count ?? 0).toLocaleString()}</span>
    </div>
  );
};

export default ConnectionsCell;
