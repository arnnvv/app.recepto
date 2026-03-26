import { useState, useMemo } from "react";
import {
  useConnectEmailUnipileMutation,
  useConnectLinkedinToConfigMutation,
  EncryptionType,
} from "@app/services/api/backend";
import ProfileSelector from "@features/pages/Settings/OutreachAccounts/components/ProfileSelector";
import { OutreachConfig } from "@app/services/api/backend";
import type { AccountItem, SenderWizardMode } from "../../../../types";
import { Eye, EyeOff } from "lucide-react";
import ReactCountryFlag from "react-country-flag";

import Styles from "./index.module.scss";

type SenderAccountSetupGlassWizardProps = {
  mode: SenderWizardMode;
  defaultChannel: "email" | "linkedin";
  initialConfigId: string | null;
  accounts: AccountItem[];
  outreachConfigs: OutreachConfig[];
  onClose: () => void;
  onSuccess: (selectedConfigId: string | null) => void;
};

// Types mapped from both email and linkedin forms
type FormState = {
  // Email fields
  from_name: string;
  from_email: string;
  smtp_host: string;
  smtp_port: string;
  smtp_username: string;
  smtp_password: string;
  smtp_encryption: EncryptionType;
  max_email_per_day: string;
  min_time_gap: string;
  use_different_imap: boolean;
  imap_host: string;
  imap_port: string;
  imap_username: string;
  imap_password: string;
  imap_encryption: EncryptionType;
  signature: string;
  // LinkedIn fields
  linkedin_email: string;
  linkedin_password: string;
  totp_secret: string;
  country_code: string;
};

const allowedCountries = [
  { code: "ar", name: "Argentina" },
  { code: "au", name: "Australia" },
  { code: "at", name: "Austria" },
  { code: "ca", name: "Canada" },
  { code: "fr", name: "France" },
  { code: "de", name: "Germany" },
  { code: "in", name: "India" },
  { code: "it", name: "Italy" },
  { code: "jp", name: "Japan" },
  { code: "nl", name: "Netherlands" },
  { code: "sg", name: "Singapore" },
  { code: "es", name: "Spain" },
  { code: "se", name: "Sweden" },
  { code: "ch", name: "Switzerland" },
  { code: "gb", name: "United Kingdom" },
  { code: "us", name: "United States" },
];

const INITIAL_FORM_STATE: FormState = {
  from_name: "",
  from_email: "",
  smtp_host: "",
  smtp_port: "587",
  smtp_username: "",
  smtp_password: "",
  smtp_encryption: "TLS",
  max_email_per_day: "25",
  min_time_gap: "",
  use_different_imap: false,
  imap_host: "",
  imap_port: "993",
  imap_username: "",
  imap_password: "",
  imap_encryption: "SSL",
  signature: "",
  linkedin_email: "",
  linkedin_password: "",
  totp_secret: "",
  country_code: "in",
};

