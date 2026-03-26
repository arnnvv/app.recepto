import { AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import LoadingIcons from "react-loading-icons";
import styles from "./index.module.scss";

type UnsavedChangesModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onSave: () => Promise<any>;
  isLoading: boolean;
  message?: string;
};

const UnsavedChangesModal = ({
  isOpen,
  onClose,
  onConfirm,
  onSave,
  isLoading,
  message = "WARNING: You have unsaved changes. Press 'Save & continue' to save your signals, or 'Don't Save' to lose these changes.",
}: UnsavedChangesModalProps) => {
  const handleSaveAndContinue = async () => {
    const response = await onSave();
    if (response.error !== null) {
      onClose();
    } else {
      onConfirm();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={true}>
        <DialogHeader>
          <DialogTitle icon={<AlertTriangle size={24} />}>Save changes before leaving?</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className={styles.unsavedChangesModal}>
            <p className={styles.unsavedChangesModalText}>{message}</p>
          </div>
        </DialogBody>
        <DialogFooter>
          <button className={styles.unsavedChangesModalButtonCancel} onClick={onConfirm} disabled={isLoading}>
            Don't Save
          </button>
          <button className={styles.unsavedChangesModalButtonSave} onClick={handleSaveAndContinue} disabled={isLoading}>
            {isLoading && (
              <LoadingIcons.TailSpin
                className={styles.unsavedChangesModalButtonLoader}
                stroke="#fff"
                strokeWidth={3}
                width={16}
                height={16}
              />
            )}
            Save & Continue
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UnsavedChangesModal;
