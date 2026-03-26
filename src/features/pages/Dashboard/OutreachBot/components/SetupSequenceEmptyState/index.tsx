import React from "react";
import { Copy, PlusSquare } from "lucide-react";
import Styles from "./index.module.scss";
import Tooltip from "@app/components/Tooltip";
import TemplateIcon from "@assets/icons/outreach/template-icon.png";
import FromScratchIcon from "@assets/icons/outreach/from-scratch.png";

interface SetupSequenceEmptyStateProps {
  onSelectTemplates: () => void;
  onSelectCopyFromPlay?: () => void;
  onSelectFromScratch: () => void;
  isSuperAdmin?: boolean;
}

const SetupSequenceEmptyState: React.FC<SetupSequenceEmptyStateProps> = ({
  onSelectTemplates,
  onSelectCopyFromPlay,
  onSelectFromScratch,
  isSuperAdmin = false,
}) => {
  const rootClassName = Styles.setupSequenceEmptyState;
  const fromScratchCardClassName = isSuperAdmin ? Styles.optionCard : Styles.optionCardDisabled;

  return (
    <div className={rootClassName}>
      <div className={Styles.setupSequenceEmptyStateHeader}>
        <div className={Styles.headerIconWrapper}>
          <PlusSquare size={32} strokeWidth={1.5} />
        </div>
        <h2 className={Styles.setupSequenceEmptyStateTitle}>Create a sequence</h2>
        <p className={Styles.setupSequenceEmptyStateDescription}>
          Sequences are a series of automated or manual touchpoints and messages, designed to drive warm engagement with
          your qualified leads.
        </p>
      </div>
      <div className={Styles.setupSequenceEmptyStateOptions}>
        <button
          type="button"
          className={Styles.optionCard}
          onClick={onSelectTemplates}
          aria-label="Use template sequences"
        >
          <div className={Styles.optionIconWrapper}>
            <img src={TemplateIcon} alt="" className={Styles.optionIcon} aria-hidden />
          </div>
          <div className={Styles.optionBody}>
            <span className={Styles.optionTitle}>Template Sequences</span>
            <span className={Styles.optionDescription}>Start with one of our sequence templates.</span>
          </div>
        </button>

        {onSelectCopyFromPlay && (
          <button
            type="button"
            className={Styles.optionCard}
            onClick={onSelectCopyFromPlay}
            aria-label="Copy sequence from another play"
          >
            <div className={Styles.optionIconWrapper}>
              <Copy size={28} strokeWidth={1.5} className={Styles.optionIconSvg} aria-hidden />
            </div>
            <div className={Styles.optionBody}>
              <span className={Styles.optionTitle}>Copy from play</span>
              <span className={Styles.optionDescription}>Use a sequence already assigned to another play.</span>
            </div>
          </button>
        )}

        {isSuperAdmin ? (
          <button
            type="button"
            className={Styles.optionCard}
            onClick={onSelectFromScratch}
            aria-label="Create sequence from scratch"
          >
            <div className={Styles.optionIconWrapper}>
              <img src={FromScratchIcon} alt="" className={Styles.optionIcon} aria-hidden />
            </div>
            <div className={Styles.optionBody}>
              <span className={Styles.optionTitle}>From scratch</span>
              <span className={Styles.optionDescription}>Create a new sequence from scratch.</span>
              <span className={Styles.optionBadge}>Super admin only</span>
            </div>
          </button>
        ) : (
          <Tooltip content="Super admin only" placement="top">
            <button
              type="button"
              className={fromScratchCardClassName}
              disabled
              aria-disabled="true"
              aria-label="From scratch (super admin only)"
            >
              <div className={Styles.optionIconWrapper}>
                <img src={FromScratchIcon} alt="" className={Styles.optionIcon} aria-hidden />
              </div>
              <div className={Styles.optionBody}>
                <span className={Styles.optionTitle}>From scratch</span>
                <span className={Styles.optionDescription}>Create a new sequence from scratch.</span>
                <span className={Styles.optionBadge}>Super admin only</span>
              </div>
            </button>
          </Tooltip>
        )}
      </div>
    </div>
  );
};

export default SetupSequenceEmptyState;
