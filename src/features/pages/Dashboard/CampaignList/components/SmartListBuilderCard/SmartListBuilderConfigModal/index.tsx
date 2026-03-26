// import React, { useState } from "react";
import Styles from "./index.module.scss";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import CreditIcon from "@/app/assets/icons/new/credit-icon.svg";
import CustomSlider from "@components/CustomSlider";
import BirdIcon from "@assets/animations/sleepy-bird.gif";

type SmartListBuilderConfigModalProps = {
  isOpen: boolean;
  onClose: () => void;
  sequenceName?: string;
  credit: number;
  maxCredit: number;
  per: string;
  onCreditChange: (value: number) => void;
};

const SmartListBuilderConfigModal = ({
  isOpen,
  onClose,
  sequenceName = "Bhuvan Ade",
  credit,
  maxCredit,
  per,
  onCreditChange,
}: SmartListBuilderConfigModalProps) => {
  const handleCreditChange = (value: number) => {
    onCreditChange(value);
  };

  if (!isOpen) return null;

  // Example default values for missing variables
  const manualApproval = false;
  const limitMaxPeople = false;
  const maxPeoplePerRun = 0;

  const handleActivateWorkflow = () => {
    // Handle workflow activation
    console.log("Activating workflow with settings:", {
      manualApproval,
      limitMaxPeople,
      maxPeoplePerRun,
    });
    onClose();
  };

  return (
    <Modal title="Configure Scout AI's Workflow" onClose={onClose} className={Styles.configModal}>
      <div className={Styles.configModalContent}>
        <div className={Styles.modalBody}>
          {/* Left Column */}
          <div className={Styles.leftColumn}>
            {/* Description Section */}
            <div className={Styles.descriptionSection}>
              <p className={Styles.description}>
                Auto-qualifies hot leads the moment they surface, campaigns them at half-price
              </p>
            </div>

            <div className={Styles.smartListBuilderCardIcon}>
              <img className={Styles.smartListBuilderCardIconImage} src={BirdIcon} alt="BirdIcon" />
            </div>

            {/* Benefits Section */}
            <div className={Styles.benefitsSection}>
              <h3 className={Styles.benefitsTitle}>Unlock team efficiency with Workflows:</h3>
              <ul className={Styles.benefitsList}>
                <li className={Styles.benefitsItem}>
                  <div className={Styles.benefitsItemContent}>
                    <div className={Styles.benefitsItemHeader}>
                      <span className={Styles.benefitsItemTitle}>Auto-prospect leads</span>
                      <div className={Styles.creditBadge}>
                        <span>1</span>
                      </div>
                    </div>
                    <p className={Styles.benefitsItemDesc}>
                      1 credit per verified email on new contacts (no usage for saved contacts)
                    </p>
                  </div>
                </li>
                <li className={Styles.benefitsItem}>
                  <div className={Styles.benefitsItemContent}>
                    <div className={Styles.benefitsItemHeader}>
                      <span className={Styles.benefitsItemTitle}>Auto-verify emails before sending</span>
                      <div className={Styles.creditBadge}>
                        <span>1</span>
                      </div>
                    </div>
                    <p className={Styles.benefitsItemDesc}>
                      1 credit per verified email on saved contacts (no usage for updated data)
                    </p>
                  </div>
                </li>
                <li className={Styles.benefitsItem}>
                  <div className={Styles.benefitsItemContent}>
                    <div className={Styles.benefitsItemHeader}>
                      <span className={Styles.benefitsItemTitle}>Auto-enroll leads in sequence</span>
                    </div>
                  </div>
                </li>
              </ul>
            </div>

            {/* Budget Settings */}
            <div className={Styles.smartListBuilderCardCredit}>
              <div className={Styles.smartListBuilderCardCreditValue}>
                <div className={Styles.smartListBuilderCardCreditValueIcon}>
                  <img
                    className={Styles.smartListBuilderCardCreditValueIconImage}
                    src={CreditIcon}
                    alt="CreditCardIcon"
                  />
                  <span className={Styles.smartListBuilderCardCreditValueIconText}>{credit}</span>
                </div>
                <div className={Styles.smartListBuilderCardCreditValuePer}>
                  <span>credits/{per}</span>
                </div>
              </div>
              <CustomSlider
                value={credit}
                onChange={handleCreditChange}
                variant="secondary"
                step={5}
                min={0}
                max={maxCredit}
              />
            </div>
          </div>

          {/* Right Column */}
          <div className={Styles.rightColumn}>
            {/* Workflow Preview */}
            <div className={Styles.workflowPreview}>
              <h4 className={Styles.workflowTitle}>Here's what this workflow will automate:</h4>

              <div className={Styles.workflowSteps}>
                {/* When this happens */}
                <div className={Styles.workflowStep}>
                  <div className={Styles.stepBadge}>When this happens</div>
                  <div className={Styles.stepCard}>
                    <div className={Styles.stepIcon}>📅</div>
                    <div className={Styles.stepContent}>
                      <div className={Styles.stepTitle}>Run every week on Saturday</div>
                      <div className={Styles.stepSubtitle}>Start immediately after activation</div>

                      <div className={Styles.enrollmentCriteria}>
                        <h5 className={Styles.criteriaTitle}>ENROLLMENT CRITERIA</h5>
                        <div className={Styles.criteriaCard}>
                          <p className={Styles.criteriaHeader}>People matching these attributes...</p>
                          <div className={Styles.criteriaList}>
                            <span className={Styles.criteriaItem}>Pre-qualified: 29</span>
                            <div className={Styles.aboutCredits}>About credits</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Then do this */}
                <div className={Styles.workflowStep}>
                  <div className={Styles.stepBadge}>Then do this</div>
                  <div className={Styles.stepCard}>
                    <div className={Styles.stepIcon}>⚡</div>
                    <div className={Styles.stepContent}>
                      <div className={Styles.stepTitle}>Enrich data</div>
                      <div className={Styles.stepSubtitle}>
                        Enrich: <span className={Styles.enrichTag}>Email</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={Styles.workflowStep}>
                  <div className={Styles.stepCard}>
                    <div className={Styles.stepIcon}>➕</div>
                    <div className={Styles.stepContent}>
                      <div className={Styles.stepTitle}>Add contacts to sequence</div>
                      <div className={Styles.stepSubtitle}>
                        Sequence: <span className={Styles.sequenceTag}>{sequenceName}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons - Fixed at bottom */}
        <div className={Styles.actionButtons}>
          <Button variant="secondaryOutline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleActivateWorkflow}>
            Activate Workflow
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default SmartListBuilderConfigModal;
