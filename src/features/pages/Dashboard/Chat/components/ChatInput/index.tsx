import { KeyboardEvent, forwardRef } from "react";
import Styles from "./index.module.scss";
import SendIcon from "@assets/icons/new/send-icon.svg";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (content: string) => void;
  disabled?: boolean;
}

const ChatInput = forwardRef<HTMLInputElement, ChatInputProps>(({ value, onChange, onSend, disabled = false }, ref) => {
  const handleKeyPress = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!value.trim()) return;
      onSend(value);
    }
  };

  const handleSendClick = () => {
    if (!value.trim()) return;
    onSend(value);
  };

  return (
    <div className={Styles.chatInput}>
      <div className={Styles.chatInputContainer}>
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Select or enter your response here..."
          className={Styles.chatInputInput}
          disabled={disabled}
        />
        <button onClick={handleSendClick} disabled={!value.trim()} className={Styles.chatInputButton}>
          <img src={SendIcon} className={Styles.chatInputButtonIcon} alt="Send" />
        </button>
      </div>
    </div>
  );
});

ChatInput.displayName = "ChatInput";

export default ChatInput;
