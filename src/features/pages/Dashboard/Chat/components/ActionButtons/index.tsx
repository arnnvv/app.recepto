import React from "react";
import Styles from "./index.module.scss";

interface Action {
  id: string;
  label: string;
  isSelected: boolean;
}

interface ActionButtonsProps {
  actions: Action[];
  onActionClick: (actionId: string) => void;
  actionConfig?: {
    type: "single" | "multi" | "text";
  };
}

const ActionButtons: React.FC<ActionButtonsProps> = ({ actions, onActionClick }) => {
  return (
    <div className={Styles.actionButtonsContainer}>
      <div className={Styles.actionButtons}>
        {actions.map((action, idx) => {
          const isSelected = action.isSelected;
          return (
            <button
              key={`${action.id}-${idx}`}
              className={`${Styles.actionButton} ${isSelected ? Styles.actionButtonSelected : ""}`}
              onClick={() => onActionClick(action.id)}
            >
              <span className={Styles.actionButtonText}>{action.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ActionButtons;
