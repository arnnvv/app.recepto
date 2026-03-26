import React, { useMemo, useState, useRef, useEffect } from "react";
import ReactPortal from "@app/components/ReactPortal";
import ModalWrapper from "@components/Modal";
// import { TabToggle } from "@app/components/TabToggle";
import { Eye, EyeOff, ChevronDown, ChevronUp, ShieldCheck, BookOpen, ArrowRight } from "lucide-react";
import ReactCountryFlag from "react-country-flag";
import Linkedin from "@assets/icons/social/linkedin.png";
import { useConnectLinkedinToConfigMutation } from "@app/services/api/backend";
import ProfileSelector from "@features/pages/Settings/OutreachAccounts/components/ProfileSelector";
import Styles from "./index.module.scss";

/** Blog URL for the TOTP secret tutorial. Update this to your actual tutorial link. */
const TOTP_TUTORIAL_BLOG_URL = "https://recepto.ai/blog/olpqxz0w4ss4j1mjakyg5dbk";

interface AddLinkedinAccountModalProps {
  onClose: () => void;
  onSuccess?: () => void;
  outreach_config_id?: string | null;
  /** When true, render only the form content (no portal/modal wrapper) for use as an in-dialog step */
  embed?: boolean;
  /** Sync selected outreach profile back to parent when used in step flows */
  onOutreachConfigChange?: (outreachConfigId: string) => void;
}

// type AuthMethod = "credentials" | "cookies";

interface FormData {
  // Credentials
  email: string;
  password: string;
  totp_secret: string;
  // Cookies
  li_at: string;
  li_a: string;
  // Optional settings
  syncChats: boolean;
  syncMessages: boolean;
  localizationMethod: "ip" | "proxy";
  localizationCountry: string | null;
  proxyUrl?: string;
  country_code: string;
}

interface FormErrors {
  [key: string]: string;
}

