import React, { useState, useRef, useEffect } from "react";
import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";
import AIMessage from "../Chat/components/AIMessage";
import UserMessage from "../Chat/components/UserMessage";
import ChatInput from "../Chat/components/ChatInput";
import ActionButtons from "../Chat/components/ActionButtons";
import { useFetchUserQuery, usePostHelpdeskMessageMutation } from "@services/api";
import {
  X as CloseIcon,
  Sparkles as SparkleIcon,
  Camera,
  ChartLine,
  Zap,
  FileText,
  Pen,
  Info,
  DollarSign,
  Settings,
  Monitor,
  Truck,
  Plug,
  Users,
  Network,
  Filter,
  MessageSquare,
} from "lucide-react";
import { FAQ_CATEGORIES, FAQ_QUESTIONS } from "@utils/data-utils/helpdeskFaq";
import { track } from "@services/analytics/mixpanel";
import { SupportChatEvent } from "@utils/constants/mixpanel-events";

interface ChatMessage {
  id: string;
  type: "system" | "user";
  content: string;
  actions?: {
    id: string;
    label: string;
    isSelected: boolean;
    icon?: string;
  }[];
}

// Helper function to render icon SVG
const renderIcon = (type: string) => {
  const iconProps = {
    size: 20,
    className: Styles.supportChatWelcomeActionIconImage,
  };

  switch (type) {
    case "camera":
      return <Camera {...iconProps} />;
    case "chart":
      return <ChartLine {...iconProps} />;
    case "lightning":
      return <Zap {...iconProps} />;
    case "document":
      return <FileText {...iconProps} />;
    case "pen":
      return <Pen {...iconProps} />;
    case "info":
      return <Info {...iconProps} />;
    case "dollar":
      return <DollarSign {...iconProps} />;
    case "settings":
      return <Settings {...iconProps} />;
    case "monitor":
      return <Monitor {...iconProps} />;
    case "truck":
      return <Truck {...iconProps} />;
    case "plug":
      return <Plug {...iconProps} />;
    case "users":
      return <Users {...iconProps} />;
    case "network":
      return <Network {...iconProps} />;
    case "filter":
      return <Filter {...iconProps} />;
    case "message":
      return <MessageSquare {...iconProps} />;
  }
};

type FAQQuestion = {
  id: string;
  label: string;
  answer: string;
};

type SupportChatProps = {
  isExpanded?: boolean;
  onClose?: () => void;
};

