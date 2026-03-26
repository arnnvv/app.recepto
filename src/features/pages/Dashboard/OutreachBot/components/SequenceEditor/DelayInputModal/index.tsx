import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import ModalWrapper from "@app/components/Modal";
import Styles from "./index.module.scss";
import { useEscapeKey } from "@app/hooks/use-escape-key";

interface DelayInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (days: number) => void;
}

const DelayInputModal: React.FC<DelayInputModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [delayDays, setDelayDays] = useState(0);
  const [delayInput, setDelayInput] = useState("");

  const handleClose = () => {
    onClose();
    setDelayInput("");
    setDelayDays(0);
  };

  const handleConfirm = () => {
    if (delayDays >= 0) {
      onConfirm(delayDays);
      setDelayDays(0); // Reset for next time
      setDelayInput(""); // Reset input text
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  useEscapeKey(isOpen, handleClose);

  useEffect(() => {
    if (!isOpen) {
      setDelayInput("");
      setDelayDays(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div ref={containerRef} className={Styles.modalOverlay} onClick={handleOverlayClick}>
      <ModalWrapper
        title="Set Delay"
        onClose={handleClose}
        className={Styles.modalContent}
        footer={
          <div className={Styles.modalFooter}>
            <button className={Styles.cancelButton} onClick={handleClose} type="button">
              Cancel
            </button>
            <button
              className={Styles.confirmButton}
              onClick={handleConfirm}
              disabled={delayDays < 0}
              type="button"
              title={delayDays < 0 ? "Enter a valid delay (0 or greater)" : undefined}
            >
              Confirm
            </button>
          </div>
        }
      >
        <div className={Styles.modalBody}>
          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="delayDays">
              Delay (days)
            </label>
            <input
              id="delayDays"
              type="number"
              min={0}
              inputMode="numeric"
              className={Styles.inputField}
              placeholder="0"
              value={delayInput}
              onChange={(e) => {
                const inputValue = e.target.value;
                setDelayInput(inputValue);
                const value = parseInt(inputValue, 10);
                if (!isNaN(value)) {
                  setDelayDays(value);
                } else if (inputValue === "") {
                  setDelayDays(0);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && delayDays >= 0) {
                  handleConfirm();
                }
              }}
              autoFocus
              aria-invalid={delayDays < 0}
              aria-describedby={delayDays < 0 ? "delayDaysError" : "delayDaysHelp"}
            />
            <p className={Styles.helpText} id="delayDaysHelp">
              Enter the number of days to wait before this action executes.
            </p>
            {delayDays < 0 && (
              <p className={Styles.validationError} id="delayDaysError" role="alert">
                Delay must be 0 or greater.
              </p>
            )}
          </div>
        </div>
      </ModalWrapper>
    </div>,
    document.body
  );
};

export default DelayInputModal;
