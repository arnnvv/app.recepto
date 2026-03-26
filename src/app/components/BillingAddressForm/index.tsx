import React, { useState, useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { RenderableCountries } from "@utils/constants/data";
import { BillingData } from "@app/services/api/backend/billing";
import Styles from "./index.module.scss";

interface BillingAddressFormProps {
  initialData?: Partial<BillingData>;
  onSubmit: (data: Partial<BillingData>) => Promise<void>;
  isLoading?: boolean;
  showCancelButton?: boolean;
  onCancel?: () => void;
  submitButtonText?: string;
  cancelButtonText?: string;
  showTaxIdField?: boolean;
}

const BillingAddressForm: React.FC<BillingAddressFormProps> = ({
  initialData,
  onSubmit,
  isLoading = false,
  showCancelButton = true,
  onCancel,
  submitButtonText = "Save",
  cancelButtonText = "Cancel",
  showTaxIdField = true,
}) => {
  const [billingName, setBillingName] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [country, setCountry] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [taxId, setTaxId] = useState("");

  // Update local state when initial data changes
  useEffect(() => {
    if (initialData) {
      setBillingName(initialData.name || "");
      setAddressLine1(initialData.address_line_1 || "");
      setAddressLine2(initialData.address_line_2 || "");
      setCity(initialData.city || "");
      setState(initialData.state || "");
      setPostalCode(initialData.postal_code || "");
      setCountry(initialData.country || "");
      setTaxId(initialData.tax_id || "");
    }
  }, [initialData]);

  // Memoize countries list for the dropdown
  const countryOptions = useMemo(() => {
    return RenderableCountries.map((country) => ({
      value: country.code,
      label: country.name,
    })).sort((a, b) => a.label.localeCompare(b.label));
  }, []);

  // Check if form has changes
  const hasChanges = useMemo(() => {
    if (!initialData) return true; // If no initial data, any input is a change

    return (
      billingName !== (initialData.name || "") ||
      addressLine1 !== (initialData.address_line_1 || "") ||
      addressLine2 !== (initialData.address_line_2 || "") ||
      city !== (initialData.city || "") ||
      state !== (initialData.state || "") ||
      postalCode !== (initialData.postal_code || "") ||
      country !== (initialData.country || "") ||
      taxId !== (initialData.tax_id || "")
    );
  }, [billingName, addressLine1, addressLine2, city, state, postalCode, country, taxId, initialData]);

  // Check if form is valid
  const isFormValid = useMemo(() => {
    return !!(billingName && addressLine1 && city && state && postalCode && country);
  }, [billingName, addressLine1, city, state, postalCode, country]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid) return;

    const formData = {
      name: billingName,
      address_line_1: addressLine1,
      address_line_2: addressLine2,
      city,
      state,
      postal_code: postalCode,
      country,
      // Only include tax_id if country is India and showTaxIdField is true
      ...(country === "IN" && showTaxIdField && { tax_id: taxId }),
    };

    await onSubmit(formData);
  };

  const handleCancel = () => {
    // Reset form to original values
    if (initialData) {
      setBillingName(initialData.name || "");
      setAddressLine1(initialData.address_line_1 || "");
      setAddressLine2(initialData.address_line_2 || "");
      setCity(initialData.city || "");
      setState(initialData.state || "");
      setPostalCode(initialData.postal_code || "");
      setCountry(initialData.country || "");
      setTaxId(initialData.tax_id || "");
    } else {
      // Clear all fields if no initial data
      setBillingName("");
      setAddressLine1("");
      setAddressLine2("");
      setCity("");
      setState("");
      setPostalCode("");
      setCountry("");
      setTaxId("");
    }

    onCancel?.();
  };

  return (
    <form className={Styles.billingAddressForm} onSubmit={handleSubmit}>
      <div className={Styles.formContent}>
        <div className={Styles.formField}>
          <label className={Styles.fieldLabel}>Name *</label>
          <input
            type="text"
            value={billingName}
            onChange={(e) => setBillingName(e.target.value)}
            className={Styles.input}
            required
            placeholder="Enter your full name"
          />
        </div>

        <div className={Styles.formField}>
          <label className={Styles.fieldLabel}>Address line 1 *</label>
          <input
            type="text"
            value={addressLine1}
            onChange={(e) => setAddressLine1(e.target.value)}
            placeholder="123 Main Street"
            className={Styles.input}
            required
          />
        </div>

        <div className={Styles.formField}>
          <label className={Styles.fieldLabel}>Address line 2 (optional)</label>
          <input
            type="text"
            value={addressLine2}
            onChange={(e) => setAddressLine2(e.target.value)}
            placeholder="Apartment, suite, unit, building, floor, etc."
            className={Styles.input}
          />
        </div>

        <div className={Styles.gridTwoColumns}>
          <div className={Styles.formField}>
            <label className={Styles.fieldLabel}>Country *</label>
            <select
              className={Styles.select}
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                // Clear tax_id when country changes from India
                if (e.target.value !== "IN") {
                  setTaxId("");
                }
              }}
              required
            >
              <option value="">Select country</option>
              {countryOptions.map((countryOption) => (
                <option key={countryOption.value} value={countryOption.value}>
                  {countryOption.label}
                </option>
              ))}
            </select>
          </div>
          <div className={Styles.formField}>
            <label className={Styles.fieldLabel}>Postal code *</label>
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="12345"
              className={Styles.input}
              required
            />
          </div>
        </div>

        <div className={Styles.gridTwoColumns}>
          <div className={Styles.formField}>
            <label className={Styles.fieldLabel}>City *</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={Styles.input}
              required
              placeholder="Enter city"
            />
          </div>
          <div className={Styles.formField}>
            <label className={Styles.fieldLabel}>State / Province *</label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className={Styles.input}
              required
              placeholder="Enter state/province"
            />
          </div>
        </div>

        {/* Tax ID Section - Only show when India is selected and showTaxIdField is true */}
        {country === "IN" && showTaxIdField && (
          <div className={Styles.taxIdSection}>
            <div className={Styles.formField}>
              <label className={Styles.fieldLabel}>Tax ID (GST)</label>
              <div className={Styles.taxIdInput}>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="12ABCDE3456FGZH"
                  className={Styles.input}
                  pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}"
                  title="Please enter a valid GST number (e.g., 12ABCDE3456FGZH)"
                />
                {taxId && (
                  <button
                    type="button"
                    className={Styles.clearBtn}
                    onClick={() => setTaxId("")}
                    aria-label="Clear tax ID"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={Styles.formFooter}>
        <div className={Styles.formActions}>
          {showCancelButton && (
            <button type="button" className={Styles.cancelBtn} onClick={handleCancel} disabled={isLoading}>
              {cancelButtonText}
            </button>
          )}
          <button type="submit" className={Styles.saveBtn} disabled={!isFormValid || !hasChanges || isLoading}>
            {isLoading ? "Saving..." : submitButtonText}
          </button>
        </div>
      </div>
    </form>
  );
};

export default BillingAddressForm;