const SupportChat: React.FC<SupportChatProps> = ({ onClose }) => {
  const { data: user } = useFetchUserQuery();
  const userName = user?.name || "";
  const [postHelpdeskMessage] = usePostHelpdeskMessageMutation();

  const [showWelcome, setShowWelcome] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isAIResponding, setIsAIResponding] = useState(false);
  const [isOtherMode, setIsOtherMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleActionClick = async (actionId: string) => {
    track(SupportChatEvent.SupportChatMessageSent, { actionId });
    const selectedCategory = FAQ_CATEGORIES.find((category) => category.id === actionId);
    if (selectedCategory) {
      setShowWelcome(false);

      const questions = FAQ_QUESTIONS[actionId as keyof typeof FAQ_QUESTIONS] || [];
      const allCategoryActions = questions.map((question) => ({
        id: question.id,
        label: question.label,
        isSelected: false,
      }));

      allCategoryActions.push({
        id: "view-all-categories",
        label: "View All Categories",
        isSelected: false,
      });

      const categoryMessage: ChatMessage = {
        id: Date.now().toString(),
        type: "system",
        content: `Here are all the questions about ${selectedCategory.label.toLowerCase()}:`,
        actions: allCategoryActions,
      };
      setMessages((prev) => [...prev, categoryMessage]);
      return;
    }

    let selectedQuestion: FAQQuestion | null = null;
    let categoryId: string | null = null;
    for (const [catId, questions] of Object.entries(FAQ_QUESTIONS)) {
      const question = questions.find((q: FAQQuestion) => q.id === actionId);
      if (question) {
        selectedQuestion = question;
        categoryId = catId;
        break;
      }
    }

    if (selectedQuestion) {
      setShowWelcome(false);

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        type: "user",
        content: selectedQuestion.label,
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsAIResponding(true);

      setTimeout(() => {
        const aiResponse: ChatMessage = {
          id: (Date.now() + 1).toString(),
          type: "system",
          content: selectedQuestion.answer,
        };

        setMessages((prev) => [...prev, aiResponse]);
        setIsAIResponding(false);

        const categoryQuestions = categoryId ? FAQ_QUESTIONS[categoryId as keyof typeof FAQ_QUESTIONS] || [] : [];
        const otherQuestions = categoryQuestions.filter((q: FAQQuestion) => q.id !== actionId);

        if (otherQuestions.length > 0) {
          setTimeout(() => {
            const followUpActions = otherQuestions
              .sort(() => Math.random() - 0.5)
              .slice(0, 3)
              .map((question) => ({
                id: question.id,
                label: question.label,
                isSelected: false,
              }));

            if (categoryQuestions.length > 0) {
              followUpActions.push({
                id: `more-${categoryId}`,
                label: "More",
                isSelected: false,
              });
            }

            const followUpMessage: ChatMessage = {
              id: (Date.now() + 2).toString(),
              type: "system",
              content: "You might also be interested in these related questions:",
              actions: followUpActions,
            };
            setMessages((prev) => [...prev, followUpMessage]);
          }, 500);
        }
      }, 800);
      return;
    }

    if (actionId.startsWith("more-")) {
      const moreCategoryId = actionId.replace("more-", "");
      const category = FAQ_CATEGORIES.find((cat) => cat.id === moreCategoryId);

      if (category) {
        setShowWelcome(false);

        const userMessage: ChatMessage = {
          id: Date.now().toString(),
          type: "user",
          content: "More",
        };

        setMessages((prev) => [...prev, userMessage]);
        setIsAIResponding(true);

        setTimeout(() => {
          const questions = FAQ_QUESTIONS[moreCategoryId as keyof typeof FAQ_QUESTIONS] || [];
          const allActions = questions.map((question: FAQQuestion) => ({
            id: question.id,
            label: question.label,
            isSelected: false,
          }));

          allActions.push({
            id: "view-all-categories",
            label: "View All Categories",
            isSelected: false,
          });

          const categoryMessage: ChatMessage = {
            id: (Date.now() + 1).toString(),
            type: "system",
            content: `Here are all the questions about ${category.label.toLowerCase()}:`,
            actions: allActions,
          };
          setMessages((prev) => [...prev, categoryMessage]);
          setIsAIResponding(false);
        }, 800);
      }
      return;
    }

    if (actionId === "view-all-categories") {
      setShowWelcome(false);

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        type: "user",
        content: "View All Categories",
      };

      setMessages((prev) => [...prev, userMessage]);
      setIsAIResponding(true);

      setTimeout(() => {
        const categoriesMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          type: "system",
          content: "Here are all the available categories. Select one to explore:",
          actions: FAQ_CATEGORIES.map((category) => ({
            id: category.id,
            label: category.label,
            isSelected: false,
          })).concat({
            id: "other",
            label: "Other",
            isSelected: false,
          }),
        };
        setMessages((prev) => [...prev, categoriesMessage]);
        setIsAIResponding(false);
      }, 800);
      return;
    }

    if (actionId === "other") {
      setShowWelcome(false);
      setIsOtherMode(true);

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        type: "user",
        content: "Other",
      };
      setMessages((prev) => [...prev, userMessage]);
      setIsAIResponding(true);

      setTimeout(() => {
        const promptMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          type: "system",
          content:
            "Please write your problem, issue, or anything that you want to know about. Our team will get back to you soon.",
        };
        setMessages((prev) => [...prev, promptMessage]);
        setIsAIResponding(false);

        setTimeout(() => {
          inputRef.current?.focus();
        }, 100);
      }, 800);
      return;
    }
  };

  const handleSendMessage = async (content: string) => {
    track(SupportChatEvent.SupportChatMessageSent, { content });
    if (content.trim()) {
      setShowWelcome(false);

      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        type: "user",
        content: content.trim(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setInputValue("");
      setIsAIResponding(true);

      if (isOtherMode) {
        setIsOtherMode(false);
        try {
          const thanksMessage: ChatMessage = {
            id: (Date.now() + 1).toString(),
            type: "system",
            content: "Thanks for reaching out! Your team will contact you soon.",
          };

          setTimeout(() => {
            setMessages((prev) => [...prev, thanksMessage]);
            setIsAIResponding(false);
          }, 800);
        } catch (error) {
          console.error("Failed to send message to Slack:", error);
          const errorMessage: ChatMessage = {
            id: (Date.now() + 1).toString(),
            type: "system",
            content: "We encountered an issue sending your message. Please try again or contact support directly.",
          };
          setTimeout(() => {
            setMessages((prev) => [...prev, errorMessage]);
            setIsAIResponding(false);
          }, 800);
        }
        return;
      }

      setTimeout(() => {
        const aiResponse: ChatMessage = {
          id: (Date.now() + 1).toString(),
          type: "system",
          content:
            "Your inquiry has been received. I can help you understand the platform better. Please select a category below to explore related questions, or choose 'Other' if you need additional assistance.",
          actions: FAQ_CATEGORIES.map((category) => ({
            id: category.id,
            label: category.label,
            isSelected: false,
          })).concat({
            id: "other",
            label: "Other",
            isSelected: false,
          }),
        };
        setMessages((prev) => [...prev, aiResponse]);
        setIsAIResponding(false);
      }, 800);

      await postHelpdeskMessage({
        message: content.trim(),
      });
    }
  };

  return (
    <div className={Styles.supportChatSidebar}>
      <div className={Styles.supportChatHeader}>
        <div className={Styles.supportChatHeaderTitle}>
          <img src={ReceptoLogo} alt="AI Assistant" className={Styles.supportChatHeaderIcon} />
          <span className={Styles.supportChatHeaderText}>Help Center</span>
        </div>
        {onClose && (
          <button className={Styles.supportChatCloseButton} onClick={onClose} aria-label="Close">
            <CloseIcon size={20} className={Styles.supportChatCloseIcon} />
          </button>
        )}
      </div>
      <div className={Styles.supportChatContainer}>
        {showWelcome ? (
          <div className={Styles.supportChatWelcome}>
            <div className={Styles.supportChatWelcomeIcon}>
              <Avatar
                name={user?.company?.name || "Recepto"}
                src={user?.company?.photo_url}
                size="md"
                className={Styles.supportChatWelcomeIconImage}
              />
            </div>
            <div className={Styles.supportChatWelcomeGreeting}>
              <span className={Styles.supportChatWelcomeGreetingHi}>Hi {userName || "there"},</span>
              <h2 className={Styles.supportChatWelcomeGreetingTitle}>Welcome back! How can I help?</h2>
            </div>
            <p className={Styles.supportChatWelcomeDescription}>
              Select an option below to get instant answers, or type your question in the chat. Our team will reach out
              to you if you need additional assistance.
            </p>
            <div className={Styles.supportChatWelcomeActions}>
              {FAQ_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  className={Styles.supportChatWelcomeActionButton}
                  onClick={() => handleActionClick(category.id)}
                >
                  <span className={Styles.supportChatWelcomeActionIcon}>
                    {category.icon === "sparkle" ? (
                      <SparkleIcon size={20} className={Styles.supportChatWelcomeActionIconImage} />
                    ) : (
                      renderIcon(category.icon || "")
                    )}
                  </span>
                  <span className={Styles.supportChatWelcomeActionText}>{category.label}</span>
                </button>
              ))}
              <button className={Styles.supportChatWelcomeActionButton} onClick={() => handleActionClick("other")}>
                <span className={Styles.supportChatWelcomeActionIcon}>{renderIcon("pen")}</span>
                <span className={Styles.supportChatWelcomeActionText}>Other</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={Styles.supportChatMessages}>
            {messages.map((message) => (
              <div key={message.id} className={Styles.messageWrapper}>
                {message.type === "system" ? (
                  <AIMessage content={message.content} />
                ) : (
                  <UserMessage content={message.content} />
                )}
                {message.actions && (
                  <ActionButtons
                    actions={message.actions}
                    onActionClick={handleActionClick}
                    actionConfig={{ type: "text" }}
                  />
                )}
              </div>
            ))}
            {isAIResponding && (
              <div className={Styles.aiResponse}>
                <div className={Styles.aiResponseDot}></div>
                <div className={Styles.aiResponseDot}></div>
                <div className={Styles.aiResponseDot}></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        <ChatInput
          ref={inputRef}
          value={inputValue}
          onChange={setInputValue}
          onSend={handleSendMessage}
          disabled={false}
        />
      </div>
    </div>
  );
};

export default SupportChat;
