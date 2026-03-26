import React, { useEffect, useState } from "react";
import ModalWrapper from "@components/Modal";
import { useUpdateUserSubscriptionMutation } from "@services/api";
import LoadingIcons from "react-loading-icons";
import { Database, Users, FileText, Lock, Eye, MailX, X, Pencil } from "lucide-react";
import SlackIcon from "@assets/icons/new/slack.svg";
import ReceptoLogo from "@assets/icons/new/recepto-logo.svg";
import WhatsappIcon from "@assets/icons/new/whatsapp.svg";
import HubSpotIcon from "@assets/icons/new/hubspot.svg";
import Styles from "./index.module.scss";

export type SourceWarningModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onAgree: () => void;
  sourceName: "WhatsApp" | "Slack" | "HubSpot";
};

const SourceWarningModal: React.FC<SourceWarningModalProps> = ({ isOpen, onClose, onAgree, sourceName }) => {
  const [updateUser, { isLoading: isUpdating, isSuccess: isUpdateSuccess }] = useUpdateUserSubscriptionMutation();
  const [isConsentChecked, setIsConsentChecked] = useState(false);

  useEffect(() => {
    if (isUpdateSuccess) {
      onAgree();
      onClose();
    }
  }, [isUpdateSuccess, onAgree, onClose]);

  if (!isOpen) return null;

  const handleAgree = async () => {
    if (!isConsentChecked) return;
    if (!sourceName) {
      console.error("sourceName is missing, cannot proceed");
      return;
    }

    try {
      // Store warning acknowledgment in backend for WhatsApp and Slack
      // HubSpot doesn't require backend acknowledgment tracking
      if (sourceName !== "HubSpot") {
        const fieldName = sourceName === "WhatsApp" ? "whatsapp_warning_acknowledged" : "slack_warning_acknowledged";
        await updateUser({
          [fieldName]: true,
        }).unwrap();
        // onAgree() and onClose() will be called by useEffect when isUpdateSuccess becomes true
      } else {
        // HubSpot: proceed directly without backend update
        onAgree();
        onClose();
      }
    } catch (error) {
      console.error("Failed to update warning acknowledgment:", error);
      // Still proceed with navigation even if update fails
      onAgree();
      onClose();
    }
  };

  const isHubSpot = sourceName === "HubSpot";

  // Get source-specific content
  const getSourceContent = () => {
    if (isHubSpot) {
      return {
        title: "Connect HubSpot",
        subtitle:
          "Connect your HubSpot account to automatically sync your exclusion lists and keep your contacts safe.",
        dataAccess: {
          title: "WHAT WE ACCESS",
          items: [
            {
              icon: Users,
              title: "Your Contact Lists",
              description: "We check which contacts you've marked as 'Do Not Contact' so we don't reach out to them.",
            },
            {
              icon: FileText,
              title: "Basic Contact Info",
              description: "We only see email addresses and names to avoid creating duplicate contacts in our system.",
            },
          ],
        },
        privacySafety: {
          title: "YOUR DATA IS SAFE",
          items: [
            {
              icon: Pencil,
              title: "We Can Only Write",
              description: "We can write to your HubSpot account, but we cannot read anything in your HubSpot account.",
            },
            {
              icon: Eye,
              title: "We Won't Read Anything",
              description: "We will never read anything in your HubSpot account.",
            },
            {
              icon: Lock,
              title: "Fully Encrypted",
              description: "All data is protected with industry-standard encryption when it's sent and stored.",
            },
          ],
        },
        consentText: (
          <>
            I understand that Recepto will have <strong>read-only access</strong> to my HubSpot data to sync exclusion
            lists. I've read and agree to the{" "}
            <a
              href="https://recepto.ai/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className={Styles.sourceWarningModalPrivacyLink}
            >
              <strong>Privacy Policy</strong>
            </a>
            .
          </>
        ),
      };
    } else {
      // Slack or WhatsApp
      return {
        title: `Connect ${sourceName}`,
        subtitle: `Connect your ${sourceName} account to find potential leads from public channels and conversations.`,
        dataAccess: {
          title: "WHAT WE ACCESS",
          items: [
            {
              icon: Users,
              title: "Public Channels Only",
              description: `We only look at public ${sourceName} channels and groups to find people who might be interested in your services.`,
            },
            {
              icon: FileText,
              title: "Public Messages",
              description:
                "We read public messages to find contact information and understand what people are looking for.",
            },
          ],
        },
        privacySafety: {
          title: "YOUR DATA IS SAFE",
          items: [
            {
              icon: Eye,
              title: "We Can Only Read",
              description: `We can view public messages, but we cannot send, edit, or delete anything in your ${sourceName} channels.`,
            },
            {
              icon: MailX,
              title: "We Won't Message Anyone",
              description: "We will never send direct messages or contact anyone through the platform.",
            },
            {
              icon: Lock,
              title: "Fully Encrypted",
              description: "All data is protected with industry-standard encryption when it's sent and stored.",
            },
          ],
        },
        consentText: (
          <>
            I understand that Recepto will have <strong>read-only access</strong> to my {sourceName} public channels to
            find leads. I've read and agree to the{" "}
            <a
              href="https://recepto.ai/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className={Styles.sourceWarningModalPrivacyLink}
            >
              <strong>Privacy Policy</strong>
            </a>
            .
          </>
        ),
      };
    }
  };

  const content = getSourceContent();
  const SourceIcon = sourceName === "WhatsApp" ? WhatsappIcon : sourceName === "Slack" ? SlackIcon : HubSpotIcon;

  return (
    <ModalWrapper
      title={
        <div className={Styles.sourceWarningModalHeader}>
          <div className={Styles.sourceWarningModalHeaderTop}>
            <div className={Styles.sourceWarningModalStepIndicator}>
              <div className={Styles.sourceWarningModalStepIndicatorWrapper}>
                <div className={Styles.sourceWarningModalStepIconBox}>
                  <img src={SourceIcon} alt={`${sourceName} Icon`} className={Styles.sourceWarningModalLogoImage} />
                </div>
                <div className={Styles.sourceWarningModalStepDots}>
                  <div className={Styles.sourceWarningModalStepDot}></div>
                  <div className={Styles.sourceWarningModalStepDot}></div>
                  <div className={Styles.sourceWarningModalStepDot}></div>
                  <div
                    className={[Styles.sourceWarningModalStepDot, Styles.sourceWarningModalStepDotActive].join(" ")}
                  ></div>
                </div>
                <div className={Styles.sourceWarningModalStepIconBox}>
                  <img src={ReceptoLogo} alt="Recepto Logo" className={Styles.sourceWarningModalLogoImage} />
                </div>
              </div>
              <button className={Styles.sourceWarningModalCloseButton} onClick={onClose} aria-label="Close modal">
                <X size={20} />
              </button>
            </div>
          </div>
          <div className={Styles.sourceWarningModalHeaderContent}>
            <h2 className={Styles.sourceWarningModalTitle}>{content.title}</h2>
            <p className={Styles.sourceWarningModalSubtitle}>{content.subtitle}</p>
          </div>
        </div>
      }
      showCloseX={false}
      className={Styles.sourceWarningModalWrapper}
    >
      <div className={Styles.sourceWarningModalContent}>
        {/* Two Column Layout */}
        <div className={Styles.sourceWarningModalLine}></div>
        <div className={Styles.sourceWarningModalTwoColumn}>
          {/* DATA WE ACCESS Section */}
          <div className={Styles.sourceWarningModalSection}>
            <div className={Styles.sourceWarningModalSectionHeader}>
              <Database className={Styles.sourceWarningModalSectionIcon} />
              <h3 className={Styles.sourceWarningModalSectionTitle}>{content.dataAccess.title}</h3>
            </div>
            <div className={Styles.sourceWarningModalSectionItems}>
              {content.dataAccess.items.map((item, index) => (
                <div key={index} className={Styles.sourceWarningModalSectionItem}>
                  <div className={Styles.sourceWarningModalSectionItemIconWrapper}>
                    <item.icon className={Styles.sourceWarningModalSectionItemIcon} />
                  </div>
                  <div className={Styles.sourceWarningModalSectionItemContent}>
                    <h4 className={Styles.sourceWarningModalSectionItemTitle}>{item.title}</h4>
                    <p className={Styles.sourceWarningModalSectionItemDescription}>{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* PRIVACY & SAFETY Section */}
          <div className={Styles.sourceWarningModalSection}>
            <div className={Styles.sourceWarningModalSectionHeader}>
              <Lock className={Styles.sourceWarningModalSectionIcon} />
              <h3 className={Styles.sourceWarningModalSectionTitle}>{content.privacySafety.title}</h3>
            </div>
            <div className={Styles.sourceWarningModalSectionItems}>
              {content.privacySafety.items.map((item, index) => (
                <div key={index} className={Styles.sourceWarningModalSectionItem}>
                  <div className={Styles.sourceWarningModalSectionItemIconWrapper}>
                    <item.icon className={Styles.sourceWarningModalSectionItemIcon} />
                  </div>
                  <div className={Styles.sourceWarningModalSectionItemContent}>
                    <h4 className={Styles.sourceWarningModalSectionItemTitle}>{item.title}</h4>
                    <p className={Styles.sourceWarningModalSectionItemDescription}>{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={Styles.sourceWarningModalLine}></div>
        {/* Consent Checkbox */}
        <div className={Styles.sourceWarningModalConsent}>
          <label className={Styles.sourceWarningModalConsentLabel}>
            <input
              type="checkbox"
              checked={isConsentChecked}
              onChange={(e) => setIsConsentChecked(e.target.checked)}
              className={Styles.sourceWarningModalConsentCheckbox}
            />
            <span className={Styles.sourceWarningModalConsentText}>{content.consentText}</span>
          </label>
        </div>

        {/* Actions */}
        <div className={Styles.sourceWarningModalActions}>
          <button className={Styles.sourceWarningModalCancelButton} onClick={onClose} disabled={isUpdating}>
            Cancel
          </button>
          <button
            className={Styles.sourceWarningModalAgreeButton}
            onClick={handleAgree}
            disabled={isUpdating || !isConsentChecked}
          >
            {isUpdating ? (
              <>
                <LoadingIcons.TailSpin
                  className={Styles.sourceWarningModalAgreeButtonLoader}
                  stroke="#ffffff"
                  strokeWidth={3}
                  width={20}
                  height={20}
                />
                <span>Processing...</span>
              </>
            ) : (
              <>
                Agree & Connect <span className={Styles.sourceWarningModalAgreeButtonArrow}>→</span>
              </>
            )}
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default SourceWarningModal;
