import React from "react";
import Styles from "./index.module.scss";
import CompanyLogo from "@assets/icons/new/recepto-logo.svg";
import BulbIcon from "@assets/icons/new/why-this-bulb.svg";

interface AIMessageProps {
  content: string;
  otherInformation?: {
    title?: string;
    description?: string;
  };
}

const AIMessage: React.FC<AIMessageProps> = ({ content, otherInformation }) => {
  return (
    <div className={Styles.aiMessage}>
      <div className={Styles.aiMessageContent}>
        <div className={Styles.aiMessageContentHeader}>
          <img className={Styles.aiMessageSenderLogo} src={CompanyLogo} alt="Recepto Logo" />
          <span className={Styles.aiMessageSenderName}>Recepto AI</span>
        </div>
        <div className={Styles.aiMessageBody}>
          <div className={Styles.aiMessageBodyText}>{content}</div>
          {otherInformation?.title && <div className={Styles.aiMessageBodyTitle}>{otherInformation.title}</div>}
          {otherInformation?.description && (
            <div className={Styles.aiMessageBodyBulbContainer}>
              <div className={Styles.aiMessageBodyBulb}>
                <img className={Styles.aiMessageBodyBulbIcon} src={BulbIcon} alt="Bulb" />
                <span className={Styles.aiMessageBodyBulbText}>How to think?</span>
              </div>
              <div className={Styles.aiMessageBodyDescription}>{otherInformation.description}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIMessage;
