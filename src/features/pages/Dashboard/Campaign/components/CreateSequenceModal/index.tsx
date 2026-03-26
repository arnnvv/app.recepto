import React, { useState } from "react";
import ModalWrapper from "@components/Modal";
import PreviewSteps from "../PreviewSteps";
import Styles from "./index.module.scss";

// Import SVG icons
import AiAssistedIcon from "@assets/icons/outreach/ai-assisted.png";
import TemplateIcon from "@assets/icons/outreach/template-icon.png";
import FromScratchIcon from "@assets/icons/outreach/from-scratch.png";

interface CreateSequenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSequenceTypeSelect: (type: "ai-assisted" | "templates" | "scratch") => void;
  onTemplateSelect?: (templateId: string) => void;
  campaignId?: string;
}

type ModalStep = "selection" | "template-selector";

const CreateSequenceModal: React.FC<CreateSequenceModalProps> = ({
  isOpen,
  onClose,
  onSequenceTypeSelect: _,
  campaignId,
}) => {
  const [currentStep, setCurrentStep] = useState<ModalStep>("selection");

  if (!isOpen) return null;

  const handleAiAssisted = () => {
    // Disabled for now - coming soon
    // onSequenceTypeSelect("ai-assisted");
    // onClose();
  };

  const handleTemplates = () => {
    setCurrentStep("template-selector");
    // Note: onSequenceTypeSelect will be used when templates are selected
  };

  const handleFromScratch = () => {
    // Disabled for now - coming soon
    // onSequenceTypeSelect("scratch");
    // onClose();
  };

  const handleModalClose = () => {
    setCurrentStep("selection");
    onClose();
  };

  return (
    <ModalWrapper
      title={currentStep === "selection" ? "Create a sequence" : "Choose Outreach Sequence Template (Coming Soon)"}
      onClose={handleModalClose}
      className={Styles.createSequenceModal}
    >
      {currentStep === "selection" ? (
        <div className={Styles.modalContent}>
          <p className={Styles.description}>
            Sequences are a series of automated or manual touchpoints and activities, designed to drive deeper
            engagement with your contacts.
          </p>

          <div className={Styles.optionsGrid}>
            <button
              type="button"
              className={`${Styles.optionCard} ${Styles.disabledCard}`}
              onClick={handleAiAssisted}
              disabled
            >
              <div className={Styles.iconContainer}>
                <img src={AiAssistedIcon} alt="AI Assisted" className={Styles.optionIcon} />
              </div>
              <div className={Styles.optionContent}>
                <h4 className={Styles.optionTitle}>
                  AI-assisted
                  <span className={Styles.comingSoon}>Coming Soon</span>
                </h4>
                <p className={Styles.optionDescription}>Create a simple outbound sequence with one click.</p>
              </div>
            </button>

            <button type="button" className={Styles.optionCard} onClick={handleTemplates}>
              <div className={Styles.iconContainer}>
                <img src={TemplateIcon} alt="Templates" className={Styles.optionIcon} />
              </div>
              <div className={Styles.optionContent}>
                <h4 className={Styles.optionTitle}>Templates</h4>
                <p className={Styles.optionDescription}>
                  Select a proven sequence template that matches your play's signals
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`${Styles.optionCard} ${Styles.disabledCard}`}
              onClick={handleFromScratch}
              disabled
            >
              <div className={Styles.iconContainer}>
                <img src={FromScratchIcon} alt="From Scratch" className={Styles.optionIcon} />
              </div>
              <div className={Styles.optionContent}>
                <h4 className={Styles.optionTitle}>
                  From scratch
                  <span className={Styles.comingSoon}>Coming Soon</span>
                </h4>
                <p className={Styles.optionDescription}>Create a new sequence from scratch.</p>
              </div>
            </button>
          </div>
        </div>
      ) : (
        <PreviewSteps campaignId={campaignId} />
      )}
    </ModalWrapper>
  );
};

export default CreateSequenceModal;
