import QRCode from "react-qr-code";
import LoadingIcons from "react-loading-icons";
import MenuIcon from "@assets/icons/menu-vertical.svg";
import SettingsIcon from "@assets/icons/iphone-settings.svg";
import WhatsappIcon from "@assets/icons/whatsapp-small.svg";
import ReceptoLogo from "@assets/icons/recepto-logo-full.svg";
import BackArrowIcon from "@assets/icons/back-arrow.svg";
import CloseIcon from "@assets/icons/close.svg";
import SecurityShieldIcon from "@assets/icons/security-shield.svg";
import { useAppSelector } from "@store";
import { selectWhatsappQr } from "@store/slices/whatsapp";
import Styles from "./index.module.scss";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const WhatsappHelpStages = [
  <p key="1" className={Styles.whatsappLoginContainerContentHelpItemText}>
    Open WhatsApp on your phone
  </p>,
  <p key="2" className={Styles.whatsappLoginContainerContentHelpItemText}>
    Tap <b>Menu</b> <img className={Styles.whatsappLoginContainerContentHelpItemImage} src={MenuIcon} /> on Android, or{" "}
    <b>Settings</b>
    <img className={Styles.whatsappLoginContainerContentHelpItemImage} src={SettingsIcon} /> on iPhone
  </p>,
  <p key="3" className={Styles.whatsappLoginContainerContentHelpItemText}>
    Tap <b>Linked devices</b> and then <b>Link a device</b>
  </p>,
  <p key="4" className={Styles.whatsappLoginContainerContentHelpItemText}>
    Point your phone at this screen to capture the QR code
  </p>,
];
interface WhatsappLoginProps {
  onClose?: VoidFunction;
}

const WhatsappLogin: React.FC<WhatsappLoginProps> = ({ onClose }) => {
  const qr = useAppSelector(selectWhatsappQr);
  const navigate = useNavigate();
  const [showQR, setShowQR] = useState(false);

  const handleBack = () => {
    navigate(-1);
  };

  const handleGenerateQR = () => {
    setShowQR(true);
    // Add your QR generation logic here if needed
  };

  return (
    <div className={Styles.whatsappLoginContainer}>
      <div className={Styles.whatsappLoginContainerNavigation}>
        <button className={Styles.whatsappLoginContainerNavigationBack} onClick={handleBack}>
          <img src={BackArrowIcon} alt="Go back" />
        </button>
        {onClose && (
          <button className={Styles.whatsappLoginContainerNavigationClose} onClick={onClose}>
            <img src={CloseIcon} alt="Close" />
          </button>
        )}
      </div>

      <div className={Styles.whatsappLoginContainerHeader}>
        <div className={Styles.whatsappLoginContainerHeaderLogos}>
          <img src={ReceptoLogo} alt="Recepto Logo" className={Styles.receptoLogo} />
          <div className={Styles.logoConnector}>
            <span className={Styles.connectorPlus}>+</span>
          </div>
          <img src={WhatsappIcon} alt="WhatsApp Icon" className={Styles.whatsappLogo} />
        </div>
        <div className={Styles.whatsappLoginContainerHeaderTitle}>Connect WhatsApp Business</div>
        <p className={Styles.whatsappLoginContainerHeaderSubtitle}>
          Link your WhatsApp account with Recepto to capture high-intent signals
        </p>
      </div>

      <div className={Styles.whatsappLoginContainerContent}>
        <div className={Styles.whatsappLoginContainerContentInstructions}>
          <h2 className={Styles.whatsappLoginContainerContentInstructionsTitle}>How to connect</h2>
          <ol className={Styles.whatsappLoginContainerContentHelp}>
            {WhatsappHelpStages.map((step, index) => {
              return (
                <li key={index} className={Styles.whatsappLoginContainerContentHelpItem}>
                  <div className={Styles.whatsappLoginContainerContentHelpItemNumber}>{index + 1}</div>
                  <div className={Styles.whatsappLoginContainerContentHelpItemContent}>{step}</div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className={Styles.whatsappLoginContainerContentQrSection}>
          <div className={Styles.whatsappLoginContainerContentQrcode}>
            {!showQR ? (
              <div className={Styles.whatsappLoginContainerContentQrcodePlaceholder}>
                <div className={Styles.qrBlurOverlay}></div>
                <button className={Styles.generateQrButton} onClick={handleGenerateQR}>
                  Generate QR Code
                </button>
              </div>
            ) : qr ? (
              <div className={Styles.whatsappLoginContainerContentQrcodeWrapper}>
                <QRCode
                  className={Styles.whatsappLoginContainerContentQrcodeImage}
                  size={256}
                  style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                  value={qr}
                  viewBox={`0 0 256 256`}
                />
              </div>
            ) : (
              <div className={Styles.whatsappLoginContainerContentQrcodeLoadingWrapper}>
                <LoadingIcons.Rings className={Styles.whatsappLoginContainerContentQrcodeLoading} stroke="#25D366" />
                <p className={Styles.whatsappLoginContainerContentQrcodeLoadingText}>Generating QR code...</p>
              </div>
            )}
          </div>
          <p className={Styles.whatsappLoginContainerContentQrHelp}>
            {showQR ? "Scan this QR code with your phone's WhatsApp camera" : "Click generate to show QR code"}
          </p>
        </div>
      </div>

      <div className={Styles.whatsappLoginContainerFooter}>
        <div className={Styles.whatsappLoginContainerFooterSecurity}>
          <img src={SecurityShieldIcon} alt="Security shield" />
          <span>Your WhatsApp data is encrypted with high security and never stored permanently</span>
        </div>
      </div>
    </div>
  );
};

export default WhatsappLogin;
