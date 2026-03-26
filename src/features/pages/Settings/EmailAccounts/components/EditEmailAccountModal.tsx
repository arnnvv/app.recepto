import React, { useState } from "react";
import ReactPortal from "@app/components/ReactPortal";
import ModalWrapper from "@components/Modal";
import { Eye, EyeOff } from "lucide-react";
import { useUpdateEmailAccountMutation, EncryptionType, EmailAccount } from "@app/services/api/backend";
import Styles from "./ConnectMailboxModal.module.scss";

interface EditEmailAccountModalProps {
  account: EmailAccount;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  from_name: string;
  from_email: string;
  smtp_host: string;
  smtp_port: string;
  user_name: string;
  password: string;
  smtp_encryption: EncryptionType;
  max_email_per_day: string;
  min_time_gap: string;
  is_different_imap_account: boolean;
  imap_host: string;
  imap_port: string;
  imap_username: string;
  imap_password: string;
  imap_encryption: EncryptionType;
}

interface FormErrors {
  [key: string]: string;
}

const EditEmailAccountModal: React.FC<EditEmailAccountModalProps> = ({ account, onClose, onSuccess }) => {
  const [updateEmailAccount, { isLoading, error: apiError }] = useUpdateEmailAccountMutation();

  const [formData, setFormData] = useState<FormData>(() => ({
    from_name: account.from_name || "",
    from_email: account.from_email || "",
    smtp_host: account.smtp_host || "",
    smtp_port: String(account.smtp_port || 587),
    user_name: account.user_name || account.from_email || "",
    password: "", // do not prefill
    smtp_encryption: (account.smtp_port_type as EncryptionType) || "TLS",
    max_email_per_day: String(account.max_email_per_day || 25),
    min_time_gap: account.minTimeToWaitInMins ? String(account.minTimeToWaitInMins) : "",
    is_different_imap_account: !!account.is_different_imap_account,
    imap_host: account.imap_host || "",
    imap_port: String(account.imap_port || 993),
    imap_username: account.imap_username || "",
    imap_password: "", // do not prefill
    imap_encryption: (account.imap_port_type as EncryptionType) || "SSL",
  }));

  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showImapPassword, setShowImapPassword] = useState(false);

  const handleInputChange = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const n = { ...prev };
        delete n[field];
        return n;
      });
    }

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
    if (!formData.from_name.trim()) newErrors.from_name = "Name is required";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.from_email.trim() || !emailRegex.test(formData.from_email))
      newErrors.from_email = "Valid email required";
    if (!formData.smtp_host.trim()) newErrors.smtp_host = "SMTP host is required";
    const smtpPort = parseInt(formData.smtp_port);
    if (!formData.smtp_port || isNaN(smtpPort) || smtpPort < 1 || smtpPort > 65535)
      newErrors.smtp_port = "Invalid SMTP port";
    if (!formData.user_name.trim()) newErrors.user_name = "SMTP username is required";
    const imapPort = parseInt(formData.imap_port);
    if (!formData.imap_host.trim()) newErrors.imap_host = "IMAP host is required";
    if (!formData.imap_port || isNaN(imapPort) || imapPort < 1 || imapPort > 65535)
      newErrors.imap_port = "Invalid IMAP port";
    const maxEmails = parseInt(formData.max_email_per_day);
    if (!formData.max_email_per_day || isNaN(maxEmails) || maxEmails < 1)
      newErrors.max_email_per_day = "Invalid daily limit";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await updateEmailAccount({
        accountId: account.id,
        payload: {
          from_name: formData.from_name.trim(),
          from_email: formData.from_email.trim().toLowerCase(),
          user_name: formData.user_name.trim(),
          password: formData.password ? formData.password : undefined, // send only if changed
          smtp_host: formData.smtp_host.trim(),
          smtp_port: parseInt(formData.smtp_port),
          smtp_port_type: formData.smtp_encryption,
          max_email_per_day: parseInt(formData.max_email_per_day),
          minTimeToWaitInMins: formData.min_time_gap ? parseInt(formData.min_time_gap) : undefined,
          is_different_imap_account: formData.is_different_imap_account,
          imap_host: formData.imap_host.trim(),
          imap_port: parseInt(formData.imap_port),
          imap_port_type: formData.imap_encryption,
          imap_username: formData.is_different_imap_account ? formData.imap_username.trim() : undefined,
          imap_password:
            formData.is_different_imap_account && formData.imap_password ? formData.imap_password : undefined,
        },
      }).unwrap();
      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to update email account:", err);
    }
  };

  return (
    <ReactPortal>
      <ModalWrapper onClose={onClose} title="Edit Email Account">
        <form className={Styles.modalForm} onSubmit={handleSubmit}>
          <div className={Styles.formContent}>
            <div className={Styles.formSection}>
              <h3 className={Styles.sectionTitle}>Basic Information</h3>
              <div className={Styles.formGroup}>
                <label htmlFor="from_name" className={Styles.label}>
                  From Name <span className={Styles.required}>*</span>
                </label>
                <input
                  type="text"
                  id="from_name"
                  className={`${Styles.input} ${errors.from_name ? Styles.inputError : ""}`}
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
                  className={`${Styles.input} ${errors.from_email ? Styles.inputError : ""}`}
                  value={formData.from_email}
                  onChange={(e) => handleInputChange("from_email", e.target.value)}
                  placeholder="john@company.com"
                />
                {errors.from_email && <span className={Styles.errorText}>{errors.from_email}</span>}
              </div>
            </div>

            <div className={Styles.formSection}>
              <h3 className={Styles.sectionTitle}>SMTP Settings</h3>
              <div className={Styles.formRow}>
                <div className={Styles.formGroup}>
                  <label htmlFor="smtp_host" className={Styles.label}>
                    SMTP Host <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="smtp_host"
                    className={`${Styles.input} ${errors.smtp_host ? Styles.inputError : ""}`}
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
                    className={`${Styles.input} ${errors.smtp_port ? Styles.inputError : ""}`}
                    value={formData.smtp_port}
                    onChange={(e) => handleInputChange("smtp_port", e.target.value)}
                    placeholder="587"
                  />
                  {errors.smtp_port && <span className={Styles.errorText}>{errors.smtp_port}</span>}
                </div>
              </div>
              <div className={Styles.formGroup}>
                <label htmlFor="user_name" className={Styles.label}>
                  User Name <span className={Styles.required}>*</span>
                </label>
                <input
                  type="text"
                  id="user_name"
                  className={`${Styles.input} ${errors.user_name ? Styles.inputError : ""}`}
                  value={formData.user_name}
                  onChange={(e) => handleInputChange("user_name", e.target.value)}
                  placeholder="john@company.com"
                />
                {errors.user_name && <span className={Styles.errorText}>{errors.user_name}</span>}
              </div>
              <div className={Styles.formGroup}>
                <label htmlFor="password" className={Styles.label}>
                  Password
                </label>
                <div className={Styles.passwordWrapper}>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    className={`${Styles.input}`}
                    value={formData.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    placeholder="Leave blank to keep unchanged"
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
            </div>

            <div className={Styles.formSection}>
              <h3 className={Styles.sectionTitle}>IMAP Settings</h3>
              <div className={Styles.formRow}>
                <div className={Styles.formGroup}>
                  <label htmlFor="imap_host" className={Styles.label}>
                    IMAP Host <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="imap_host"
                    className={`${Styles.input} ${errors.imap_host ? Styles.inputError : ""}`}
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
                    className={`${Styles.input} ${errors.imap_port ? Styles.inputError : ""}`}
                    value={formData.imap_port}
                    onChange={(e) => handleInputChange("imap_port", e.target.value)}
                    placeholder="993"
                  />
                  {errors.imap_port && <span className={Styles.errorText}>{errors.imap_port}</span>}
                </div>
              </div>
              <div className={Styles.formRow}>
                <div className={Styles.formGroup}>
                  <label htmlFor="imap_username" className={Styles.label}>
                    IMAP Username
                  </label>
                  <input
                    type="text"
                    id="imap_username"
                    className={`${Styles.input}`}
                    value={formData.imap_username}
                    onChange={(e) => handleInputChange("imap_username", e.target.value)}
                    placeholder="john@company.com"
                  />
                </div>
                <div className={Styles.formGroup}>
                  <label htmlFor="imap_password" className={Styles.label}>
                    IMAP Password
                  </label>
                  <div className={Styles.passwordWrapper}>
                    <input
                      type={showImapPassword ? "text" : "password"}
                      id="imap_password"
                      className={`${Styles.input}`}
                      value={formData.imap_password}
                      onChange={(e) => handleInputChange("imap_password", e.target.value)}
                      placeholder="Leave blank to keep unchanged"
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
                </div>
              </div>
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

            {apiError && (
              <div className={Styles.apiError}>
                <strong>Error:</strong> {(apiError as any)?.data?.message || "Failed to update email account."}
              </div>
            )}
          </div>

          <div className={Styles.formActions}>
            <button type="button" className={Styles.cancelButton} onClick={onClose} disabled={isLoading}>
              Cancel
            </button>
            <button type="submit" className={Styles.saveButton} disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </ModalWrapper>
    </ReactPortal>
  );
};

export default EditEmailAccountModal;
