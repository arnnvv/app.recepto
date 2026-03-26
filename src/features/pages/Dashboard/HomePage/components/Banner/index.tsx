import { useEffect, useState } from "react";
import { Info, X } from "lucide-react";
import Styles from "./index.module.scss";

const PlatformBanner = ({
  title,
  localStorageKey,
  handleClick,
  description,
  buttonText,
  onClose,
  secondaryButtonText,
  handleSecondaryClick,
}: {
  title: string;
  handleClick: () => void;
  localStorageKey?: string;
  description?: string;
  buttonText: string;
  onClose: () => void;
  secondaryButtonText?: string;
  handleSecondaryClick?: () => void;
}) => {
  const [isVisible, setIsVisible] = useState(true);

  const getStorageKey = (bannerTitle: string) => {
    return `banner-dismissed-${bannerTitle
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")}`;
  };

  useEffect(() => {
    const storageKey = getStorageKey(localStorageKey ?? title);
    const dismissedTime = localStorage.getItem(localStorageKey ?? storageKey);

    if (dismissedTime) {
      const currentTime = new Date().getTime();
      const hoursSinceDismissed = (currentTime - parseInt(dismissedTime)) / (1000 * 60 * 60);
      if (hoursSinceDismissed < 24) {
        setIsVisible(false);
      }
    }
  }, [title]);

  const handleDismiss = () => {
    const storageKey = getStorageKey(localStorageKey ?? title);

    localStorage.setItem(localStorageKey ?? storageKey, new Date().getTime().toString());

    setIsVisible(false);

    onClose();
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className={Styles.platformBannerContainer}>
      <div className={Styles.platformBannerContainerContent}>
        <Info fill="#A16207" size={20} color="#FEFCE8" />
        <div className={Styles.platformBannerContainerContentMessage}>
          <div className={Styles.platformBannerContainerContentMessageTitle}>{title}</div>
          <p className={Styles.platformBannerContainerContentMessageDescription}>{description}</p>
        </div>
      </div>
      <div className={Styles.platformBannerContainerActions}>
        {secondaryButtonText && handleSecondaryClick && (
          <button onClick={handleSecondaryClick} className={Styles.platformBannerContainerSecondaryBtn}>
            {secondaryButtonText}
          </button>
        )}
        <button onClick={handleClick} className={Styles.platformBannerContainerActionBtn}>
          {buttonText}
        </button>
      </div>
      <button className={Styles.platformBannerContainerCancelBtn} onClick={handleDismiss}>
        <X color="#A16207" strokeWidth={2} size={20} />
      </button>
    </div>
  );
};

export default PlatformBanner;
