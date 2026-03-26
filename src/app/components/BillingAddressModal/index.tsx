import React from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import BillingAddressForm from "@app/components/BillingAddressForm";
import { BillingData } from "@app/services/api/backend/billing";
import Styles from "./index.module.scss";

interface BillingAddressModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<BillingData>) => Promise<void>;
  initialData?: Partial<BillingData>;
  isLoading?: boolean;
  title?: string;
  description?: string;
  submitButtonText?: string;
}

const BillingAddressModal: React.FC<BillingAddressModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isLoading = false,
  title = "Billing Address Required",
  description = "Please provide your billing address to proceed with the purchase.",
  submitButtonText = "Save & Continue",
}) => {
  if (!isOpen) return null;

  const handleSubmit = async (data: Partial<BillingData>) => {
    await onSubmit(data);
    onClose();
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return createPortal(
    <div className={Styles.modalOverlay} onClick={handleOverlayClick}>
      <div className={Styles.modalContent}>
        <div className={Styles.modalHeader}>
          <div className={Styles.modalTitleSection}>
            <h3 className={Styles.modalTitle}>{title}</h3>
            {description && <p className={Styles.modalDescription}>{description}</p>}
          </div>
          <button className={Styles.closeBtn} onClick={onClose} disabled={isLoading} aria-label="Close modal">
            <X size={24} />
          </button>
        </div>

        <div className={Styles.modalBody}>
          <BillingAddressForm
            initialData={initialData}
            onSubmit={handleSubmit}
            onCancel={onClose}
            isLoading={isLoading}
            submitButtonText={submitButtonText}
            cancelButtonText="Cancel"
            showTaxIdField={true}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export default BillingAddressModal;
