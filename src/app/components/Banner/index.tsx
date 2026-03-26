import React, { ReactNode } from "react";
import { AlertCircle, Info, AlertTriangle, CheckCircle, X, LucideIcon } from "lucide-react";
import Styles from "./index.module.scss";

type BannerVariant = "info" | "warning" | "error" | "success";

interface VariantConfig {
  className: string;
  icon: LucideIcon;
}

type VariantMapping = {
  [K in BannerVariant]: VariantConfig;
};

const variants: VariantMapping = {
  info: {
    className: Styles.bannerInfo,
    icon: Info,
  },
  warning: {
    className: Styles.bannerWarning,
    icon: AlertTriangle,
  },
  error: {
    className: Styles.bannerError,
    icon: AlertCircle,
  },
  success: {
    className: Styles.bannerSuccess,
    icon: CheckCircle,
  },
};

export interface BannerProps {
  type?: BannerVariant;
  title?: ReactNode;
  description?: ReactNode;
  onClose?: () => void;
  className?: string;
}

export const Banner: React.FC<BannerProps> = ({ type = "info", title, description, onClose, className = "" }) => {
  const variant = variants[type];
  const Icon = variant.icon;

  return (
    <div className={[Styles.banner, variant.className, className].filter(Boolean).join(" ")}>
      <div className={Styles.bannerContent}>
        {title && (
          <h3 className={Styles.bannerTitle}>
            <Icon className={Styles.bannerIcon} />
            <span className={Styles.bannerTitleText}>{title}</span>
          </h3>
        )}

        {description && <div className={Styles.bannerDescription}>{description}</div>}
      </div>

      {onClose && (
        <button
          onClick={onClose}
          className={Styles.bannerClose}
          type="button"
          aria-label="Close banner"
          title={"Close banner"}
        >
          <X />
        </button>
      )}
    </div>
  );
};

export default Banner;
