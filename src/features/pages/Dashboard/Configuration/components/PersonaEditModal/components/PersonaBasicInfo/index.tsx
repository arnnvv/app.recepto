import { Shuffle } from "lucide-react";
import BusinessAvatar from "@app/components/BusinessAvatar";
import styles from "./index.module.scss";

type PersonaBasicInfoProps = {
  avatarConfig: any;
  onAvatarChange: () => void;
  name: string;
  onNameChange: (value: string) => void;
  placeholder?: string;
  avatarSize?: number;
  useTextarea?: boolean;
  minLength?: number;
  errorMessage?: string | null;
};

const PersonaBasicInfo = ({
  avatarConfig,
  onAvatarChange,
  name,
  onNameChange,
  placeholder = "e.g., B2B SaaS Leaders in Europe for Product#3",
  avatarSize = 80,
  useTextarea = false,
  minLength = 15,
  errorMessage = null,
}: PersonaBasicInfoProps) => {
  const fieldWrapperClassName = [
    styles.personaBasicInfoFormField,
    errorMessage ? styles.personaBasicInfoFormFieldShake : null,
  ]
    .filter(Boolean)
    .join(" ");

  const inputClassName = [styles.personaBasicInfoFormInput, errorMessage ? styles.personaBasicInfoFormInputError : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.personaBasicInfo}>
      <div className={styles.personaBasicInfoAvatarSection}>
        <BusinessAvatar {...avatarConfig} size={avatarSize} showName={false} />
        <button className={styles.personaBasicInfoChangeAvatarButton} onClick={onAvatarChange}>
          <Shuffle size={16} />
          <span>Change</span>
        </button>
      </div>

      <div className={fieldWrapperClassName}>
        <label className={styles.personaBasicInfoFormLabel}>
          Customer Profile Name <span className={styles.personaBasicInfoRequired}>*</span>
        </label>
        {useTextarea ? (
          <textarea
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            placeholder={placeholder}
            className={inputClassName}
            autoFocus
            minLength={minLength}
            rows={3}
          />
        ) : (
          <input
            type="text"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder={placeholder}
            className={inputClassName}
            autoFocus
            minLength={minLength}
          />
        )}
        {errorMessage && (
          <span className={styles.personaBasicInfoFormError} role="alert">
            {errorMessage}
          </span>
        )}
      </div>
    </div>
  );
};

export default PersonaBasicInfo;
