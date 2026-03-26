import { ReactNode } from "react";
import WarningIcon from "@assets/icons/new/warning.svg";
import { CheckCircle2, Check } from "lucide-react";
import Styles from "./index.module.scss";
import { track } from "@services/analytics/mixpanel";
import { useSlackRelogin } from "@hooks/slack-relogin";

export type StatusTagType = "Connected" | "Recepto Powered";

export type EnhancedSourceCardProps = {
  name: string;
  status: "Inactive" | "Active" | "Coming Soon";
  /** When status is Active, show this tag. "Recepto Powered" for data-platform integrations (e.g. LinkedIn, X, Reddit). */
  statusTag?: StatusTagType;
  action: {
    label: ReactNode;
    onClick: (e?: React.MouseEvent) => void;
    isDisabled: boolean;
    tooltip?: string;
  };
  warningPrompt?: string;
  icon: string;
  description?: string;
  category?: string;
  categories?: string[];
  capabilities?: string[];
  isComingSoon?: boolean;
  onRequestFeature?: () => Promise<void> | void;
  configRoute?: string;
  requestFeatureSuccess?: boolean;
};

const EnhancedSourceCard = (props: EnhancedSourceCardProps) => {
  const {
    name,
    status,
    statusTag = "Connected",
    action,
    warningPrompt,
    icon,
    category,
    categories,
    capabilities = [],
    isComingSoon = false,
    onRequestFeature,
    requestFeatureSuccess = false,
  } = props;

  if (name === "Slack") {
    useSlackRelogin();
  }

  const displayCategories = categories || (category ? [category] : []);
  const statusBadgeClassName =
    statusTag === "Recepto Powered"
      ? [Styles.sourceCardStatus, Styles.sourceCardStatusReceptoPowered].filter(Boolean).join(" ")
      : Styles.sourceCardStatus;

  return (
    <div className={`${Styles.sourceCard} ${isComingSoon ? Styles.comingSoon : ""}`}>
      <div className={Styles.sourceCardMain}>
        <div className={Styles.sourceCardLeft}>
          <img src={icon} alt={name} className={Styles.sourceCardLogo} />
          <div className={Styles.sourceCardInfo}>
            <div className={Styles.sourceCardHeader}>
              <span className={Styles.sourceName}>{name}</span>
              {status === "Active" && (
                <div className={statusBadgeClassName}>
                  <CheckCircle2 size={16} className={Styles.sourceCardStatusIcon} />
                  <span className={Styles.sourceCardStatusText}>{statusTag}</span>
                </div>
              )}
              {isComingSoon && (
                <div className={Styles.sourceCardComingSoonTag}>
                  <span className={Styles.sourceCardComingSoonTagText}>Coming Soon</span>
                </div>
              )}
            </div>
            {displayCategories.length > 0 && (
              <div className={Styles.sourceCardCategories}>
                {displayCategories.map((cat, index) => (
                  <span key={index} className={Styles.sourceCardCategory}>
                    {cat}
                    {index < displayCategories.length - 1 && <span className={Styles.categorySeparator}>·</span>}
                  </span>
                ))}
              </div>
            )}
            {capabilities.length > 0 && (
              <div className={Styles.sourceCardCapabilities}>
                {capabilities.map((capability) => (
                  <span key={capability} className={Styles.capabilityTag}>
                    {capability}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className={Styles.sourceCardActions}>
          {!isComingSoon && status === "Active" && (
            <button
              className={Styles.actionButtonPrimary}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                action.onClick(e);
              }}
              disabled={action.isDisabled}
              title={action.tooltip || undefined}
            >
              Manage
            </button>
          )}
          {isComingSoon && (
            <button
              className={`${Styles.requestButton} ${requestFeatureSuccess ? Styles.requestButtonSuccess : ""}`}
              onClick={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (requestFeatureSuccess) return; // Prevent multiple clicks if already successful

                track("request_feature", {
                  name,
                  status,
                });
                if (onRequestFeature) {
                  await onRequestFeature();
                }
              }}
              disabled={requestFeatureSuccess}
            >
              {requestFeatureSuccess ? (
                <>
                  <Check size={16} />
                  <span>Requested</span>
                </>
              ) : (
                "Request Feature"
              )}
            </button>
          )}
          {!isComingSoon && status !== "Active" && (
            <button
              className={Styles.actionButtonPrimary}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                action.onClick(e);
              }}
              disabled={action.isDisabled}
            >
              {action.label}
            </button>
          )}
        </div>
      </div>

      {warningPrompt && (
        <div className={Styles.sourceCardWarning}>
          <img className={Styles.sourceCardWarningIcon} src={WarningIcon} alt="warning" />
          <p className={Styles.sourceCardWarningText}>{warningPrompt}</p>
        </div>
      )}
    </div>
  );
};

export default EnhancedSourceCard;
