import React, { useEffect, useState } from "react";
import Styles from "./index.module.scss";
import CloseButton from "@assets/icons/close-button.svg";

interface LogoutConfirmationProps {
  onConfirm: () => void;
  onCancel: () => void;
}

const LogoutConfirmation: React.FC<LogoutConfirmationProps> = ({ onConfirm, onCancel }) => {
  const [countdown, setCountdown] = useState(7);

  useEffect(() => {
    const timer = setTimeout(() => {
      onCancel();
    }, 7000);

    const countdownInterval = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(countdownInterval);
    };
  }, [onCancel]);

  useEffect(() => {
    setCountdown(7);
  }, []);

  return (
    <div className={Styles.logoutConfirmationOverlay}>
      <div className={Styles.logoutConfirmation}>
        <div className={Styles.logoutConfirmationTopHeading}>
          <span>Logout?</span>
          <button className={Styles.logoutConfirmationClose} onClick={onCancel}>
            <img src={CloseButton} />
          </button>
        </div>
        <div className={Styles.logoutConfirmationBottom}>
          <div className={Styles.logoutConfirmationLayerTitle}>Are you sure?</div>
          <div className={Styles.logoutConfirmationLayerConfirm}>You will have to login again to view leads</div>
          <div className={Styles.logoutConfirmationButtons}>
            <button onClick={onConfirm}>Logout</button>
            <button onClick={onCancel}>Cancel</button>
          </div>
          <div className={Styles.logoutConfirmationLayerTimer}>Closes automatically after {countdown} seconds</div>
        </div>
      </div>
    </div>
  );
};

export default LogoutConfirmation;
