import React, { useState } from "react";
import { List, Mail, Phone, MessageCircle, CheckCircle, Blocks } from "lucide-react";
import { createPortal } from "react-dom";
import ModalWrapper from "@app/components/Modal";
import Styles from "./index.module.scss";

export interface BlockDefinition {
  id: string;
  name: string;
  description: string;
  channel: string;
}

interface ActionSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  templateName: string;
  onSelectAction: (action: string, channel: string) => void;
  onSelectBlock?: (block: BlockDefinition) => void;
}

const ActionSelectionModal: React.FC<ActionSelectionModalProps> = ({
  isOpen,
  onClose,
  templateName,
  onSelectAction,
  onSelectBlock,
}) => {
  const [activeChannel, setActiveChannel] = useState("All");

  const handleChannelClick = (channel: string) => {
    setActiveChannel(channel);
  };

  const handleActionClick = (action: string, channel: string) => {
    onSelectAction(action, channel);
  };

  const handleDripConditionClick = (condition: string, channel: string) => {
    // Drip conditions are handled directly without template selection
    onSelectAction(condition, channel);
    onClose();
  };

  const handleBlockClick = (block: BlockDefinition) => {
    if (onSelectBlock) {
      onSelectBlock(block);
      // Don't call onClose() here - the parent's onSelectBlock handler
      // already closes the modal and we don't want to clear templateName
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  // Actions list - only actions, no drip conditions
  const getActionsForChannel = (channel: string) => {
    const endAction = { action: "End", channel: "NONE", icon: CheckCircle, type: "Auto" };

    if (channel === "All") {
      return [
        { action: "Auto email", channel: "Email", icon: Mail, type: "Auto" },
        { action: "Email task", channel: "Email", icon: Mail, type: "Manual" },
        { action: "Call", channel: "Call", icon: Phone, type: "Manual" },
        { action: "View profile", channel: "LinkedIn", icon: null, type: "Auto" },
        { action: "Send connection request", channel: "LinkedIn", icon: null, type: "Auto" },
        { action: "Send message", channel: "LinkedIn", icon: null, type: "Auto" },
        { action: "Send InMail message", channel: "LinkedIn", icon: null, type: "Auto" },
        endAction,
      ];
    } else if (channel === "Email") {
      return [
        { action: "Auto email", channel: "Email", icon: Mail, type: "Auto" },
        { action: "Email task", channel: "Email", icon: Mail, type: "Manual" },
        endAction,
      ];
    } else if (channel === "Call") {
      return [{ action: "Call", channel: "Call", icon: Phone, type: "Manual" }, endAction];
    } else if (channel === "LinkedIn") {
      return [
        { action: "View profile", channel: "LinkedIn", icon: null, type: "Auto" },
        { action: "Send connection request", channel: "LinkedIn", icon: null, type: "Auto" },
        { action: "Send message", channel: "LinkedIn", icon: null, type: "Auto" },
        { action: "Send InMail message", channel: "LinkedIn", icon: null, type: "Auto" },
        endAction,
      ];
    }
    return [];
  };

  const actions = getActionsForChannel(activeChannel);

  // Drip Conditions list
  const getDripConditionsForChannel = (channel: string) => {
    if (channel === "All") {
      return [
        // Email conditions
        { condition: "Email opened", channel: "Email", icon: Mail, description: "Email opened by prospect?" },
        { condition: "Email clicked", channel: "Email", icon: Mail, description: "Email clicked by prospect?" },
        {
          condition: "Email replied",
          channel: "Email",
          icon: MessageCircle,
          description: "Email replied by prospect?",
        },
        { condition: "Email bounced", channel: "Email", icon: Mail, description: "Email bounced to prospect?" },
        // LinkedIn conditions
        {
          condition: "Connected on LinkedIn",
          channel: "LinkedIn",
          icon: null,
          description: "Is connected with prospect on LinkedIn?",
        },
        {
          condition: "Connection accepted",
          channel: "LinkedIn",
          icon: null,
          description: "Connection request accepted by prospect?",
        },
        {
          condition: "LinkedIn replied",
          channel: "LinkedIn",
          icon: null,
          description: "LinkedIn message replied by prospect?",
        },
        {
          condition: "Has LinkedIn",
          channel: "LinkedIn",
          icon: null,
          description: "Prospect has LinkedIn profile?",
        },
        {
          condition: "Profile viewed",
          channel: "LinkedIn",
          icon: null,
          description: "LinkedIn profile viewed by prospect?",
        },
      ];
    } else if (channel === "Email") {
      return [
        { condition: "Email opened", channel: "Email", icon: Mail, description: "Email opened by prospect?" },
        { condition: "Email clicked", channel: "Email", icon: Mail, description: "Email clicked by prospect?" },
        {
          condition: "Email replied",
          channel: "Email",
          icon: MessageCircle,
          description: "Email replied by prospect?",
        },
        { condition: "Email bounced", channel: "Email", icon: Mail, description: "Email bounced to prospect?" },
      ];
    } else if (channel === "LinkedIn") {
      return [
        {
          condition: "Connected on LinkedIn",
          channel: "LinkedIn",
          icon: null,
          description: "Is connected with prospect on LinkedIn?",
        },
        {
          condition: "Connection accepted",
          channel: "LinkedIn",
          icon: null,
          description: "Connection request accepted by prospect?",
        },
        {
          condition: "LinkedIn replied",
          channel: "LinkedIn",
          icon: null,
          description: "LinkedIn message replied by prospect?",
        },
        {
          condition: "Has LinkedIn",
          channel: "LinkedIn",
          icon: null,
          description: "Prospect has LinkedIn profile?",
        },
        {
          condition: "Profile viewed",
          channel: "LinkedIn",
          icon: null,
          description: "LinkedIn profile viewed by prospect?",
        },
      ];
    }
    return [];
  };

  const dripConditions = getDripConditionsForChannel(activeChannel);

  // Blocks list - pre-built multi-node workflows
  const getBlocksForChannel = (channel: string): BlockDefinition[] => {
    if (channel === "All" || channel === "LinkedIn") {
      return [
        {
          id: "linkedin-send-message",
          name: "Send Message on LinkedIn",
          description: "Auto-connect and send message with fallback to connection request",
          channel: "LinkedIn",
        },
      ];
    }
    return [];
  };

  const blocks = getBlocksForChannel(activeChannel);

  const getLinkedInIcon = () => (
    <svg className={Styles.linkedInIcon} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );

  return createPortal(
    <div className={Styles.modalOverlay} onClick={handleOverlayClick}>
      <ModalWrapper title={`Add Step - ${templateName}`} onClose={onClose} className={Styles.modalContent}>
        <div className={Styles.modalBody}>
          {/* Channel Selection Bar */}
          <div className={Styles.channelSelection}>
            <button
              className={`${Styles.channelButton} ${activeChannel === "All" ? Styles.active : ""}`}
              onClick={() => handleChannelClick("All")}
              type="button"
            >
              <List size={16} />
              All
            </button>
            <button
              className={`${Styles.channelButton} ${activeChannel === "Email" ? Styles.active : ""}`}
              onClick={() => handleChannelClick("Email")}
              type="button"
            >
              <Mail size={16} />
              Email
            </button>
            <button
              className={`${Styles.channelButton} ${activeChannel === "Call" ? Styles.active : ""}`}
              onClick={() => handleChannelClick("Call")}
              type="button"
            >
              <Phone size={16} />
              Call
            </button>
            <button
              className={`${Styles.channelButton} ${activeChannel === "LinkedIn" ? Styles.active : ""}`}
              onClick={() => handleChannelClick("LinkedIn")}
              type="button"
            >
              {getLinkedInIcon()}
              LinkedIn
            </button>
          </div>

          {/* Actions and Conditions in two columns */}
          <div className={Styles.mainRows}>
            <div className={Styles.actionsSection}>
              <h3 className={Styles.sectionTitle}>Actions</h3>
              <div className={Styles.actionsList}>
                {actions.length === 0 ? (
                  <div className={Styles.emptyState}>No actions available for this channel</div>
                ) : (
                  actions.map((item, index) => {
                    const IconComponent = item.icon;
                    return (
                      <div
                        key={index}
                        className={Styles.actionItem}
                        onClick={() => handleActionClick(item.action, item.channel)}
                      >
                        <div className={Styles.actionContent}>
                          <div className={Styles.actionIcon}>
                            {IconComponent ? (
                              <IconComponent size={20} className={Styles.icon} />
                            ) : item.channel === "LinkedIn" ? (
                              getLinkedInIcon()
                            ) : null}
                          </div>
                          <div className={Styles.actionInfo}>
                            <div className={Styles.actionName}>{item.action === "End" ? "Completed" : item.action}</div>
                            <div className={Styles.actionDescription}>
                              {item.action === "End"
                                ? "End the sequence"
                                : item.channel === "Email" && item.action === "Auto email"
                                  ? "Send email automatically"
                                  : item.channel === "Email" && item.action === "Email task"
                                    ? "Send email manually"
                                    : item.channel === "Call"
                                      ? "Create task"
                                      : item.channel === "NONE"
                                        ? "Complete the sequence"
                                        : `on ${item.channel}`}
                            </div>
                          </div>
                        </div>
                        <span className={`${Styles.actionBadge} ${item.type === "Auto" ? Styles.auto : Styles.manual}`}>
                          {item.type}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className={Styles.dripConditionsSection}>
              <h3 className={Styles.sectionTitle}>Conditions</h3>
              <div className={Styles.dripConditionsList}>
                {dripConditions.length === 0 ? (
                  <div className={Styles.emptyState}>No conditions available for this channel</div>
                ) : (
                  dripConditions.map((item, index) => {
                    const IconComponent = item.icon;
                    return (
                      <div
                        key={index}
                        className={Styles.dripConditionItem}
                        onClick={() => handleDripConditionClick(item.condition, item.channel)}
                      >
                        <div className={Styles.dripConditionContent}>
                          <div className={Styles.dripConditionIcon}>
                            {IconComponent ? (
                              <IconComponent size={20} className={Styles.icon} />
                            ) : (
                              <div className={Styles.linkedInIconWrapper}>{getLinkedInIcon()}</div>
                            )}
                          </div>
                          <div className={Styles.dripConditionInfo}>
                            <div className={Styles.dripConditionName}>{item.condition}</div>
                            {item.description ? (
                              <div className={Styles.dripConditionDescription}>{item.description}</div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Pre-made blocks at bottom */}
          {blocks.length > 0 && (
            <div className={Styles.blocksSection}>
              <h3 className={Styles.sectionTitle}>Pre-made blocks</h3>
              <div className={Styles.blocksList}>
                {blocks.map((block) => (
                  <div key={block.id} className={Styles.blockItem} onClick={() => handleBlockClick(block)}>
                    <div className={Styles.blockContent}>
                      <div className={Styles.blockIcon}>
                        {block.channel === "LinkedIn" ? (
                          getLinkedInIcon()
                        ) : (
                          <Blocks size={20} className={Styles.icon} />
                        )}
                      </div>
                      <div className={Styles.blockInfo}>
                        <div className={Styles.blockName}>{block.name}</div>
                        {block.description ? <div className={Styles.blockDescription}>{block.description}</div> : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ModalWrapper>
    </div>,
    document.body
  );
};

export default ActionSelectionModal;
