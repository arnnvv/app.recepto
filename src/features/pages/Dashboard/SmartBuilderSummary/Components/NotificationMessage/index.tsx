import React from "react";
import Styles from "./index.module.scss";
import { ArrowRight } from "lucide-react";

interface NotificationMessageProps {
  type: string;
  onClick: () => void;
}

const NotificationMessage: React.FC<NotificationMessageProps> = ({ type, onClick }) => {
  const message = function getMessage(type: string) {
    switch (type) {
      case "replied":
        return "🎊 Great News! They've responded to your outreach";
      case "not_interested":
        return " Lead marked as unqualified. Focus on better prospects";
      case "completed":
        return "Sequence Complete. No response yet - consider manual outreach";
      default:
        return "Email campaign processing. Messages being sent now";
    }
  };

  return (
    <div className={[Styles.notificationMessage, Styles[type]].join(" ")}>
      <div className={Styles.notificationMessageContent}>
        <span className={Styles.notificationMessageText}>{message(type)}</span>
      </div>

      <div className={Styles.notificationMessageAction}>
        <button className={Styles.notificationMessageActionButton} onClick={onClick}>
          <div className={Styles.notificationMessageActionTextContainer}>
            <span className={Styles.notificationMessageActionTextText}>Go to Campaign</span>
            <ArrowRight className={Styles.notificationMessageActionTextIcon} size={16} />
          </div>
        </button>
      </div>
    </div>
  );
};

export default NotificationMessage;