const AddLinkedinAccountModal: React.FC<AddLinkedinAccountModalProps> = ({
  onClose,
  onSuccess,
  outreach_config_id: initialOutreachConfigId = null,
  embed = false,
  onOutreachConfigChange,
}) => {
  // const [authMethod, setAuthMethod] = useState<AuthMethod>("credentials");
  const authMethod = "credentials";
  const [showPassword, setShowPassword] = useState(false);
  const [showOptionalSettings, setShowOptionalSettings] = useState(false);
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const dropdownTriggerRef = useRef<HTMLButtonElement>(null);
  const [outreach_config_id, setOutreachConfigId] = useState<string | null>(initialOutreachConfigId);
  const [connectLinkedinToConfig, { isLoading: isConnecting, error: connectError }] =
    useConnectLinkedinToConfigMutation();

  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
    totp_secret: "",
    li_at: "",
    li_a: "",
    syncChats: true,
    syncMessages: true,
    localizationMethod: "ip",
    localizationCountry: null,
    proxyUrl: "",
    country_code: "in",
  });

  // Only the 4 countries supported by the API
  const allowedCountries = useMemo(
    () => [
      { code: "ar", name: "Argentina" },
      { code: "au", name: "Australia" },
      { code: "at", name: "Austria" },
      { code: "bd", name: "Bangladesh" },
      { code: "be", name: "Belgium" },
      { code: "bg", name: "Bulgaria" },
      { code: "br", name: "Brazil" },
      { code: "ca", name: "Canada" },
      { code: "cn", name: "China" },
      { code: "co", name: "Colombia" },
      { code: "cy", name: "Cyprus" },
      { code: "cz", name: "Czechia" },
      { code: "dk", name: "Denmark" },
      { code: "eg", name: "Egypt" },
      { code: "ee", name: "Estonia" },
      { code: "fr", name: "France" },
      { code: "de", name: "Germany" },
      { code: "hk", name: "Hong Kong" },
      { code: "in", name: "India" },
      { code: "id", name: "Indonesia" },
      { code: "ie", name: "Ireland" },
      { code: "it", name: "Italy" },
      { code: "jp", name: "Japan" },
      { code: "my", name: "Malaysia" },
      { code: "ma", name: "Morocco" },
      { code: "mx", name: "Mexico" },
      { code: "nl", name: "Netherlands" },
      { code: "no", name: "Norway" },
      { code: "pk", name: "Pakistan" },
      { code: "pl", name: "Poland" },
      { code: "pt", name: "Portugal" },
      { code: "ro", name: "Romania" },
      { code: "sa", name: "Saudi Arabia" },
      { code: "sg", name: "Singapore" },
      { code: "za", name: "South Africa" },
      { code: "es", name: "Spain" },
      { code: "se", name: "Sweden" },
      { code: "ch", name: "Switzerland" },
      { code: "th", name: "Thailand" },
      { code: "tn", name: "Tunisia" },
      { code: "tr", name: "Turkey" },
      { code: "ua", name: "Ukraine" },
      { code: "ae", name: "United Arab Emirates" },
      { code: "gb", name: "United Kingdom" },
      { code: "us", name: "United States" },
    ],
    []
  );

  const getSelectedCountry = () => {
    return allowedCountries.find((c) => c.code === formData.country_code) || allowedCountries[0];
  };

  // Scroll dropdown into view when it opens
  useEffect(() => {
    if (isCountryDropdownOpen && dropdownRef.current) {
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        dropdownRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "nearest",
        });
      }, 100);
    }
  }, [isCountryDropdownOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCountryDropdownOpen(false);
      }
    };

    if (isCountryDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isCountryDropdownOpen]);

  const handleInputChange = (field: keyof FormData, value: string | boolean | null) => {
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
  };

  const handleOutreachConfigChange = (outreachConfigId: string) => {
    setOutreachConfigId(outreachConfigId);
    onOutreachConfigChange?.(outreachConfigId);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Profile selection validation
    if (!outreach_config_id) {
      newErrors.outreach_config_id = "Please select or create an outreach profile";
    }

    if (authMethod === "credentials") {
      if (!formData.email.trim()) {
        newErrors.email = "Email is required";
      } else {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
          newErrors.email = "Invalid email address";
        }
      }

      if (!formData.password.trim()) {
        newErrors.password = "Password is required";
      }

      if (!formData.totp_secret.trim()) {
        newErrors.totp_secret = "TOTP secret is required";
      }
    } else {
      if (!formData.li_at.trim()) {
        newErrors.li_at = "li_at value is required";
      }
    }

    if (!formData.country_code) {
      newErrors.country_code = "Country code is required";
    } else if (!allowedCountries.find((c) => c.code === formData.country_code)) {
      newErrors.country_code = "Invalid country code";
    }

    if (formData.localizationMethod === "proxy" && !formData.proxyUrl?.trim()) {
      newErrors.proxyUrl = "Proxy URL is required when using custom proxy";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (!outreach_config_id) {
      setErrors({ outreach_config_id: "Please select or create an outreach profile" });
      return;
    }

    try {
      await connectLinkedinToConfig({
        outreach_config_id,
        linkedin_username: formData.email.trim(),
        linkedin_password: formData.password,
        totp_secret: formData.totp_secret.trim(),
        country_code: formData.country_code,
      }).unwrap();

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: unknown) {
      console.error("Failed to connect LinkedIn account:", err);
      // Error is displayed via connectError
    }
  };

  const connectErrorMessage = (() => {
    const fallbackMessage = "Failed to connect LinkedIn account. Please try again.";

    if (!connectError || typeof connectError !== "object" || !("data" in connectError)) {
      return fallbackMessage;
    }

    const { data } = connectError;

    if (!data || typeof data !== "object" || !("message" in data)) {
      return fallbackMessage;
    }

    return typeof data.message === "string" && data.message.trim() ? data.message : fallbackMessage;
  })();

  const modalHeader = (
    <div className={Styles.modalHeader}>
      <div className={Styles.modalHeaderLogo}>
        <img src={Linkedin} alt="LinkedIn" width={32} height={32} />
      </div>
      <h2 className={Styles.modalHeaderTitle}>Sign in to LinkedIn</h2>
    </div>
  );

  const loginButtonClassName = [Styles.loginButton, isConnecting && Styles.loginButtonConnecting]
    .filter(Boolean)
    .join(" ");
  const primaryButtonLabel = isConnecting ? "Connecting..." : "Connect LinkedIn";
  const emailInputClassName = [Styles.input, errors.email && Styles.inputError].filter(Boolean).join(" ");
  const passwordInputClassName = [Styles.input, errors.password && Styles.inputError].filter(Boolean).join(" ");
  const totpInputClassName = [Styles.input, errors.totp_secret && Styles.inputError].filter(Boolean).join(" ");
  const countryDropdownTriggerClassName = [Styles.localizationDropdownTrigger, errors.country_code && Styles.inputError]
    .filter(Boolean)
    .join(" ");
  const countryDropdownChevronClassName = [
    Styles.localizationDropdownChevron,
    isCountryDropdownOpen && Styles.localizationDropdownChevronOpen,
  ]
    .filter(Boolean)
    .join(" ");
  const countryDropdownClassName = [Styles.localizationDropdown, Styles.localizationDropdownTop].join(" ");
  const profileSectionClassName = [Styles.formSection, Styles.compactSection].join(" ");
  const optionalSettingsClassName = [Styles.optionalSettings, Styles.compactSection].join(" ");

  const modalFooter = (
    <div className={Styles.modalFooter}>
      {isConnecting && (
        <p className={Styles.connectingHint} role="status">
          Connecting your LinkedIn account… This may take up to a minute. Please don&apos;t close this window.
        </p>
      )}
      <div className={Styles.modalFooterActions}>
        <button type="button" className={Styles.cancelButton} onClick={onClose} disabled={isConnecting}>
          Cancel
        </button>
        <button type="submit" form="linkedin-account-form" className={loginButtonClassName} disabled={isConnecting}>
          {primaryButtonLabel}
        </button>
      </div>
    </div>
  );

  const formContent = (
    <form id="linkedin-account-form" className={Styles.modalForm} onSubmit={handleSubmit}>
      <div className={Styles.formContent}>
        {/* Profile Selection */}
        <div className={profileSectionClassName}>
          <ProfileSelector
            value={outreach_config_id}
            onChange={handleOutreachConfigChange}
            error={errors.outreach_config_id}
          />
        </div>

        <div className={Styles.securityIntro}>
          <div className={Styles.securityIntroMain}>
            <div className={Styles.securityIntroIcon}>
              <ShieldCheck size={20} />
            </div>
            <div className={Styles.securityIntroCopy}>
              <h3 className={Styles.securityIntroTitle}>LinkedIn 2-factor authentication is required</h3>
              <p className={Styles.securityIntroDescription}>Use your email, password, and authenticator setup key.</p>
            </div>
          </div>
          <a
            href={TOTP_TUTORIAL_BLOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={Styles.securityBlogLink}
          >
            <span>Open blog guide</span>
            <ArrowRight size={16} />
          </a>
        </div>

        {/* Credentials Form */}
        {authMethod === "credentials" && (
          <div className={Styles.credentialsGrid}>
            <div className={Styles.formGroup}>
              <label htmlFor="email" className={Styles.label}>
                Email <span className={Styles.required}>*</span>
              </label>
              <input
                type="email"
                id="email"
                className={emailInputClassName}
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                placeholder="Enter your email"
              />
              {errors.email && <span className={Styles.errorText}>{errors.email}</span>}
            </div>

            <div className={Styles.formGroup}>
              <label htmlFor="password" className={Styles.label}>
                Password <span className={Styles.required}>*</span>
              </label>
              <div className={Styles.passwordWrapper}>
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  className={passwordInputClassName}
                  value={formData.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  placeholder="Enter your password"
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
              {errors.password && <span className={Styles.errorText}>{errors.password}</span>}
            </div>

            <div className={Styles.formGroup}>
              <div className={Styles.labelRow}>
                <label htmlFor="totp_secret" className={Styles.label}>
                  Authenticator setup key <span className={Styles.labelAlias}>(TOTP secret)</span>{" "}
                  <span className={Styles.required}>*</span>
                </label>
              </div>
              <input
                type="text"
                id="totp_secret"
                className={totpInputClassName}
                value={formData.totp_secret}
                onChange={(e) => handleInputChange("totp_secret", e.target.value)}
                placeholder="Paste the setup key from your authenticator app"
              />
              <div className={Styles.fieldMetaRow}>
                <p className={Styles.fieldNote}>Also called a TOTP secret. Not the 6-digit code.</p>
                <a
                  href={TOTP_TUTORIAL_BLOG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={Styles.inlineBlogLink}
                >
                  <BookOpen size={14} />
                  <span>How to find it</span>
                </a>
              </div>
              {errors.totp_secret && <span className={Styles.errorText}>{errors.totp_secret}</span>}
            </div>

            <div className={Styles.formGroup}>
              <label htmlFor="country_code" className={Styles.label}>
                Country <span className={Styles.required}>*</span>
              </label>
              <div className={countryDropdownClassName} ref={dropdownRef}>
                <button
                  type="button"
                  ref={dropdownTriggerRef}
                  className={countryDropdownTriggerClassName}
                  onClick={() => setIsCountryDropdownOpen((prev) => !prev)}
                >
                  <span className={Styles.localizationDropdownSelected}>
                    <ReactCountryFlag
                      countryCode={getSelectedCountry().code.toUpperCase()}
                      svg
                      className={Styles.localizationDropdownFlag}
                      style={{ width: "20px", height: "15px" }}
                    />
                    <span>{getSelectedCountry().name}</span>
                  </span>
                  <ChevronDown size={16} className={countryDropdownChevronClassName} />
                </button>

                {isCountryDropdownOpen && (
                  <div className={Styles.localizationDropdownMenu}>
                    {allowedCountries.map((country) => (
                      <button
                        key={country.code}
                        type="button"
                        className={Styles.localizationDropdownOption}
                        onClick={() => {
                          handleInputChange("country_code", country.code);
                          setIsCountryDropdownOpen(false);
                        }}
                      >
                        <span className={Styles.localizationDropdownOptionContent}>
                          <ReactCountryFlag
                            countryCode={country.code.toUpperCase()}
                            svg
                            className={Styles.localizationDropdownFlag}
                            style={{ width: "20px", height: "15px" }}
                          />
                          <span>{country.name}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {errors.country_code && <span className={Styles.errorText}>{errors.country_code}</span>}
            </div>
          </div>
        )}

        {/* Cookies Form */}
        {/* {authMethod === "cookies" && (
              <div className={Styles.formSection}>
                <div className={Styles.helpText}>
                  <p>
                    Copy your LinkedIn cookies.{" "}
                    <a
                      href="https://www.linkedin.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={Styles.helpLink}
                    >
                      How to find them?
                    </a>
                  </p>
                  <p className={Styles.helpNote}>Your cookies need to be collected in the same browser as this page.</p>
                </div>

                <div className={Styles.formGroup}>
                  <label htmlFor="li_at" className={Styles.label}>
                    Enter your li_at value <span className={Styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="li_at"
                    className={`${Styles.input} ${errors.li_at ? Styles.inputError : ""}`}
                    value={formData.li_at}
                    onChange={(e) => handleInputChange("li_at", e.target.value)}
                    placeholder="Enter li_at cookie value"
                  />
                  {errors.li_at && <span className={Styles.errorText}>{errors.li_at}</span>}
                </div>

                <div className={Styles.formGroup}>
                  <label htmlFor="li_a" className={Styles.label}>
                    Enter your li_a value <span className={Styles.optional}>(optional)</span>
                  </label>
                  <input
                    type="text"
                    id="li_a"
                    className={Styles.input}
                    value={formData.li_a}
                    onChange={(e) => handleInputChange("li_a", e.target.value)}
                    placeholder="Enter li_a cookie value (optional)"
                  />
                  <p className={Styles.fieldNote}>
                    If your account has Recruiter or Sales Navigator subscription, copy the li_a too.
                  </p>
                </div>
              </div>
            )} */}

        {/* Optional Settings */}
        <div className={optionalSettingsClassName}>
          <button
            type="button"
            className={Styles.optionalSettingsToggle}
            onClick={() => setShowOptionalSettings(!showOptionalSettings)}
          >
            <span>Optional settings</span>
            {showOptionalSettings ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showOptionalSettings && (
            <div className={Styles.optionalSettingsContent}>
              {/* Messaging History Synchronization */}
              <div className={Styles.settingsSection}>
                <h4 className={Styles.settingsSectionTitle}>Messaging history synchronization:</h4>
                <div className={Styles.checkboxGroup}>
                  <label className={Styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={formData.syncChats}
                      onChange={(e) => handleInputChange("syncChats", e.target.checked)}
                    />
                    <span>Synchronize chats</span>
                  </label>
                  <label className={Styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={formData.syncMessages}
                      onChange={(e) => handleInputChange("syncMessages", e.target.checked)}
                    />
                    <span>Synchronize messages</span>
                  </label>
                </div>
              </div>

              {/* Localization */}
              {/* <div className={Styles.settingsSection}>
                      <h4 className={Styles.settingsSectionTitle}>Localization:</h4>
                      <div className={Styles.radioGroup}>
                        <label className={Styles.radioLabel}>
                          <input
                            type="radio"
                            name="localization"
                            value="ip"
                            checked={formData.localizationMethod === "ip"}
                            onChange={() => {
                              handleInputChange("localizationMethod", "ip");
                            }}
                          />
                          <span>Choose from available countries</span>
                        </label>
                        {formData.localizationMethod === "ip" && (
                          <div className={Styles.localizationDropdown} ref={dropdownRef}>
                            <button
                              type="button"
                              ref={dropdownTriggerRef}
                              className={Styles.localizationDropdownTrigger}
                              onClick={() => setIsCountryDropdownOpen((prev) => !prev)}
                            >
                              <span className={Styles.localizationDropdownSelected}>
                                {getSelectedCountry().code !== "default" ? (
                                  <ReactCountryFlag
                                    countryCode={getSelectedCountry().code.toUpperCase()}
                                    svg
                                    className={Styles.localizationDropdownFlag}
                                    style={{ width: "20px", height: "15px" }}
                                  />
                                ) : null}
                                <span>{getSelectedCountry().name}</span>
                              </span>
                              <ChevronDown
                                size={16}
                                className={`${Styles.localizationDropdownChevron} ${
                                  isCountryDropdownOpen ? Styles.localizationDropdownChevronOpen : ""
                                }`}
                              />
                            </button>

                            {isCountryDropdownOpen && (
                              <div className={Styles.localizationDropdownMenu}>
                                {allowedCountries.map((country) => (
                                  <button
                                    key={country.code}
                                    type="button"
                                    className={Styles.localizationDropdownOption}
                                    onClick={() => {
                                      handleInputChange("localizationCountry", country.code);
                                      setIsCountryDropdownOpen(false);
                                    }}
                                  >
                                    <span className={Styles.localizationDropdownOptionContent}>
                                      <ReactCountryFlag
                                        countryCode={country.code.toUpperCase()}
                                        svg
                                        className={Styles.localizationDropdownFlag}
                                        style={{ width: "20px", height: "15px" }}
                                      />
                                      <span>{country.name}</span>
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div className={Styles.radioGroup}>
                        <label className={Styles.radioLabel}>
                          <input
                            type="radio"
                            name="localization"
                            value="proxy"
                            checked={formData.localizationMethod === "proxy"}
                            onChange={() => handleInputChange("localizationMethod", "proxy")}
                          />
                          <span>Use your own proxy</span>
                        </label>
                        {formData.localizationMethod === "proxy" && (
                          <div className={Styles.formGroup}>
                            <input
                              type="text"
                              className={`${Styles.input} ${errors.proxyUrl ? Styles.inputError : ""}`}
                              value={formData.proxyUrl || ""}
                              onChange={(e) => handleInputChange("proxyUrl", e.target.value)}
                              placeholder="Enter proxy URL"
                            />
                            {errors.proxyUrl && <span className={Styles.errorText}>{errors.proxyUrl}</span>}
                          </div>
                        )}
                      </div>
                    </div> */}
            </div>
          )}
        </div>

        {/* API Error Display */}
        {connectError && (
          <div className={Styles.apiError}>
            <strong>Error:</strong> {connectErrorMessage}
          </div>
        )}
      </div>
    </form>
  );

  if (embed) {
    return (
      <div
        style={{
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 16,
            paddingBottom: 12,
            borderBottom: "1px solid #E8EAF0",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#5A6480",
              fontSize: 16,
              padding: 4,
              borderRadius: 8,
            }}
            aria-label="Back"
          >
            ‹ Back
          </button>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#0E1629" }}>Add LinkedIn account</div>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>{formContent}</div>
        <div
          className={Styles.modalFooter}
          style={{ flexShrink: 0, marginTop: 16, paddingTop: 12, borderTop: "1px solid #E8EAF0" }}
        >
          <div className={Styles.modalFooterActions}>
            <button type="button" className={Styles.cancelButton} onClick={onClose} disabled={isConnecting}>
              Cancel
            </button>
            <button type="submit" form="linkedin-account-form" className={loginButtonClassName} disabled={isConnecting}>
              {primaryButtonLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ReactPortal>
      <ModalWrapper onClose={onClose} title={modalHeader} footer={modalFooter} className={Styles.modalWrapper}>
        {formContent}
      </ModalWrapper>
    </ReactPortal>
  );
};

export default AddLinkedinAccountModal;
