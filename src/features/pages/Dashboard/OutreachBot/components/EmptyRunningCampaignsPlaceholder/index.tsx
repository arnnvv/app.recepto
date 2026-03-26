import React from "react";
import Styles from "./index.module.scss";
import { Sparkles, ArrowRight } from "lucide-react";
import TemplateIcon from "@assets/icons/outreach/template-icon.png";

interface EmptyRunningCampaignsPlaceholderProps {
  onSelectTemplates: () => void;
}

const EmptyRunningCampaignsPlaceholder: React.FC<EmptyRunningCampaignsPlaceholderProps> = ({ onSelectTemplates }) => {
  const rootClassName = Styles.emptyRunningCampaignsPlaceholder;
  const contentClassName = Styles.emptyRunningCampaignsPlaceholderContent;
  const badgeClassName = Styles.emptyRunningCampaignsPlaceholderBadge;
  const titleClassName = Styles.emptyRunningCampaignsPlaceholderTitle;
  const subtitleClassName = Styles.emptyRunningCampaignsPlaceholderSubtitle;

  const featureListClassName = Styles.emptyRunningCampaignsPlaceholderFeatureList;
  const featureItemClassName = Styles.emptyRunningCampaignsPlaceholderFeatureItem;
  const featureIconWrapperClassName = Styles.emptyRunningCampaignsPlaceholderFeatureIconWrapper;
  const featureIconClassName = Styles.emptyRunningCampaignsPlaceholderFeatureIcon;
  const featureTextClassName = Styles.emptyRunningCampaignsPlaceholderFeatureText;

  const actionsClassName = Styles.emptyRunningCampaignsPlaceholderActions;
  const buttonClassName = Styles.emptyRunningCampaignsPlaceholderButton;
  const helperTextClassName = Styles.emptyRunningCampaignsPlaceholderHelperText;

  return (
    <div className={rootClassName}>
      <div className={contentClassName}>
        <div className={badgeClassName}>
          <Sparkles size={14} />
          <span>New Feature</span>
        </div>

        <div>
          <h4 className={titleClassName}>Let&apos;s set up your first automated sequence</h4>
          <p className={subtitleClassName}>
            Start from a proven template and we&apos;ll apply it to the plays you choose, so outreach can start running
            on autopilot.
          </p>
        </div>

        <div className={featureListClassName}>
          <div className={featureItemClassName}>
            <div className={featureIconWrapperClassName}>
              <img src={TemplateIcon} alt="Template sequences" className={featureIconClassName} />
            </div>
            <p className={featureTextClassName}>
              Pick a ready-made sequence, personalize it once, and we&apos;ll use the same configuration for every play
              you select in the next step.
            </p>
          </div>
        </div>
      </div>

      <div className={actionsClassName}>
        <button type="button" className={buttonClassName} onClick={onSelectTemplates}>
          <span>Start with Template Sequences</span>
          <ArrowRight size={18} />
        </button>
        <p className={helperTextClassName}>Takes about 2 minutes to launch your first campaign.</p>
      </div>
    </div>
  );
};

export default EmptyRunningCampaignsPlaceholder;
