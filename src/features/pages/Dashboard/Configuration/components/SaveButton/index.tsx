import LoadingIcons from "react-loading-icons";
import { CloudUpload } from "lucide-react";
import styles from "./index.module.scss";

type SaveButtonProps = {
  isLoading: boolean;
  showSuccess: boolean;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
};

const SaveButton = ({ isLoading, showSuccess, disabled, onClick, className }: SaveButtonProps) => {
  const renderButtonContent = () => {
    if (isLoading) {
      return (
        <>
          Save
          <LoadingIcons.TailSpin
            className="credit-modal-content-addition-button-loader"
            stroke="#fff"
            strokeWidth={3}
            width={20}
            height={20}
          />
        </>
      );
    } else if (showSuccess) {
      return (
        <>
          Saved
          <CloudUpload width={20} height={20} strokeWidth={2} />
        </>
      );
    } else {
      return "Save";
    }
  };

  return (
    <button
      className={[styles.saveButton, showSuccess && "save-button-success", className].filter(Boolean).join(" ")}
      onClick={onClick}
      disabled={disabled || isLoading || showSuccess}
    >
      {renderButtonContent()}
    </button>
  );
};

export default SaveButton;
