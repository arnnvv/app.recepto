import React from "react";
import { Trash2, Pencil } from "lucide-react";
import Styles from "./ActionsCell.module.scss";

interface ActionsCellProps {
  accountId: number;
  onDelete: (accountId: number) => void;
  onEdit?: (accountId: number) => void;
}

const ActionsCell: React.FC<ActionsCellProps> = ({ accountId, onDelete, onEdit }) => {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(accountId);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit?.(accountId);
  };

  return (
    <div className={Styles.actionsCell}>
      {onEdit && (
        <button className={Styles.deleteButton} onClick={handleEdit} title="Edit account" aria-label="Edit account">
          <Pencil size={16} />
        </button>
      )}
      <button className={Styles.deleteButton} onClick={handleDelete} title="Delete account" aria-label="Delete account">
        <Trash2 size={16} />
      </button>
    </div>
  );
};

export default ActionsCell;
