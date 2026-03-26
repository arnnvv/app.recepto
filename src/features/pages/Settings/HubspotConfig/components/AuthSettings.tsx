import React, { useState } from "react";
import LoadingIcons from "react-loading-icons";
import { CheckCircle2, XCircle } from "lucide-react";
import {
  useFetchHubSpotStatusQuery,
  useDisconnectHubSpotMutation,
  useInitHubSpotAuthMutation,
} from "@services/api/backend/crm";
import { showToast } from "@components/CustomToast";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import SourceWarningModal from "@components/SourceWarningModal";
import Styles from "../index.module.scss";

interface AuthSettingsProps {
  onConnectClick?: () => void;
}

const AuthSettings: React.FC<AuthSettingsProps> = ({ onConnectClick }) => {
  const { data: hubSpotIntegration, isLoading: isFetchingStatus } = useFetchHubSpotStatusQuery();
  const [disconnectHubSpot, { isLoading: isDisconnecting }] = useDisconnectHubSpotMutation();
  const [initHubSpotAuth, { isLoading: isInitiating }] = useInitHubSpotAuthMutation();
  const [showWarningModal, setShowWarningModal] = useState(false);

  const isConnected = hubSpotIntegration?.status === "active";

  const handleConnectClick = () => {
    if (onConnectClick) {
      onConnectClick();
    } else {
      setShowWarningModal(true);
    }
  };

  const handleConnectAgree = async () => {
    try {
      const response = await initHubSpotAuth().unwrap();
      // Store return URL so callback can redirect back here
      sessionStorage.setItem("hubspot_oauth_return_url", SETTINGS_ROUTES.HUBSPOT);
      // Redirect to HubSpot OAuth URL
      window.location.href = response.auth_url;
    } catch (error) {
      console.error("Failed to initiate HubSpot connection:", error);
      showToast.error("Failed to connect to HubSpot. Please try again.");
      setShowWarningModal(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectHubSpot().unwrap();
      showToast.success("HubSpot disconnected successfully");
    } catch (error) {
      console.error("Failed to disconnect HubSpot:", error);
      showToast.error("Failed to disconnect HubSpot. Please try again.");
    }
  };

  const isLoading = isFetchingStatus || isDisconnecting || isInitiating;

  return (
    <>
      <div className={Styles.authSettings}>
        {isLoading && !hubSpotIntegration ? (
          <div className={Styles.statusBadge}>
            <LoadingIcons.TailSpin
              className={Styles.loadingIcon}
              stroke="#2859df"
              strokeWidth={3}
              width={14}
              height={14}
            />
            <span className={Styles.statusBadgeText}>Loading...</span>
          </div>
        ) : isConnected ? (
          <div className={Styles.statusBadge}>
            <CheckCircle2 size={14} className={Styles.statusBadgeIcon} />
            <span className={Styles.statusBadgeText}>Connected</span>
          </div>
        ) : (
          <div className={`${Styles.statusBadge} ${Styles.statusBadgeDisconnected}`}>
            <XCircle size={14} className={Styles.statusBadgeIcon} />
            <span className={Styles.statusBadgeText}>Disconnected</span>
          </div>
        )}
        <div className={Styles.actions}>
          {isConnected ? (
            <button className={Styles.disconnectButton} onClick={handleDisconnect} disabled={isDisconnecting}>
              {isDisconnecting ? (
                <>
                  <LoadingIcons.TailSpin
                    className={Styles.buttonLoader}
                    stroke="#ef4444"
                    strokeWidth={3}
                    width={14}
                    height={14}
                  />
                  Disconnecting...
                </>
              ) : (
                "Disconnect"
              )}
            </button>
          ) : (
            <button className={Styles.connectButton} onClick={handleConnectClick} disabled={isLoading}>
              {isLoading ? (
                <>
                  <LoadingIcons.TailSpin
                    className={Styles.buttonLoader}
                    stroke="#ffffff"
                    strokeWidth={3}
                    width={14}
                    height={14}
                  />
                  Connecting...
                </>
              ) : (
                "Connect HubSpot"
              )}
            </button>
          )}
        </div>
      </div>

      {/* Source Warning Modal */}
      {showWarningModal && (
        <SourceWarningModal
          isOpen={showWarningModal}
          onClose={() => setShowWarningModal(false)}
          onAgree={handleConnectAgree}
          sourceName="HubSpot"
        />
      )}
    </>
  );
};

export default AuthSettings;
