import React from "react";
import { createPortal } from "react-dom";
import { X, Copy } from "lucide-react";
import { motion } from "framer-motion";
import Styles from "./index.module.scss";
import Tooltip from "@app/components/Tooltip";
import AiAssistedIcon from "@assets/icons/outreach/ai-assisted.png";
import TemplateIcon from "@assets/icons/outreach/template-icon.png";
import FromScratchIcon from "@assets/icons/outreach/from-scratch.png";

interface SetupOutreachSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplates: () => void;
  onSelectCopyFromPlay?: () => void;
  onSelectFromScratch: () => void;
  isSuperAdmin?: boolean;
}

const SetupOutreachSheet: React.FC<SetupOutreachSheetProps> = ({
  isOpen,
  onClose,
  onSelectTemplates,
  onSelectCopyFromPlay,
  onSelectFromScratch,
  isSuperAdmin = false,
}) => {
  const handleSelectTemplates = () => {
    onSelectTemplates();
    onClose();
  };

  const handleSelectCopyFromPlay = () => {
    onSelectCopyFromPlay?.();
    onClose();
  };

  const handleSelectFromScratch = () => {
    if (!isSuperAdmin) return;
    onSelectFromScratch();
    onClose();
  };

  if (!isOpen) return null;

  const panelContent = (
    <>
      <div className={Styles.backdrop} onClick={onClose} aria-hidden />
      <div className={Styles.panelWrapper}>
        <motion.div
          className={Styles.panel}
          initial={{ y: "-100%" }}
          animate={{ y: 0 }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="setup-sheet-title"
        >
          <div className={Styles.panelHeader}>
            <h2 id="setup-sheet-title" className={Styles.panelTitle}>
              Create a sequence
            </h2>
            <button type="button" className={Styles.closeButton} onClick={onClose} aria-label="Close">
              <X size={20} strokeWidth={2} />
            </button>
          </div>
          <p className={Styles.panelDescription}>
            Sequences are a series of automated or manual touchpoints and messages, designed to drive warm engagement
            with your qualified leads.
          </p>
          <div className={Styles.options}>
            <button type="button" className={Styles.optionCard} disabled aria-disabled="true">
              <div className={Styles.optionIconWrapper}>
                <img src={AiAssistedIcon} alt="AI-assisted" className={Styles.optionIcon} />
              </div>
              <div className={Styles.optionBody}>
                <span className={Styles.optionTitle}>AI-assisted</span>
                <span className={Styles.optionDescription}>Create a simple outbound sequence with one click.</span>
                <span className={Styles.optionBadge}>Coming soon</span>
              </div>
            </button>

            <button type="button" className={Styles.optionCard} onClick={handleSelectTemplates}>
              <div className={Styles.optionIconWrapper}>
                <img src={TemplateIcon} alt="Templates" className={Styles.optionIcon} />
              </div>
              <div className={Styles.optionBody}>
                <span className={Styles.optionTitle}>Template Sequences</span>
                <span className={Styles.optionDescription}>Start with one of our sequence templates.</span>
              </div>
            </button>

            <button type="button" className={Styles.optionCard} onClick={handleSelectCopyFromPlay}>
              <div className={Styles.optionIconWrapper}>
                <Copy size={24} strokeWidth={1.5} className={Styles.optionIconSvg} aria-hidden />
              </div>
              <div className={Styles.optionBody}>
                <span className={Styles.optionTitle}>Copy from play</span>
                <span className={Styles.optionDescription}>Use a sequence already assigned to another play.</span>
              </div>
            </button>

            {isSuperAdmin ? (
              <button type="button" className={Styles.optionCard} onClick={handleSelectFromScratch}>
                <div className={Styles.optionIconWrapper}>
                  <img src={FromScratchIcon} alt="From scratch" className={Styles.optionIcon} />
                </div>
                <div className={Styles.optionBody}>
                  <span className={Styles.optionTitle}>From scratch</span>
                  <span className={Styles.optionDescription}>Create a new sequence from scratch.</span>
                  <span className={Styles.optionBadge}>Super admin only</span>
                </div>
              </button>
            ) : (
              <Tooltip content="Super admin only" placement="top">
                <button type="button" className={Styles.optionCardDisabled} disabled aria-disabled="true">
                  <div className={Styles.optionIconWrapper}>
                    <img src={FromScratchIcon} alt="From scratch" className={Styles.optionIcon} />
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
        </motion.div>
      </div>
    </>
  );

  return createPortal(panelContent, document.body);
};

export default SetupOutreachSheet;
