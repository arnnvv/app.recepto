import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import ModalWrapper from "@app/components/Modal";
import Styles from "./index.module.scss";
import { useEscapeKey } from "@app/hooks/use-escape-key";
import { useFocusTrap } from "@app/hooks/use-focus-trap";

interface UnsavedChangesWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDiscard: () => void;
  onCancel: () => void;
  onSaveAndContinue?: () => Promise<void>;
  isSaving?: boolean;
}

const UnsavedChangesWarningModal: React.FC<UnsavedChangesWarningModalProps> = ({
  isOpen,
  onClose,
  onDiscard,
  onCancel,
  onSaveAndContinue,
  isSaving = false,
}) => {
  const [isSavingInProgress, setIsSavingInProgress] = useState(false);
  const saving = isSaving || isSavingInProgress;
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDiscard = () => {
    onDiscard();
    onClose();
  };

  const handleCancel = () => {
    onCancel();
    onClose();
  };

  const handleSaveAndContinue = async () => {
    if (!onSaveAndContinue) return;
    setIsSavingInProgress(true);
    try {
      await onSaveAndContinue();
      onClose();
    } finally {
      setIsSavingInProgress(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleCancel();
    }
  };

  useEscapeKey(isOpen, handleCancel);
  useFocusTrap(isOpen, containerRef);

  if (!isOpen) return null;

  const saveAndContinueButton =
    onSaveAndContinue != null ? (
      <button type="button" className={Styles.saveButton} onClick={handleSaveAndContinue} disabled={saving}>
        {saving ? "Saving…" : "Save & continue"}
      </button>
    ) : null;

  return createPortal(
    <div ref={containerRef} className={Styles.modalOverlay} onClick={handleOverlayClick}>
      <ModalWrapper
        title="Unsaved Changes"
        onClose={handleCancel}
        className={Styles.modalContent}
        footer={
          <div className={Styles.modalFooter}>
            <button type="button" className={Styles.cancelButton} onClick={handleCancel} disabled={saving}>
              Cancel
            </button>
            {saveAndContinueButton}
            <button type="button" className={Styles.discardButton} onClick={handleDiscard} disabled={saving}>
              Discard changes
            </button>
          </div>
        }
      >
        <div className={Styles.modalBody}>
          <p className={Styles.warningMessage}>You have unsaved changes. Do you want to save before continuing?</p>
          <p className={Styles.warningSubtext}>If you discard, your changes will be lost and cannot be recovered.</p>
        </div>
      </ModalWrapper>
    </div>,
    document.body
  );
};

export default UnsavedChangesWarningModal;