export const SenderAccountSetupGlassWizard = ({
  defaultChannel,
  initialConfigId,
  onClose,
  onSuccess,
}: SenderAccountSetupGlassWizardProps) => {
  const [outreachConfigId, setOutreachConfigId] = useState<string | null>(initialConfigId);
  const [formData, setFormData] = useState<FormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [showImapPassword, setShowImapPassword] = useState(false);
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Mutations
  const [connectEmailUnipile, { isLoading: isConnectingEmailUnipile }] = useConnectEmailUnipileMutation();
  const [connectLinkedinToConfig, { isLoading: isConnectingLinkedin }] = useConnectLinkedinToConfigMutation();

  const isConnecting = isConnectingEmailUnipile || isConnectingLinkedin;

  const handleInputChange = (field: keyof FormState, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }

    // Auto-detect functionality for email
    if (defaultChannel === "email") {
      if (field === "from_email" && typeof value === "string") {
        const domain = value.split("@")[1]?.toLowerCase();
        setFormData((prev) => ({
          ...prev,
          smtp_username: value,
          imap_host: value.includes("@gmail.com") ? "imap.gmail.com" : prev.imap_host,
        }));

        if (domain?.includes("gmail")) {
          setFormData((prev) => ({
            ...prev,
            smtp_host: "smtp.gmail.com",
            imap_host: "imap.gmail.com",
          }));
        } else if (domain?.includes("outlook") || domain?.includes("hotmail")) {
          setFormData((prev) => ({
            ...prev,
            smtp_host: "smtp-mail.outlook.com",
            imap_host: "outlook.office365.com",
          }));
        }
      }

      if (field === "smtp_encryption" && typeof value === "string") {
        const port = value === "SSL" ? "465" : value === "TLS" ? "587" : "25";
        setFormData((prev) => ({ ...prev, smtp_port: port }));
      }

      if (field === "imap_encryption" && typeof value === "string") {
        const port = value === "SSL" ? "993" : value === "TLS" ? "143" : "143";
        setFormData((prev) => ({ ...prev, imap_port: port }));
      }
    }
  };

  const getSelectedCountry = () => {
    return allowedCountries.find((c) => c.code === formData.country_code) || allowedCountries[0];
  };

  const handleSubmit = async () => {
    if (!outreachConfigId) return;

    try {
      if (defaultChannel === "email") {
        const imapUser = formData.use_different_imap ? formData.imap_username.trim() : formData.smtp_username.trim();
        const imapPassword = formData.use_different_imap ? formData.imap_password : formData.smtp_password;
        await connectEmailUnipile({
          outreach_config_id: outreachConfigId,
          provider: "MAIL",
          imap_user: imapUser,
          smtp_user: formData.smtp_username.trim(),
          imap_password: imapPassword,
          smtp_password: formData.smtp_password,
          imap_host: formData.imap_host.trim(),
          smtp_host: formData.smtp_host.trim(),
          imap_port: parseInt(formData.imap_port, 10),
          smtp_port: parseInt(formData.smtp_port, 10),
          imap_encryption: formData.imap_encryption,
          signature: formData.signature,
        }).unwrap();
      } else {
        await connectLinkedinToConfig({
          outreach_config_id: outreachConfigId,
          linkedin_username: formData.linkedin_email.trim(),
          linkedin_password: formData.linkedin_password,
          totp_secret: formData.totp_secret.trim(),
          country_code: formData.country_code,
        }).unwrap();
      }
      onSuccess(outreachConfigId);
    } catch (err) {
      console.error(err);
      // Let user know there was an error via a top level notification or toast ideally
    }
  };

  const isFormValid = useMemo(() => {
    if (!outreachConfigId) return false;
    if (defaultChannel === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!formData.from_name.trim() || !formData.from_email.trim() || !emailRegex.test(formData.from_email))
        return false;
      if (
        !formData.smtp_host.trim() ||
        !formData.smtp_port ||
        !formData.smtp_username.trim() ||
        !formData.smtp_password
      )
        return false;
      if (!formData.imap_host.trim() || !formData.imap_port) return false;
      if (formData.use_different_imap && (!formData.imap_username.trim() || !formData.imap_password)) return false;
      return true;
    }
    return (
      !!formData.linkedin_email.trim() &&
      !!formData.linkedin_password &&
      !!formData.totp_secret.trim() &&
      !!formData.country_code
    );
  }, [
    outreachConfigId,
    defaultChannel,
    formData.from_name,
    formData.from_email,
    formData.smtp_host,
    formData.smtp_port,
    formData.smtp_username,
    formData.smtp_password,
    formData.imap_host,
    formData.imap_port,
    formData.imap_username,
    formData.imap_password,
    formData.use_different_imap,
    formData.linkedin_email,
    formData.linkedin_password,
    formData.totp_secret,
    formData.country_code,
  ]);

  return (
    <div className={Styles.glassOverlay}>
      <div className={Styles.glassBackground} onClick={onClose} />
      <div className={Styles.glassModalContainer}>
        {/* Header */}
        <div className={Styles.glassModalHeader}>
          <div className={Styles.headerLeft}>
            <div className={Styles.headerTitle}>
              {defaultChannel === "email" ? "Add Email Account" : "Add LinkedIn Account"}
            </div>
          </div>
          <div className={Styles.headerRight}>
            <div className={Styles.headerProfileSelector}>
              <ProfileSelector
                value={outreachConfigId}
                onChange={(id) => setOutreachConfigId(id)}
                error={errors.outreachConfigId}
                skip={false}
                hideLabel={true}
              />
            </div>
            <button className={Styles.closeIconButton} onClick={onClose} aria-label="Close">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18"></path>
                <path d="m6 6 12 12"></path>
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className={Styles.glassModalScrollAreaWrapper}>
          <div className={Styles.glassModalScrollArea}>
            <form className={Styles.modalForm}>
              <div className={Styles.formContent}>
                <div className={Styles.tutorialLink}>
                  Read the full tutorial on setting up your{" "}
                  <a href="#" target="_blank" rel="noopener noreferrer">
                    {defaultChannel === "email" ? "email account here" : "LinkedIn account here"}
                  </a>
                </div>

                {defaultChannel === "email" ? (
                  <>
                    <div className={Styles.formSection}>
                      <h3 className={Styles.sectionTitle}>Basic Information</h3>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>
                          From Name <span className={Styles.required}>*</span>
                        </label>
                        <input
                          type="text"
                          className={Styles.input}
                          value={formData.from_name}
                          onChange={(e) => handleInputChange("from_name", e.target.value)}
                          placeholder="John Doe"
                        />
                        {errors.from_name && <div className={Styles.errorText}>{errors.from_name}</div>}
                      </div>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>
                          Email Address <span className={Styles.required}>*</span>
                        </label>
                        <input
                          type="email"
                          className={Styles.input}
                          value={formData.from_email}
                          onChange={(e) => handleInputChange("from_email", e.target.value)}
                          placeholder="john@company.com"
                        />
                        {errors.from_email && <div className={Styles.errorText}>{errors.from_email}</div>}
                      </div>
                    </div>

                    <div className={Styles.formSection}>
                      <h3 className={Styles.sectionTitle}>SMTP Settings (sending emails)</h3>
                      <div className={Styles.formRow}>
                        <div className={Styles.formGroup}>
                          <label className={Styles.label}>
                            SMTP Host <span className={Styles.required}>*</span>
                          </label>
                          <input
                            type="text"
                            className={Styles.input}
                            value={formData.smtp_host}
                            onChange={(e) => handleInputChange("smtp_host", e.target.value)}
                            placeholder="smtp.gmail.com"
                          />
                          {errors.smtp_host && <div className={Styles.errorText}>{errors.smtp_host}</div>}
                        </div>
                        <div className={Styles.formGroup}>
                          <label className={Styles.label}>
                            SMTP Port <span className={Styles.required}>*</span>
                          </label>
                          <input
                            type="number"
                            className={Styles.input}
                            value={formData.smtp_port}
                            onChange={(e) => handleInputChange("smtp_port", e.target.value)}
                            placeholder="587"
                          />
                        </div>
                      </div>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>
                          User Name <span className={Styles.required}>*</span>
                        </label>
                        <input
                          type="text"
                          className={Styles.input}
                          value={formData.smtp_username}
                          onChange={(e) => handleInputChange("smtp_username", e.target.value)}
                          placeholder="john@company.com"
                        />
                      </div>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>
                          Password <span className={Styles.required}>*</span>
                        </label>
                        <div className={Styles.passwordWrapper}>
                          <input
                            type={showPassword ? "text" : "password"}
                            className={Styles.input}
                            value={formData.smtp_password}
                            onChange={(e) => handleInputChange("smtp_password", e.target.value)}
                            placeholder="••••••••"
                          />
                          <button
                            type="button"
                            className={Styles.passwordToggle}
                            onClick={() => setShowPassword(!showPassword)}
                            tabIndex={-1}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>Encryption Type</label>
                        <div className={Styles.radioGroup}>
                          {(["SSL", "TLS", "None"] as EncryptionType[]).map((t) => (
                            <label key={t} className={Styles.radioLabel}>
                              <input
                                type="radio"
                                value={t}
                                checked={formData.smtp_encryption === t}
                                onChange={(e) => handleInputChange("smtp_encryption", e.target.value)}
                              />
                              <span>{t}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className={Styles.advancedSection}>
                        <button
                          type="button"
                          className={Styles.advancedToggle}
                          onClick={() => setShowAdvanced(!showAdvanced)}
                        >
                          <span>Advanced Settings</span>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{
                              transform: showAdvanced ? "rotate(180deg)" : "none",
                              transition: "transform 0.2s",
                            }}
                          >
                            <path d="m6 9 6 6 6-6"></path>
                          </svg>
                        </button>
                      </div>

                      {showAdvanced && (
                        <div className={Styles.formRow}>
                          <div className={Styles.formGroup}>
                            <label className={Styles.label}>Max Emails Per Day</label>
                            <input
                              type="number"
                              className={Styles.input}
                              value={formData.max_email_per_day}
                              onChange={(e) => handleInputChange("max_email_per_day", e.target.value)}
                            />
                          </div>
                          <div className={Styles.formGroup}>
                            <label className={Styles.label}>Min Time Gap (min)</label>
                            <input
                              type="number"
                              className={Styles.input}
                              value={formData.min_time_gap}
                              onChange={(e) => handleInputChange("min_time_gap", e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className={Styles.formSection}>
                      <h3 className={Styles.sectionTitle}>IMAP Settings (receives emails)</h3>
                      <div className={Styles.formGroup}>
                        <label className={Styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={formData.use_different_imap}
                            onChange={(e) => handleInputChange("use_different_imap", e.target.checked)}
                          />
                          <span>Use different email accounts for receiving emails</span>
                        </label>
                      </div>
                      <div className={Styles.formRow}>
                        <div className={Styles.formGroup}>
                          <label className={Styles.label}>
                            IMAP Host <span className={Styles.required}>*</span>
                          </label>
                          <input
                            type="text"
                            className={Styles.input}
                            value={formData.imap_host}
                            onChange={(e) => handleInputChange("imap_host", e.target.value)}
                            placeholder="imap.gmail.com"
                          />
                        </div>
                        <div className={Styles.formGroup}>
                          <label className={Styles.label}>
                            IMAP Port <span className={Styles.required}>*</span>
                          </label>
                          <input
                            type="number"
                            className={Styles.input}
                            value={formData.imap_port}
                            onChange={(e) => handleInputChange("imap_port", e.target.value)}
                            placeholder="993"
                          />
                        </div>
                      </div>
                      {formData.use_different_imap && (
                        <>
                          <div className={Styles.formGroup}>
                            <label className={Styles.label}>
                              IMAP Username <span className={Styles.required}>*</span>
                            </label>
                            <input
                              type="text"
                              className={Styles.input}
                              value={formData.imap_username}
                              onChange={(e) => handleInputChange("imap_username", e.target.value)}
                            />
                          </div>
                          <div className={Styles.formGroup}>
                            <label className={Styles.label}>
                              IMAP Password <span className={Styles.required}>*</span>
                            </label>
                            <div className={Styles.passwordWrapper}>
                              <input
                                type={showImapPassword ? "text" : "password"}
                                className={Styles.input}
                                value={formData.imap_password}
                                onChange={(e) => handleInputChange("imap_password", e.target.value)}
                                placeholder="••••••••"
                              />
                              <button
                                type="button"
                                className={Styles.passwordToggle}
                                onClick={() => setShowImapPassword(!showImapPassword)}
                                tabIndex={-1}
                              >
                                {showImapPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>Encryption Type</label>
                        <div className={Styles.radioGroup}>
                          {(["SSL", "TLS", "None"] as EncryptionType[]).map((t) => (
                            <label key={t} className={Styles.radioLabel}>
                              <input
                                type="radio"
                                value={t}
                                checked={formData.imap_encryption === t}
                                onChange={(e) => handleInputChange("imap_encryption", e.target.value)}
                              />
                              <span>{t}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className={Styles.formSection}>
                      <h3 className={Styles.sectionTitle}>Email Signature</h3>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>Signature text</label>
                        <textarea
                          className={Styles.textarea}
                          placeholder="e.g. Best regards,&#10;Your Name"
                          rows={4}
                          value={formData.signature}
                          onChange={(e) => handleInputChange("signature", e.target.value)}
                        />
                      </div>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>Signature image (optional)</label>
                        <input
                          type="file"
                          accept="image/*"
                          className={Styles.fileInput}
                          aria-label="Choose signature image"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={Styles.formSection}>
                      <h3 className={Styles.sectionTitle}>Credentials</h3>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>
                          Email <span className={Styles.required}>*</span>
                        </label>
                        <input
                          type="email"
                          className={Styles.input}
                          value={formData.linkedin_email}
                          onChange={(e) => handleInputChange("linkedin_email", e.target.value)}
                          placeholder="Enter your email"
                        />
                        {errors.linkedin_email && <div className={Styles.errorText}>{errors.linkedin_email}</div>}
                      </div>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>
                          Password <span className={Styles.required}>*</span>
                        </label>
                        <div className={Styles.passwordWrapper}>
                          <input
                            type={showPassword ? "text" : "password"}
                            className={Styles.input}
                            value={formData.linkedin_password}
                            onChange={(e) => handleInputChange("linkedin_password", e.target.value)}
                            placeholder="••••••••"
                          />
                          <button
                            type="button"
                            className={Styles.passwordToggle}
                            onClick={() => setShowPassword(!showPassword)}
                            tabIndex={-1}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                        {errors.linkedin_password && <div className={Styles.errorText}>{errors.linkedin_password}</div>}
                      </div>
                      <div className={Styles.formGroup}>
                        <div className={Styles.labelRow}>
                          <label className={Styles.label}>
                            TOTP Secret <span className={Styles.required}>*</span>
                          </label>
                        </div>
                        <input
                          type="text"
                          className={Styles.input}
                          value={formData.totp_secret}
                          onChange={(e) => handleInputChange("totp_secret", e.target.value)}
                          placeholder="Paste your LinkedIn authenticator secret"
                        />
                        {errors.totp_secret && <div className={Styles.errorText}>{errors.totp_secret}</div>}
                      </div>
                    </div>

                    <div className={Styles.formSection}>
                      <h3 className={Styles.sectionTitle}>Localization</h3>
                      <div className={Styles.formGroup}>
                        <label className={Styles.label}>Country</label>
                        <div className={Styles.localizationDropdown}>
                          <button
                            type="button"
                            className={Styles.localizationDropdownTrigger}
                            onClick={() => setIsCountryDropdownOpen(!isCountryDropdownOpen)}
                          >
                            <span className={Styles.localizationDropdownSelected}>
                              <ReactCountryFlag
                                countryCode={getSelectedCountry().code.toUpperCase()}
                                svg
                                style={{ width: "20px", height: "15px" }}
                              />
                              <span>{getSelectedCountry().name}</span>
                            </span>
                            <span className={Styles.dropdownIcon}>▼</span>
                          </button>
                          {isCountryDropdownOpen && (
                            <div className={Styles.localizationDropdownMenu}>
                              {allowedCountries.map((c) => (
                                <button
                                  key={c.code}
                                  type="button"
                                  className={Styles.localizationDropdownOption}
                                  onClick={() => {
                                    handleInputChange("country_code", c.code);
                                    setIsCountryDropdownOpen(false);
                                  }}
                                >
                                  <ReactCountryFlag
                                    countryCode={c.code.toUpperCase()}
                                    svg
                                    style={{ width: "20px", height: "15px" }}
                                  />
                                  <span>{c.name}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>

        {/* Footer */}
        <div className={Styles.glassModalFooter}>
          <button className={Styles.backButton} onClick={onClose} disabled={isConnecting}>
            Cancel
          </button>
          <button className={Styles.saveButton} onClick={handleSubmit} disabled={!isFormValid || isConnecting}>
            {isConnecting ? "Saving..." : "Connect & Save"}
          </button>
        </div>
      </div>
    </div>
  );
};
