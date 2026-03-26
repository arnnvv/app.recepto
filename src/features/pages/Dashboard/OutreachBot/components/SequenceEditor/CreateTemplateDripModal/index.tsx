import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import ModalWrapper from "@app/components/Modal";
import Styles from "./index.module.scss";
import { useEscapeKey } from "@app/hooks/use-escape-key";
import { useFocusTrap } from "@app/hooks/use-focus-trap";

interface CreateTemplateDripModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNext: (templateName: string, templateDescription: string) => void;
}

const CreateTemplateDripModal: React.FC<CreateTemplateDripModalProps> = ({ isOpen, onClose, onNext }) => {
  const [templateName, setTemplateName] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEscapeKey(isOpen, onClose);
  useFocusTrap(isOpen, containerRef);

  useEffect(() => {
    if (!isOpen) {
      setTemplateName("");
      setTemplateDescription("");
    }
  }, [isOpen]);

  const handleNext = () => {
    if (templateName.trim() && templateDescription.trim()) {
      onNext(templateName.trim(), templateDescription.trim());
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div ref={containerRef} className={Styles.modalOverlay} onClick={handleOverlayClick}>
      <ModalWrapper
        title="Create New Template Drip"
        onClose={onClose}
        className={Styles.modalContent}
        footer={
          <div className={Styles.modalFooter}>
            <button className={Styles.cancelButton} onClick={onClose} type="button">
              Cancel
            </button>
            <button
              className={Styles.nextButton}
              onClick={handleNext}
              disabled={!templateName.trim() || !templateDescription.trim()}
              type="button"
              title={
                !templateName.trim()
                  ? "Enter a template name to continue"
                  : !templateDescription.trim()
                    ? "Enter a description to continue"
                    : undefined
              }
            >
              Next
            </button>
          </div>
        }
      >
        <div className={Styles.modalBody}>
          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="templateName">
              Template Drip Name
            </label>
            <input
              id="templateName"
              type="text"
              className={Styles.inputField}
              placeholder="Enter template drip name"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  descriptionTextareaRef.current?.focus();
                }
              }}
              autoFocus
            />
          </div>
          <div className={Styles.inputContainer}>
            <label className={Styles.inputLabel} htmlFor="templateDescription">
              Template Description
            </label>
            <textarea
              ref={descriptionTextareaRef}
              id="templateDescription"
              className={Styles.textareaField}
              placeholder="Enter template description"
              value={templateDescription}
              onChange={(e) => setTemplateDescription(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleNext();
                }
              }}
              rows={3}
            />
          </div>
        </div>
        {(!templateName.trim() || !templateDescription.trim()) && (
          <p className={Styles.validationHint}>
            {!templateName.trim() ? "Template name is required." : "Description is required."}
          </p>
        )}
      </ModalWrapper>
    </div>,
    document.body
  );
};

export default CreateTemplateDripModal;
