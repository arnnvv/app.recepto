import React, { useRef } from "react";
import Styles from "./index.module.scss";
import SupportChat from "@features/pages/Dashboard/SupportChat";
import useClickOutside from "@hooks/use-click-outside";

interface ChatbotWidgetProps {
  isOpen: boolean;
  onClose: () => void;
}

const ChatbotWidget: React.FC<ChatbotWidgetProps> = ({ isOpen, onClose }) => {
  const chatbotWidgetSidebarRef = useRef<HTMLDivElement>(null);

  useClickOutside(() => onClose(), chatbotWidgetSidebarRef);

  if (!isOpen) return null;

  return (
    <>
      <div className={Styles.chatbotWidgetOverlay} onClick={onClose} />
      <div className={Styles.chatbotWidgetSidebar} ref={chatbotWidgetSidebarRef}>
        <SupportChat onClose={onClose} />
      </div>
    </>
  );
};

export default ChatbotWidget;
