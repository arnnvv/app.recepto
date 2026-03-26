import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useHandleOAuthCallbackMutation } from "@services/api/backend/crm";
import LoadingIcons from "react-loading-icons";
import Styles from "./index.module.scss";
import { showToast } from "@components/CustomToast";
import ToastSuccessIcon from "@/app/assets/icons/new/toast-success.svg";
import ToastErrorIcon from "@/app/assets/icons/new/toast-error.svg";

const HubSpotCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const [handleOAuthCallback] = useHandleOAuthCallbackMutation();

  useEffect(() => {
    const processCallback = async () => {
      const code = searchParams.get("code");
      const state = searchParams.get("state");
      const error = searchParams.get("error");

      // Get return URL from sessionStorage, default to /settings/sources
      const returnUrl = sessionStorage.getItem("hubspot_oauth_return_url") || "/settings/sources";
      // Clear the stored return URL
      sessionStorage.removeItem("hubspot_oauth_return_url");

      // Handle error from OAuth provider
      if (error) {
        setStatus("error");
        setErrorMessage("HubSpot authorization was cancelled or failed.");
        showToast.error("HubSpot connection failed");
        setTimeout(() => navigate(returnUrl), 3000);
        return;
      }

      // Handle missing parameters
      if (!code || !state) {
        setStatus("error");
        setErrorMessage("Invalid callback parameters received from HubSpot.");
        showToast.error("Invalid HubSpot callback");
        setTimeout(() => navigate(returnUrl), 3000);
        return;
      }

      try {
        const result = await handleOAuthCallback({
          provider: "hubspot",
          code,
          state,
        }).unwrap();

        if (result.success) {
          setStatus("success");
          showToast.success("HubSpot connected successfully!");
          setTimeout(() => navigate(returnUrl), 2000);
        } else {
          setStatus("error");
          setErrorMessage(result.error || "Failed to connect HubSpot");
          showToast.error("HubSpot connection failed");
          setTimeout(() => navigate(returnUrl), 3000);
        }
      } catch (error) {
        console.error("OAuth callback error:", error);
        setStatus("error");
        setErrorMessage("An unexpected error occurred while connecting HubSpot");
        showToast.error("HubSpot connection failed");
        setTimeout(() => navigate(returnUrl), 3000);
      }
    };

    processCallback();
  }, [searchParams, handleOAuthCallback, navigate]);

  const renderContent = () => {
    switch (status) {
      case "processing":
        return (
          <div className={Styles.callbackContent}>
            <div className={Styles.iconWrapper}>
              <LoadingIcons.TailSpin className={Styles.loadingIcon} stroke="#2859df" strokeWidth={4} />
            </div>
            <div className={Styles.contentText}>
              <h2 className={Styles.title}>Connecting to HubSpot...</h2>
              <p className={Styles.description}>
                Please wait while we establish the connection with your HubSpot account.
              </p>
            </div>
          </div>
        );

      case "success":
        return (
          <div className={Styles.callbackContent}>
            <div className={Styles.iconWrapper}>
              <div className={Styles.successIconContainer}>
                <img src={ToastSuccessIcon} alt="Success" className={Styles.successIcon} />
              </div>
            </div>
            <div className={Styles.contentText}>
              <h2 className={Styles.title}>HubSpot Connected Successfully!</h2>
              <p className={Styles.description}>
                Your HubSpot integration is now active. Redirecting you back to settings...
              </p>
            </div>
          </div>
        );

      case "error":
        return (
          <div className={Styles.callbackContent}>
            <div className={Styles.iconWrapper}>
              <div className={Styles.errorIconContainer}>
                <img src={ToastErrorIcon} alt="Error" className={Styles.errorIcon} />
              </div>
            </div>
            <div className={Styles.contentText}>
              <h2 className={Styles.title}>Connection Failed</h2>
              <p className={Styles.errorMessage}>{errorMessage || "An error occurred while connecting to HubSpot."}</p>
              <p className={Styles.description}>Redirecting you back to settings...</p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={Styles.callbackContainer}>
      <div className={Styles.callbackCard}>{renderContent()}</div>
    </div>
  );
};

export default HubSpotCallback;
