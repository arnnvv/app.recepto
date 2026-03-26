import React, { useState, useRef, useEffect } from "react";
import Styles from "./index.module.scss";
import AIMessage from "./components/AIMessage";
import UserMessage from "./components/UserMessage";
import ChatInput from "./components/ChatInput";
import ActionButtons from "./components/ActionButtons";
import { useFetchIntentDataQuery, useFetchUserQuery } from "@services/api";
import { getFirstName } from "@utils/data-utils/leads";
import { ChatMessage, formatMessagesIntoQueryReplyPairs, FormattedChatPair } from "@utils/data-utils/chat";
import ContactIcon from "@assets/icons/campaigns/contact.svg";
import AlertIcon from "@assets/icons/campaigns/alert.svg";
import { useChatWithAIMutation } from "@services/api/backend/campaign";
import { useNavigate } from "react-router-dom";
import Button from "@components/Button";
import { ArrowLeft } from "lucide-react";
import ModalWrapper from "@components/Modal";
import ExitIcon from "@assets/icons/new/exit.svg";
import { useCallbackPrompt } from "@hooks/callback-prompt";
import BreadCrumb from "@components/BreadCrumbNav";

const Chat: React.FC = () => {
  const { data: user } = useFetchUserQuery();
  const userName = getFirstName(user?.name || "");
  const { data: intentData } = useFetchIntentDataQuery(user?.company?.id);

  const [chatWithAI, { isLoading: isChatWithAILoading }] = useChatWithAIMutation();
  const navigate = useNavigate();

  const aiResponses = [
    {
      content: `Hi ${userName}! Let's start by setting up your campaign`,
      sequence: 1,
    },
    {
      content: "What would you like to name this campaign?",
      sequence: 1,
    },
    {
      content: `What Intent do you want to unlock?`,
      sequence: 2,
      otherInformation: {
        title:
          " e.g: Companies hiring for head of sales position, Companies using technology x and downsizing, Companies looking for SOC2 compliance ",
        description:
          "This company shows high intent signals matching your ICP (Ideal Customer Profile). Their recent AI initiative and enterprise budget align perfectly with your solution's value proposition.",
      },
    },
    {
      content: "Add your ICP decision maker's designation/role.",
      actions:
        intentData?.icp_definition?.buyer_roles?.map((buyerRole: string) => ({
          id: buyerRole,
          label: buyerRole,
          isSelected: false,
        })) || [],
      actionConfig: {
        type: "multi" as const,
      },
      sequence: 3,
    },
    {
      content: "Select your ICP Company Size",
      actions:
        intentData?.icp_definition?.icp_comp_size?.map((industry: string) => ({
          id: industry,
          label: industry,
          isSelected: false,
        })) || [],
      actionConfig: {
        type: "multi" as const,
      },
      sequence: 4,
    },
    {
      content: "Which funding stage companies do you want to target in this campaign",
      actions:
        intentData?.icp_definition?.funding_stage?.map((funding: string) => ({
          id: funding,
          label: funding,
          isSelected: false,
        })) || [],
      actionConfig: {
        type: "multi" as const,
      },
      sequence: 5,
    },
    {
      content: "Which Industries do you want to target?",
      actions:
        intentData?.icp_definition?.industries?.map((industry: string) => ({
          id: industry,
          label: industry,
          isSelected: false,
        })) || [],
      actionConfig: {
        type: "multi" as const,
      },
      sequence: 6,
    },
  ];

  const initialResponses = aiResponses.filter((response) => response.sequence === 1);
  const initialMessages = initialResponses.map((response, index) => ({
    id: (Date.now() + index + 1).toString(),
    type: "system" as const,
    content: response.content,
    otherInformation: response.otherInformation,
    actions: response.actions,
    actionConfig: response.actionConfig,
  }));

  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [inputValue, setInputValue] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSequence, setCurrentSequence] = useState(1);
  const [isText, setIsText] = useState(false);
  const [isAIResponding, setIsAIResponding] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [progress, setProgress] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const { showPrompt, confirmNavigation, cancelNavigation } = useCallbackPrompt({
    skipPrompt: showSuccessModal && progress >= 100,
  });

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (showSuccessModal) {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 2;
        });
      }, 100);

      return () => clearInterval(interval);
    }
  }, [showSuccessModal]);

  useEffect(() => {
    if (progress >= 100 && !isChatWithAILoading && showSuccessModal) {
      const timeoutId = setTimeout(() => {
        confirmNavigation();
        navigate("/dashboard/crm");
      }, 0);

      return () => clearTimeout(timeoutId);
    }
  }, [progress, showSuccessModal, navigate, isChatWithAILoading]);

  const getFormattedChatData = (): FormattedChatPair[] => {
    return formatMessagesIntoQueryReplyPairs(messages);
  };

  const handleSendMessage = (content: string) => {
    if (content.trim()) {
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        type: "user",
        content: content.trim(),
      };
      setMessages((prev) => [...prev, newMessage]);
      setInputValue("");

      const nextSequence = currentSequence + 1;
      if (currentSequence === 1) {
        aiResponses.unshift({
          content: `Your campaign, ${inputValue}, is ready to be created. Let's set up the campaign configuration.`,
          sequence: 2,
        });
      }

      if (currentSequence === 6) {
        aiResponses.unshift({
          content: `Excellent! For campaign ${messages[2].content}, we'll monitor for ${messages[5].content}`,
          sequence: 7,
        });
      }

      const nextAIResponses = aiResponses.filter((response) => response.sequence === nextSequence);

      if (nextAIResponses.length > 0) {
        setIsAIResponding(true);

        nextAIResponses.forEach((nextAIResponse, index) => {
          setTimeout(
            () => {
              const aiResponse: ChatMessage = {
                id: (Date.now() + index + 1).toString(),
                type: "system",
                content: nextAIResponse.content,
                otherInformation: nextAIResponse.otherInformation,
                actions: nextAIResponse.actions,
                actionConfig: nextAIResponse.actionConfig,
              };
              setMessages((prev) => [...prev, aiResponse]);

              if (index === nextAIResponses.length - 1) {
                setCurrentSequence(nextSequence);
                setIsAIResponding(false);
                (aiResponse.actionConfig?.type === "single" || aiResponse.actionConfig?.type === "multi") &&
                  setIsText(true);

                // Show success modal when campaign creation is complete
                if (nextSequence === 7) {
                  chatWithAI({
                    message: getFormattedChatData(),
                  }).catch((error) => {
                    console.error("Failed to send chat data to API:", error);
                  });
                  setTimeout(() => {
                    setShowSuccessModal(true);
                  }, 1000);
                }
              }
            },
            1500 + index * 800
          );
        });
      }
    }
  };

  const handleActionClick = (actionId: string) => {
    const currentMessage = messages[messages.length - 1];
    const actionConfig = currentMessage.actionConfig;
    if (actionConfig?.type === "single") {
      if (currentMessage.actions) {
        currentMessage.actions.forEach((action) => {
          action.isSelected = false;
        });

        const selectedAction = currentMessage.actions.find((action) => action.id === actionId);
        if (selectedAction) {
          selectedAction.isSelected = true;
          setInputValue(selectedAction.label);
        }
      }
    } else if (actionConfig?.type === "multi") {
      const selectedAction = currentMessage.actions?.find((action) => action.id === actionId);
      if (selectedAction) {
        selectedAction.isSelected = !selectedAction.isSelected;
      }
      const selectedActions = currentMessage.actions?.filter((action) => action.isSelected) || [];
      const selectedLabels = selectedActions.map((action) => action.label).join(", ");
      setInputValue(selectedLabels);
    }

    setMessages([...messages]);
  };

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <div className={Styles.chat}>
      <div className={Styles.chatHeader}>
        <Button variant="whiteOutline" onClick={handleBack} style={{ borderRadius: "12px" }}>
          <ArrowLeft />
        </Button>
        <BreadCrumb
          items={[
            { name: "Contacts", icon: ContactIcon, onClick: () => setIsModalOpen(true) },
            { name: "Create Your Campaign", icon: AlertIcon },
          ]}
        />
      </div>
      <div className={Styles.chatContainer}>
        <div className={Styles.chatMessages}>
          {messages.map((message) => (
            <div key={message.id} className={Styles.messageWrapper}>
              {message.type === "system" ? (
                <AIMessage content={message.content} otherInformation={message.otherInformation} />
              ) : (
                <UserMessage content={message.content} />
              )}
              {message.actions && (
                <ActionButtons
                  actions={message.actions}
                  onActionClick={handleActionClick}
                  actionConfig={message.actionConfig?.type ? message.actionConfig : undefined}
                />
              )}
            </div>
          ))}
          {isAIResponding && currentSequence < 7 && (
            <div className={Styles.aiResponse}>
              <div className={Styles.aiResponseDot}></div>
              <div className={Styles.aiResponseDot}></div>
              <div className={Styles.aiResponseDot}></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSend={handleSendMessage}
          disabled={isAIResponding || isText}
        />
      </div>

      {(showPrompt || isModalOpen) && (
        <ModalWrapper
          changeXStyle={Styles.modalChangeXStyle}
          title={
            <div className={Styles.modalTitle}>
              <div className={Styles.modalTitleIcon}>
                <img className={Styles.modalTitleIconImage} src={ExitIcon} alt="Exit" />
              </div>
              <span className={Styles.modalTitleText}>Confirm Exit</span>
            </div>
          }
          onClose={() => {
            cancelNavigation();
            setIsModalOpen(false);
          }}
          footer={
            <div className={Styles.modalFooter}>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  cancelNavigation();
                }}
                className={Styles.modalFooterStageButton}
              >
                Stay On Page
              </button>
              <button
                onClick={() => {
                  navigate("/dashboard/crm");
                  confirmNavigation();
                }}
                className={Styles.modalFooterLeaveButton}
              >
                Leave Page
              </button>
            </div>
          }
        >
          <div className={Styles.modalContent}>
            You have unsaved changes to your campaign configuration. Are you sure you want to leave? Your progress will
            be lost.
          </div>
        </ModalWrapper>
      )}
      {showSuccessModal && (
        <div className={Styles.successModalOverlay}>
          <div className={Styles.successModal}>
            <div className={Styles.successModalContent}>
              <div className={Styles.successModalText}>
                <p>Generating your prospect list now..</p>
              </div>
              <div className={Styles.progressBarWrapper}>
                <div className={Styles.progressBarContainer}>
                  <div className={Styles.progressBar} style={{ width: `${progress}%` }}></div>
                </div>
                <div className={Styles.progressBarText}>{progress}%</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
