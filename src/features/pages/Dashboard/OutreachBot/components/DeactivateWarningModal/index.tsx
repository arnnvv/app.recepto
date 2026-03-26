import React from "react";
import { AlertTriangle, X } from "lucide-react";
import { createPortal } from "react-dom";
import Styles from "./index.module.scss";
import { useEscapeKey } from "@app/hooks/use-escape-key";

interface DeactivateWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  playName: string;
  playColor: { primary: string; background: string; text: string };
  isLoading?: boolean;
}

const DeactivateWarningModal: React.FC<DeactivateWarningModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  playName,
  playColor,
  isLoading = false,
}) => {
  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  useEscapeKey(isOpen && !isLoading, onClose);

  if (!isOpen) return null;

  return createPortal(
    <div className={Styles.modalOverlay} onClick={handleOverlayClick} role="dialog" aria-modal="true">
      <div className={Styles.modalContent}>
        <div className={Styles.modalHeader}>
          <div className={Styles.warningIcon}>
            <AlertTriangle size={24} />
          </div>
          <button className={Styles.closeButton} onClick={onClose} disabled={isLoading} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className={Styles.modalBody}>
          <h2 className={Styles.modalTitle}>Deactivate Automation</h2>
          <p className={Styles.modalDescription}>
            This action will stop outreach for{" "}
            <span className={Styles.playNameHighlight}>
              <span className={Styles.playColorDot} style={{ backgroundColor: playColor.primary }} />
              {playName}
            </span>{" "}
            and remove the assigned template.
          </p>
          <p className={Styles.modalWarning}>
            Any ongoing outreach campaigns for this play will be affected. You can reactivate automation at any time by
            assigning a new template.
          </p>
        </div>

        <div className={Styles.modalFooter}>
          <button className={Styles.cancelButton} onClick={onClose} disabled={isLoading}>
            Cancel
          </button>
          <button className={Styles.confirmButton} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? "Deactivating..." : "Deactivate"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DeactivateWarningModal;
