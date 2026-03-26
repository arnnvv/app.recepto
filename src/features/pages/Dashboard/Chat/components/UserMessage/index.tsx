import React from "react";
import Styles from "./index.module.scss";

interface UserMessageProps {
  content: string;
}

const UserMessage: React.FC<UserMessageProps> = ({ content }) => {
  return (
    <div className={Styles.userMessage}>
      <div className={Styles.userMessageContent}>
        <span className={Styles.userMessageSenderName}>You</span>
        <div className={Styles.userMessageText}>{content}</div>
      </div>
    </div>
  );
};

export default UserMessage;
