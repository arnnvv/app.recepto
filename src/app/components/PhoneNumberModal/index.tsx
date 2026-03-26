import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useUpdateUserSubscriptionMutation } from "@services/api/backend/auth";
import { showToast } from "@components/CustomToast";
import styles from "./index.module.scss";

interface PhoneNumberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentName?: string;
}

const PhoneNumberModal: React.FC<PhoneNumberModalProps> = ({ isOpen, onClose, onSuccess, currentName = "" }) => {
  const [formData, setFormData] = useState({
    name: currentName,
    countryCode: "91", // Default to India
    phone: "",
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const [updateUser, { isLoading }] = useUpdateUserSubscriptionMutation();

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = "Please enter a valid 10-digit phone number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await updateUser({
        name: formData.name,
        contact: {
          country_code: formData.countryCode,
          phone: formData.phone,
        },
      }).unwrap();

      showToast.success("Phone number added successfully", "Success");
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Error updating user:", error);
      showToast.error("Failed to update phone number. Please try again.", "Error");
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  if (!isOpen) return null;

  return createPortal(
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>Complete Your Profile</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </div>

        <div className={styles.content}>
          <p className={styles.description}>
            We need your phone number to set up payment mandates for subscription billing.
          </p>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label}>Full Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                className={`${styles.input} ${errors.name ? styles.error : ""}`}
                placeholder="Enter your full name"
              />
              {errors.name && <span className={styles.errorText}>{errors.name}</span>}
            </div>

            <div className={styles.phoneField}>
              <label className={styles.label}>Phone Number *</label>
              <div className={styles.phoneInput}>
                <select
                  value={formData.countryCode}
                  onChange={(e) => handleInputChange("countryCode", e.target.value)}
                  className={styles.countryCode}
                >
                  <option value="91">🇮🇳 +91</option>
                  <option value="1">🇺🇸 +1</option>
                  <option value="44">🇬🇧 +44</option>
                  <option value="61">🇦🇺 +61</option>
                  <option value="81">🇯🇵 +81</option>
                </select>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value.replace(/\D/g, ""))}
                  className={`${styles.phoneNumberInput} ${errors.phone ? styles.error : ""}`}
                  placeholder="Enter phone number"
                  maxLength={10}
                />
              </div>
              {errors.phone && <span className={styles.errorText}>{errors.phone}</span>}
            </div>

            <div className={styles.note}>
              <p>
                <strong>Note:</strong> This phone number will be used for payment verification and mandate
                notifications. We'll never spam you.
              </p>
            </div>

            <div className={styles.actions}>
              <button type="button" onClick={onClose} className={styles.cancelBtn} disabled={isLoading}>
                Cancel
              </button>
              <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                {isLoading ? "Saving..." : "Continue with Payment"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PhoneNumberModal;
