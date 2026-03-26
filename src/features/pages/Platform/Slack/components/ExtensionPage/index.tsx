import React from "react";
import Styles from "./index.module.scss";
import RippleLogo from "@assets/icons/ripple-logo.svg";
import SlackLogo from "@assets/icons/slack-small.svg";
import ChromeLogo from "@assets/icons/chrome-logo.svg";
import StatsSection from "../StatsCard";
import { useExtensionInstallation } from "@hooks/use-extension-installation";

const ExtensionPage: React.FC = () => {
  const { handleAddToChrome } = useExtensionInstallation();

  return (
    <div className={Styles.extensionPage}>
      <div className={Styles.extensionPageHero}>
        <div className={Styles.extensionPageBadge}>
          <span className={Styles.extensionPageBadgeText}>Recepto AI for Slack</span>
        </div>

        <h1 className={Styles.extensionPageTitle}>
          Turn Conversations <br />
          <span className={Styles.extensionPageTitleHighlight}>into Revenue</span>
        </h1>

        <p className={Styles.extensionPageSubtitle}>
          Instantly identify, enrich, and capture high-intent leads from your Slack communities without switching
          contexts.
        </p>

        <div className={Styles.extensionPageActions}>
          <button className={Styles.extensionPageButton} onClick={handleAddToChrome}>
            <img src={ChromeLogo} alt="" className={Styles.extensionPageButtonIcon} />
            <span>Add to Chrome</span>
          </button>

          {/* <div className={Styles.extensionPageTrust}>
            <img src={SlackLogo} alt="Slack" className={Styles.extensionPageTrustIcon} />
            <span>Official Slack Partner</span>
          </div> */}
        </div>
      </div>

      <div className={Styles.extensionPageVisual}>
        {/* Placeholder for a dynamic visual connection */}
        <div className={Styles.extensionPageVisualConnector}>
          <div className={Styles.extensionPageVisualCircle}>
            <img src={SlackLogo} alt="Slack" />
          </div>
          <div className={Styles.extensionPageVisualLine} />
          <div className={`${Styles.extensionPageVisualCircle} ${Styles.extensionPageVisualCircleMain}`}>
            <img src={RippleLogo} alt="Recepto" />
          </div>
          <div className={Styles.extensionPageVisualLine} />
          <div className={Styles.extensionPageVisualCircle}>
            <img src={ChromeLogo} alt="Chrome" />
          </div>
        </div>
      </div>

      <div className={Styles.extensionPageFeatures}>
        <StatsSection />
      </div>

      {/* <footer className={Styles.extensionPageFooter}>
        <p>Enterprise-grade security. SOC2 Type II Compliant.</p>
      </footer> */}
    </div>
  );
};

export default ExtensionPage;
