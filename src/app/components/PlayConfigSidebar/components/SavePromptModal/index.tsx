import ModalWrapper from "@components/Modal";
import LoadingIcons from "react-loading-icons";
import Styles from "./index.module.scss";

export type SavePromptModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  onDonSave: () => void;
  onSaveAndContinue: () => void | Promise<void>;
  isSaving: boolean;
  /** When provided, shows a Cancel button that calls this instead of onDonSave */
  onCancel?: () => void;
  /** Label for the save button. Default: "Save & Continue" */
  saveButtonLabel?: string;
};

const SavePromptModal: React.FC<SavePromptModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  onDonSave,
  onSaveAndContinue,
  isSaving,
  onCancel,
  saveButtonLabel = "Save & Continue",
}) => {
  if (!isOpen) return null;

  const rootClassName = Styles.savePromptModal;
  const textClassName = Styles.savePromptModalText;
  const buttonListClassName = Styles.savePromptModalButtonList;
  const cancelButtonClassName = Styles.savePromptModalButtonCancel;
  const saveButtonClassName = Styles.savePromptModalButtonSave;

  return (
    <ModalWrapper onClose={onClose} title={title}>
      <div className={rootClassName}>
        <p className={textClassName}>{message}</p>
        <div className={buttonListClassName}>
          {onCancel && (
            <button type="button" className={cancelButtonClassName} onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="button" className={cancelButtonClassName} onClick={onDonSave}>
            Don&apos;t Save
          </button>
          <button type="button" className={saveButtonClassName} onClick={onSaveAndContinue} disabled={isSaving}>
            {saveButtonLabel}
            {isSaving && (
              <LoadingIcons.TailSpin
                className="configuration-save-modal-button-save-loader"
                stroke="#fff"
                strokeWidth={3}
                width={20}
                height={20}
              />
            )}
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default SavePromptModal;
