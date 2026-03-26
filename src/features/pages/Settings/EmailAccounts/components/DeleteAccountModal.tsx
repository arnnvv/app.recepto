import React from "react";
import ModalWrapper from "@components/Modal";
import { AlertTriangle } from "lucide-react";
import Styles from "./DeleteAccountModal.module.scss";

interface DeleteAccountModalProps {
  email: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDeleting?: boolean;
}

const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({ email, onConfirm, onCancel, isDeleting = false }) => {
  return (
    <ModalWrapper onClose={onCancel} title="Delete Email Account">
      <div className={Styles.modalContent}>
        <div className={Styles.warningSection}>
          <div className={Styles.warningIcon}>
            <AlertTriangle size={24} />
          </div>
          <div className={Styles.warningText}>
            <p className={Styles.message}>
              Are you sure you want to delete <strong>{email}</strong>?
            </p>
            <p className={Styles.submessage}>
              This action cannot be undone. All campaigns using this email account will be affected.
            </p>
          </div>
        </div>

        <div className={Styles.actions}>
          <button className={Styles.cancelButton} onClick={onCancel} disabled={isDeleting}>
            Cancel
          </button>
          <button className={Styles.deleteButton} onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? "Deleting..." : "Delete Account"}
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default DeleteAccountModal;
