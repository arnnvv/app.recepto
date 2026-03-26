import React, { useState } from "react";
import ReactPortal from "@app/components/ReactPortal";
import ModalWrapper from "@components/Modal";
import { Eye, EyeOff, ChevronDown, ChevronUp } from "lucide-react";
import { useConnectEmailUnipileMutation, EncryptionType } from "@app/services/api/backend";
import ProfileSelector from "@features/pages/Settings/OutreachAccounts/components/ProfileSelector";
import Styles from "./ConnectMailboxModal.module.scss";

interface ConnectMailboxModalProps {
  onClose: () => void;
  onSuccess: () => void;
  isFirstAccount?: boolean;
  outreach_config_id?: string | null;
  /** When true, render inline (used by DraftMessageIterations). Reverted: always renders as modal. */
  embed?: boolean;
  /** Sync selected outreach profile back to parent when used in step flows. */
  onOutreachConfigChange?: (outreachConfigId: string) => void;
}

interface FormData {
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
}

interface FormErrors {
  [key: string]: string;
}

const ConnectMailboxModal: React.FC<ConnectMailboxModalProps> = ({
  onClose,
  onSuccess,
  outreach_config_id: initialOutreachConfigId = null,
  onOutreachConfigChange,
}) => {
  const [connectEmailUnipile, { isLoading: isConnectingUnipile, error: connectUnipileError }] =
    useConnectEmailUnipileMutation();

  const isLoading = isConnectingUnipile;
  const apiError = connectUnipileError;
  const [outreach_config_id, setOutreachConfigId] = useState<string | null>(initialOutreachConfigId);

  const [formData, setFormData] = useState<FormData>({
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
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showImapPassword, setShowImapPassword] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [signature, setSignature] = useState("");
  const [signatureImage, setSignatureImage] = useState<string | undefined>(undefined);
  const [custom_tracking_url, setCustomTrackingUrl] = useState("");
  const [bcc, setBcc] = useState("");

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

  const handleSignatureImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    readFileAsDataUrl(file)
      .then((dataUrl) => setSignatureImage(dataUrl))
      .catch(() => setSignatureImage(undefined));
    e.target.value = "";
  };

  const handleInputChange = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }

    // Auto-populate SMTP username with email
    if (field === "from_email" && typeof value === "string") {
      setFormData((prev) => ({
        ...prev,
        smtp_username: value,
        imap_host: value.includes("@gmail.com") ? "imap.gmail.com" : prev.imap_host,
      }));
    }

    // Auto-detect hosts based on email domain
    if (field === "from_email" && typeof value === "string") {
      const domain = value.split("@")[1]?.toLowerCase();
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

    // Update ports based on encryption type
    if (field === "smtp_encryption" && typeof value === "string") {
      const port = value === "SSL" ? "465" : value === "TLS" ? "587" : "25";
      setFormData((prev) => ({ ...prev, smtp_port: port }));
    }

    if (field === "imap_encryption" && typeof value === "string") {
      const port = value === "SSL" ? "993" : value === "TLS" ? "143" : "143";
      setFormData((prev) => ({ ...prev, imap_port: port }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!outreach_config_id) {
      newErrors.outreach_config_id = "Please select or create an outreach profile";
    }

    // Basic info validation
    if (!formData.from_name.trim()) {
      newErrors.from_name = "Name is required";
    } else if (formData.from_name.trim().length < 2) {
      newErrors.from_name = "Name must be at least 2 characters";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.from_email.trim()) {
      newErrors.from_email = "Email address is required";
    } else if (!emailRegex.test(formData.from_email)) {
      newErrors.from_email = "Invalid email address";
    }

    // SMTP validation
    if (!formData.smtp_host.trim()) {
      newErrors.smtp_host = "SMTP host is required";
    }

    const smtpPort = parseInt(formData.smtp_port);
    if (!formData.smtp_port || isNaN(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
      newErrors.smtp_port = "Invalid SMTP port";
    }

    if (!formData.smtp_username.trim()) {
      newErrors.smtp_username = "SMTP username is required";
    }

    if (!formData.smtp_password.trim()) {
      newErrors.smtp_password = "SMTP password is required";
    }

    // IMAP validation
    if (!formData.imap_host.trim()) {
      newErrors.imap_host = "IMAP host is required";
    }

    const imapPort = parseInt(formData.imap_port);
    if (!formData.imap_port || isNaN(imapPort) || imapPort < 1 || imapPort > 65535) {
      newErrors.imap_port = "Invalid IMAP port";
    }

    if (formData.use_different_imap) {
      if (!formData.imap_username.trim()) {
        newErrors.imap_username = "IMAP username is required";
      }
      if (!formData.imap_password.trim()) {
        newErrors.imap_password = "IMAP password is required";
      }
    }

    // Advanced validation
    const maxEmails = parseInt(formData.max_email_per_day);
    if (!formData.max_email_per_day || isNaN(maxEmails) || maxEmails < 1) {
      newErrors.max_email_per_day = "Invalid daily limit";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      if (!outreach_config_id) {
        setErrors({ outreach_config_id: "Please select or create an outreach profile" });
        return;
      }

      const imapUser = formData.use_different_imap ? formData.imap_username.trim() : formData.smtp_username.trim();
      const imapPassword = formData.use_different_imap ? formData.imap_password : formData.smtp_password;

      const unipilePayload = {
        outreach_config_id,
        provider: "MAIL" as const,
        imap_user: imapUser,
        smtp_user: formData.smtp_username.trim(),
        imap_password: imapPassword,
        smtp_password: formData.smtp_password,
        imap_host: formData.imap_host.trim(),
        smtp_host: formData.smtp_host.trim(),
        imap_port: parseInt(formData.imap_port, 10),
        smtp_port: parseInt(formData.smtp_port, 10),
        imap_encryption: formData.imap_encryption,
        signature: signature.trim() || "",
        ...(signatureImage ? { signature_image: signatureImage } : {}),
      };

      await connectEmailUnipile(unipilePayload).unwrap();

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to create email account:", err);
    }
  };

  return (
    <ReactPortal>
      <ModalWrapper onClose={onClose} title="Add Email Account">
        <form className={Styles.modalForm} onSubmit={handleSubmit}>
          <div className={Styles.formContent}>
            {/* Tutorial Link */}
            <div className={Styles.tutorialLink}>
              Read the full tutorial on setting up your{" "}
              <a href="https://recepto.ai/resource/fca399bedujbiyyhqprbzm7i" target="_blank" rel="noopener noreferrer">
                email account here
              </a>
            </div>

            <div className={Styles.formSection}>
              <ProfileSelector
                value={outreach_config_id}
                onChange={(id) => {
                  setOutreachConfigId(id);
                  onOutreachConfigChange?.(id);
                }}
                error={errors.outreach_config_id}
                skip={false}
              />
            </div>

            {/* Basic Information */}
            <div className={Styles.formSection}>
              <h3 className={Styles.sectionTitle}>Basic Information</h3>

              <div className={Styles.formGroup}>
                <label htmlFor="from_name" className={Styles.label}>
                  From Name <span className={Styles.required}>*</span>
                </label>
                <input
                  type="text"
                  id="from_name"
                  className={[Styles.input, errors.from_name ? Styles.inputError : ""].filter(Boolean).join(" ")}
                  value={formData.from_name}
                  onChange={(e) => handleInputChange("from_name", e.target.value)}
                  placeholder="John Doe"
                />
                {errors.from_name && <span className={Styles.errorText}>{errors.from_name}</span>}
              </div>

              <div className={Styles.formGroup}>
                <label htmlFor="from_email" className={Styles.label}>
                  Email Address <span className={Styles.required}>*</span>
                </label>
                <input
                  type="email"
                  id="from_email"
                  className={[Styles.input, errors.from_email ? Styles.inputError : ""].filter(Boolean).join(" ")}
                  value={formData.from_email}
                  onChange={(e) => handleInputChange("from_email", e.target.value)}
                  placeholder="john@company.com"
                />
                {errors.from_email && <span className={Styles.errorText}>{errors.from_email}</span>}
              </div>
            </div>

            {/* SMTP Settings */}
            <div className={Styles.formSection}>
              <h3 className={Styles.sectionTitle}>SMTP Settings (sending emails)</h3>

              <div className={Styles.formRow}>
                <div className={Styles.formGroup}>
                  <label htmlFor="smtp_host" className={Styles.label}>
                    SMTP Host <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="smtp_host"
                    className={[Styles.input, errors.smtp_host ? Styles.inputError : ""].filter(Boolean).join(" ")}
                    value={formData.smtp_host}
                    onChange={(e) => handleInputChange("smtp_host", e.target.value)}
                    placeholder="smtp.gmail.com"
                  />
                  {errors.smtp_host && <span className={Styles.errorText}>{errors.smtp_host}</span>}
                </div>

                <div className={Styles.formGroup}>
                  <label htmlFor="smtp_port" className={Styles.label}>
                    SMTP Port <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="number"
                    id="smtp_port"
                    className={[Styles.input, errors.smtp_port ? Styles.inputError : ""].filter(Boolean).join(" ")}
                    value={formData.smtp_port}
                    onChange={(e) => handleInputChange("smtp_port", e.target.value)}
                    placeholder="587"
                  />
                  {errors.smtp_port && <span className={Styles.errorText}>{errors.smtp_port}</span>}
                </div>
              </div>

              <div className={Styles.formGroup}>
                <label htmlFor="smtp_username" className={Styles.label}>
                  User Name <span className={Styles.required}>*</span>
                </label>
                <input
                  type="text"
                  id="smtp_username"
                  className={[Styles.input, errors.smtp_username ? Styles.inputError : ""].filter(Boolean).join(" ")}
                  value={formData.smtp_username}
                  onChange={(e) => handleInputChange("smtp_username", e.target.value)}
                  placeholder="john@company.com"
                />
                {errors.smtp_username && <span className={Styles.errorText}>{errors.smtp_username}</span>}
              </div>

              <div className={Styles.formGroup}>
                <label htmlFor="smtp_password" className={Styles.label}>
                  Password <span className={Styles.required}>*</span>
                </label>
                <div className={Styles.passwordWrapper}>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="smtp_password"
                    className={[Styles.input, errors.smtp_password ? Styles.inputError : ""].filter(Boolean).join(" ")}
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
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.smtp_password && <span className={Styles.errorText}>{errors.smtp_password}</span>}
              </div>

              <div className={Styles.formGroup}>
                <label className={Styles.label}>Encryption Type</label>
                <div className={Styles.radioGroup}>
                  {(["SSL", "TLS", "None"] as EncryptionType[]).map((type) => (
                    <label key={type} className={Styles.radioLabel}>
                      <input
                        type="radio"
                        name="smtp_encryption"
                        value={type}
                        checked={formData.smtp_encryption === type}
                        onChange={(e) => handleInputChange("smtp_encryption", e.target.value as EncryptionType)}
                      />
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Advanced SMTP Settings */}
              <div className={Styles.advancedSection}>
                <button type="button" className={Styles.advancedToggle} onClick={() => setShowAdvanced(!showAdvanced)}>
                  <span>Advanced Settings</span>
                  {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {showAdvanced && (
                  <div className={Styles.advancedContent}>
                    <div className={Styles.formRow}>
                      <div className={Styles.formGroup}>
                        <label htmlFor="max_email_per_day" className={Styles.label}>
                          Message Per Day <span className={Styles.required}>*</span>
                        </label>
                        <input
                          type="number"
                          id="max_email_per_day"
                          className={[Styles.input, errors.max_email_per_day ? Styles.inputError : ""]
                            .filter(Boolean)
                            .join(" ")}
                          value={formData.max_email_per_day}
                          onChange={(e) => handleInputChange("max_email_per_day", e.target.value)}
                          placeholder="25"
                        />
                        {errors.max_email_per_day && (
                          <span className={Styles.errorText}>{errors.max_email_per_day}</span>
                        )}
                      </div>

                      <div className={Styles.formGroup}>
                        <label htmlFor="min_time_gap" className={Styles.label}>
                          Minimum time gap (min)
                        </label>
                        <input
                          type="number"
                          id="min_time_gap"
                          className={Styles.input}
                          value={formData.min_time_gap}
                          onChange={(e) => handleInputChange("min_time_gap", e.target.value)}
                          placeholder="Optional"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* IMAP Settings */}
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
                  <label htmlFor="imap_host" className={Styles.label}>
                    IMAP Host <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="imap_host"
                    className={[Styles.input, errors.imap_host ? Styles.inputError : ""].filter(Boolean).join(" ")}
                    value={formData.imap_host}
                    onChange={(e) => handleInputChange("imap_host", e.target.value)}
                    placeholder="imap.gmail.com"
                  />
                  {errors.imap_host && <span className={Styles.errorText}>{errors.imap_host}</span>}
                </div>

                <div className={Styles.formGroup}>
                  <label htmlFor="imap_port" className={Styles.label}>
                    IMAP Port <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="number"
                    id="imap_port"
                    className={[Styles.input, errors.imap_port ? Styles.inputError : ""].filter(Boolean).join(" ")}
                    value={formData.imap_port}
                    onChange={(e) => handleInputChange("imap_port", e.target.value)}
                    placeholder="993"
                  />
                  {errors.imap_port && <span className={Styles.errorText}>{errors.imap_port}</span>}
                </div>
              </div>

              {formData.use_different_imap && (
                <>
                  <div className={Styles.formGroup}>
                    <label htmlFor="imap_username" className={Styles.label}>
                      IMAP Username <span className={Styles.required}>*</span>
                    </label>
                    <input
                      type="text"
                      id="imap_username"
                      className={[Styles.input, errors.imap_username ? Styles.inputError : ""]
                        .filter(Boolean)
                        .join(" ")}
                      value={formData.imap_username}
                      onChange={(e) => handleInputChange("imap_username", e.target.value)}
                      placeholder="john@company.com"
                    />
                    {errors.imap_username && <span className={Styles.errorText}>{errors.imap_username}</span>}
                  </div>

                  <div className={Styles.formGroup}>
                    <label htmlFor="imap_password" className={Styles.label}>
                      IMAP Password <span className={Styles.required}>*</span>
                    </label>
                    <div className={Styles.passwordWrapper}>
                      <input
                        type={showImapPassword ? "text" : "password"}
                        id="imap_password"
                        className={[Styles.input, errors.imap_password ? Styles.inputError : ""]
                          .filter(Boolean)
                          .join(" ")}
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
                        {showImapPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.imap_password && <span className={Styles.errorText}>{errors.imap_password}</span>}
                  </div>
                </>
              )}

              <div className={Styles.formGroup}>
                <label className={Styles.label}>Encryption Type</label>
                <div className={Styles.radioGroup}>
                  {(["SSL", "TLS", "None"] as EncryptionType[]).map((type) => (
                    <label key={type} className={Styles.radioLabel}>
                      <input
                        type="radio"
                        name="imap_encryption"
                        value={type}
                        checked={formData.imap_encryption === type}
                        onChange={(e) => handleInputChange("imap_encryption", e.target.value as EncryptionType)}
                      />
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className={Styles.formSection}>
              <h3 className={Styles.sectionTitle}>Email Signature</h3>

              <div className={Styles.formGroup}>
                <label htmlFor="signature" className={Styles.label}>
                  Signature text
                </label>
                <textarea
                  id="signature"
                  className={Styles.input}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="e.g. Best regards,&#10;Your Name"
                  rows={4}
                />
              </div>

              <div className={Styles.formGroup}>
                <label htmlFor="signature_image" className={Styles.label}>
                  Signature image (optional)
                </label>
                <input
                  id="signature_image"
                  type="file"
                  accept="image/*"
                  className={Styles.input}
                  onChange={handleSignatureImageChange}
                  aria-label="Choose signature image"
                />
                {signatureImage && (
                  <img src={signatureImage} alt="Signature preview" className={Styles.signatureImagePreview} />
                )}
              </div>
            </div>

            {/* Additional Settings */}
            {showAdvanced && (
              <div className={Styles.formSection}>
                <h3 className={Styles.sectionTitle}>Additional Settings</h3>

                <div className={Styles.formGroup}>
                  <label htmlFor="custom_tracking_url" className={Styles.label}>
                    Custom Tracking URL
                  </label>
                  <input
                    type="text"
                    id="custom_tracking_url"
                    className={Styles.input}
                    value={custom_tracking_url}
                    onChange={(e) => setCustomTrackingUrl(e.target.value)}
                    placeholder="https://example.com/track"
                  />
                </div>

                <div className={Styles.formGroup}>
                  <label htmlFor="bcc" className={Styles.label}>
                    BCC Email Address
                  </label>
                  <input
                    type="email"
                    id="bcc"
                    className={Styles.input}
                    value={bcc}
                    onChange={(e) => setBcc(e.target.value)}
                    placeholder="bcc@example.com"
                  />
                </div>
              </div>
            )}

            {/* API Error Display */}
            {apiError && (
              <div className={Styles.apiError}>
                <strong>Error:</strong>{" "}
                {(apiError as { data?: { message?: string } })?.data?.message ||
                  "Failed to connect email account. Please check your credentials and try again."}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className={Styles.formActions}>
            <button type="button" className={Styles.cancelButton} onClick={onClose} disabled={isLoading}>
              Cancel
            </button>
            <button type="submit" className={Styles.saveButton} disabled={isLoading}>
              {isLoading ? "Connecting..." : "Connect & Save"}
            </button>
          </div>
        </form>
      </ModalWrapper>
    </ReactPortal>
  );
};

export default ConnectMailboxModal;
