// import { useState } from "react";
import RippleLogo from "@assets/icons/ripple-logo.svg";
import CloseButton from "@assets/icons/close-button.svg";
import Styles from "./index.module.scss";
import LoadingIcons from "react-loading-icons";
import { useUpdateUserOptStateMutation } from "@services/api";
import { useEffect } from "react";
import { UserOptInState } from "@app/types";

export type OptOutConfirmationDialogProps = {
  onClose: () => void;
  data: {
    platform: keyof UserOptInState;
    isOptIn: boolean;
  };
};

const OptOutConfirmationDialog = ({ onClose, data }: OptOutConfirmationDialogProps) => {
  const isOptIn = data.isOptIn;
  const optTitle = isOptIn ? "Enable" : "Disable";
  const optSubtitle = isOptIn ? "Opt in to" : "Opt out of";

  const [
    updateOptState,
    { isLoading: isUpdatingOptState, isSuccess: isUpdateOptStateSuccess, isError: isUpdateOptStateError },
  ] = useUpdateUserOptStateMutation();

  const optMessage = isOptIn
    ? "We value your partnership and strive to provide the best services to help your business grow.\n By opting in, you will share non competitive leads with our network, which will result in lower cost for leads provided to you and extra free credits. This change could improve your overall performance tracking and growth opportunities"
    : "We value your partnership and strive to provide the best services to help your business grow.\n By opting out, you will no longer share leads with our network, which may result in higher cost for leads provided to you and no free credits.This change could impact your overall performance tracking and growth opportunities";

  useEffect(() => {
    if (isUpdateOptStateSuccess || isUpdateOptStateError) {
      onClose();
    }
  }, [isUpdateOptStateSuccess, isUpdateOptStateError]);

  const handleUpdateOptState = () => {
    updateOptState({
      [data.platform]: isOptIn,
    });
  };

  return (
    <div className={Styles.optOutOverlay}>
      <div className={Styles.optOutModal}>
        <button className={Styles.optOutClose} onClick={onClose}>
          <img src={CloseButton} />
        </button>
        <h2 className={Styles.optOutTitle}>
          <img src={RippleLogo} alt="Ripple Logo" />
          {optTitle} Recepto Network
        </h2>
        <>
          <div className={Styles.optOutContent}>
            <h3>{optSubtitle} Recepto Network</h3>
            <p>{optMessage}</p>
            <p>
              If you have any questions or need assistance, please contact our{" "}
              <a
                className={Styles.optOutLink}
                href="mailto:support@ripplelabs.ai?subject=Opt out of Ripple Network request"
              >
                support team
              </a>
              .
            </p>
            <div className={Styles.optOutActions}>
              <button className={Styles.optOutButtonSecondary} onClick={onClose}>
                Cancel
              </button>
              <button className={Styles.optOutButtonPrimary} onClick={handleUpdateOptState}>
                <p className={Styles.optOutButtonPrimaryText}>Proceed</p>
                {isUpdatingOptState && (
                  <LoadingIcons.TailSpin
                    className={Styles.optOutButtonPrimaryLoader}
                    stroke="#fff"
                    strokeWidth={3}
                    width={20}
                    height={20}
                  />
                )}
              </button>
            </div>
          </div>
        </>
      </div>
    </div>
  );
};

export default OptOutConfirmationDialog;
