// import React from "react";
import Styles from "./ScoutConfigModal.module.scss";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import CreditIcon from "@/app/assets/icons/new/credit-icon.svg";
import CustomSlider from "@components/CustomSlider";

type ScoutConfigModalProps = {
  isOpen: boolean;
  onClose: () => void;
  credit: number;
  maxCredit: number;
  per: string;
  onCreditChange: (value: number) => void;
};

const ScoutConfigModal = ({ isOpen, onClose, credit, maxCredit, per, onCreditChange }: ScoutConfigModalProps) => {
  const handleCreditChange = (value: number) => {
    onCreditChange(value);
  };

  if (!isOpen) return null;

  return (
    <Modal title="Configure Scout AI" onClose={onClose} className={Styles.configModal}>
      <div className={Styles.configModalContent}>
        <div className={Styles.modalBody}>
          <div className={Styles.descriptionSection}>
            <p className={Styles.description}>
              Adjust the number of credits Scout AI can use to find new leads for you.
            </p>
          </div>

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

        <div className={Styles.actionButtons}>
          <Button variant="secondaryOutline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onClose}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ScoutConfigModal;
