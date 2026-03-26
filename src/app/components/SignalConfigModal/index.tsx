import { useState } from "react";
import { X, Settings } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@app/components/Dialog";
import LoadingIcons from "react-loading-icons";
import styles from "./index.module.scss";

interface SignalConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  signals: string[];
  onSignalsChange: (signals: string[]) => void;
  isLoading: boolean;
  imageSrc: string;
  imageAlt: string;
  title: string;
  description: string;
  subtitle: string;
  placeholder: string;
  addButtonText?: string;
  tipTitle?: string;
  tipText?: string;
}

const SignalConfigModal = ({
  isOpen,
  onClose,
  onSave,
  signals,
  onSignalsChange,
  isLoading,
  imageSrc,
  imageAlt,
  title,
  description,
  subtitle,
  placeholder,
  addButtonText = "Add",
  tipTitle = "Pro Tip:",
  tipText,
}: SignalConfigModalProps) => {
  const [inputSignalValue, setInputSignalValue] = useState("");

  const handleAddSignals = () => {
    if (inputSignalValue.trim()) {
      onSignalsChange([...signals, inputSignalValue]);
      setInputSignalValue("");
    }
  };

  const handleRemoveSignal = (index: number) => {
    onSignalsChange(signals.filter((_, i) => i !== index));
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleAddSignals();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={true} className={styles.signalConfigModalContent}>
        <DialogHeader>
          <DialogTitle icon={<Settings size={24} />}>{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <div className={styles.signalConfigModalContentInner}>
            <div className={styles.signalConfigModalLeftColumn}>
              <div className={styles.signalConfigModalHeaderSection}>
                <p className={styles.signalConfigModalDescription}>{description}</p>
                <p className={styles.signalConfigModalSubtitle}>{subtitle}</p>
              </div>

              <div className={styles.signalConfigModalInputGroup}>
                <input
                  className={styles.signalConfigModalInputGroupField}
                  type="text"
                  placeholder={placeholder}
                  value={inputSignalValue}
                  onChange={(e) => setInputSignalValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                />
                <button className={styles.signalConfigModalInputGroupButton} onClick={handleAddSignals}>
                  {addButtonText}
                </button>
              </div>

              <div className={styles.signalConfigModalList}>
                {signals.map((signal, index) => (
                  <span key={index} className={styles.signalConfigModalListTag}>
                    {signal}
                    <button className={styles.signalConfigModalListTagRemove} onClick={() => handleRemoveSignal(index)}>
                      <X size={12} strokeWidth={3} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className={styles.signalConfigModalRightColumn}>
              <div className={styles.signalConfigModalImageContainer}>
                <img src={imageSrc} alt={imageAlt} />
              </div>
              {tipText && (
                <div className={styles.signalConfigModalTipBox}>
                  <strong>{tipTitle}</strong>
                  <p>{tipText}</p>
                </div>
              )}
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <button className={styles.signalConfigModalCancelButton} onClick={onClose} disabled={isLoading}>
            Cancel
          </button>
          <button className={styles.signalConfigModalSaveButton} onClick={onSave} disabled={isLoading}>
            {isLoading && (
              <LoadingIcons.TailSpin
                className={styles.signalConfigModalButtonLoader}
                stroke="#fff"
                strokeWidth={3}
                width={16}
                height={16}
              />
            )}
            {isLoading ? "Saving..." : "Save Changes"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SignalConfigModal;
