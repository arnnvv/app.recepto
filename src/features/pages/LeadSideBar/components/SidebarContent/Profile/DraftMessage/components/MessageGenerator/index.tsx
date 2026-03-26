import React, { useState, useEffect, useMemo } from "react";
import Styles from "./index.module.scss";
import toast from "react-hot-toast";
import CloseIcon from "@assets/icons/leadsidebar/close.svg";
import { Link } from "react-router-dom";
import { Sparkles, Send, Copy, Check, ExternalLink, Info, AlertCircle, MessageCircle, Loader2 } from "lucide-react";
import FromSenderSelector from "../FromSenderSelector";
import { useSendProspectOutreachMutation, useUpdateSalesLeadMutation } from "@app/services/api/backend/leads";
import { useFetchOutreachConfigsQuery } from "@app/services/api/backend";
import { SalesLeadStatusEnum } from "@utils/constants";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useAppSelector } from "@app/store";
import { useLinkedInDraftConfigs, REGULAR_MESSAGE_LIMIT } from "@app/hooks/use-linkedin-draft-configs";
import { useEmailDraftConfigs } from "@app/hooks/use-email-draft-configs";
import { extractLinkedInUsername } from "@utils/data-utils/leads";
import Avatar from "@components/Avatar";
import AiOrbLottie from "@app/components/AiOrbLottie";

const DRAFT_TONE_OPTIONS = [
  { id: "casual", label: "Casual" },
  { id: "concise", label: "Concise" },
  { id: "less_salesy", label: "Less Salesy" },
] as const;

interface MessageGeneratorProps {
  leadId: string | null;
  isGenerating: boolean;
  generatedMessage: string | null;
  selectedContact: string | null;
  selectedMethod: {
    id: string;
    value: string;
  } | null;
  onGenerateMessage: (tone?: string) => void;
  onCopyMessage: (text: string) => void;
  onClose: () => void;
  selectedOutreachConfigId?: string | null;
  onOutreachConfigChange?: (outreachConfigId: string) => void;
  onMessageChange?: (message: string) => void;
  contactProfile?: {
    name: string;
    designation: string;
    photoUrl?: string;
  } | null;
  /** Called when send succeeds and there is a next contact; parent switches contact and prefills message. */
  onSendSuccess?: (messageText: string, method: "email" | "linkedin") => void;
  /** When true and send succeeds, we call onSendSuccess instead of showing success screen and closing. */
  hasNextContact?: boolean;
  /** When set, lead is in a play (play name); sending will remove them. Shown as warning and confirm before send. */
  runningSequenceName?: string | null;
}

const MessageGenerator: React.FC<MessageGeneratorProps> = ({
  leadId,
  isGenerating,
  generatedMessage,
  selectedContact,
  selectedMethod,
  onGenerateMessage,
  onCopyMessage,
  onClose,
  selectedOutreachConfigId = null,
  onOutreachConfigChange,
  onMessageChange,
  contactProfile,
  onSendSuccess,
  hasNextContact = false,
  runningSequenceName = null,
}) => {
  const [copied, setCopied] = useState(false);
  const [generatingProgress, setGeneratingProgress] = useState(0);
  const [showGeneratingComplete, setShowGeneratingComplete] = useState(false);
  const [loadingText, setLoadingText] = useState("Analyzing profile...");
  const [showSentSuccess, setShowSentSuccess] = useState(false);
  const [showProfileValidationError, setShowProfileValidationError] = useState(false);
  const [sequenceRemovalAcknowledged, setSequenceRemovalAcknowledged] = useState(false);
  const generatingTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const autoCloseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasHandledSuccessRef = React.useRef(false);
  const activeCompany = useAppSelector(selectActiveCompany);
  const isLinkedIn = selectedMethod?.id === "linkedin";
  const isEmail = selectedMethod?.id === "email";
  const { data: outreachProfiles = [], isLoading: isOutreachConfigsLoading } = useFetchOutreachConfigsQuery(
    { companyId: activeCompany?.id },
    { skip: !activeCompany?.id || (selectedMethod?.id !== "linkedin" && selectedMethod?.id !== "email") }
  );
  const prospectFirstName = contactProfile?.name?.trim().split(/\s+/)[0] ?? "";
  const prospectLinkedInUsername = useMemo(() => {
    if (selectedMethod?.id !== "linkedin" || !selectedMethod?.value) return null;
    return extractLinkedInUsername(selectedMethod.value);
  }, [selectedMethod?.id, selectedMethod?.value]);
  const emailConfigIdsToFetch = useMemo(
    () => (isEmail && selectedOutreachConfigId ? [selectedOutreachConfigId] : []),
    [isEmail, selectedOutreachConfigId]
  );
  const {
    emailsByConfigId,
    platformConnectedByConfigId: emailPlatformConnectedByConfigId,
    isLoading: isEmailConfigLoading,
  } = useEmailDraftConfigs(emailConfigIdsToFetch);
  const [emailSubject, setEmailSubject] = useState("");
  const [selectedFromEmail, setSelectedFromEmail] = useState<string | null>(null);
  const shouldFetchConnection =
    selectedMethod?.id === "linkedin" && Boolean(prospectLinkedInUsername) && Boolean(selectedOutreachConfigId);
  const {
    connectionStatusByConfigId,
    connectionCheckFailedByConfigId,
    premiumStatusByConfigId,
    platformConnectedByConfigId,
    connectionNoteLimitByConfigId,
    isLoading: isConnectionLoading,
    connectionCheckFailed,
  } = useLinkedInDraftConfigs(
    selectedMethod?.id === "linkedin" && outreachProfiles.length > 0 ? outreachProfiles.map((p) => p.id) : [],
    prospectFirstName,
    prospectLinkedInUsername
  );
  const [sendProspectOutreach, { isLoading: isSending, isSuccess: isOutreachSuccess, isError: isOutreachError }] =
    useSendProspectOutreachMutation();
  const [updateSalesLead] = useUpdateSalesLeadMutation();
  const canGenerate = Boolean(selectedContact && selectedMethod);
  const messageText = generatedMessage ?? "";
  const hasMessage = messageText.trim().length > 0;
  const isConnected = selectedOutreachConfigId ? connectionStatusByConfigId[selectedOutreachConfigId] === true : false;
  const characterLimit = useMemo(() => {
    if (!selectedOutreachConfigId) return REGULAR_MESSAGE_LIMIT;
    if (isConnected) return REGULAR_MESSAGE_LIMIT;
    return connectionNoteLimitByConfigId[selectedOutreachConfigId] ?? 200;
  }, [selectedOutreachConfigId, isConnected, connectionNoteLimitByConfigId]);
  const currentLength = messageText.length;
  const isOverLimit = currentLength > characterLimit;
  const limitErrorMessage = useMemo(() => {
    if (!isOverLimit) return null;
    if (isConnected) {
      return "Message exceeds the 8,000-character limit for direct messages.";
    }
    return `Message exceeds the ${characterLimit}-character limit for connection notes. Shorten your message or use a connected profile.`;
  }, [isOverLimit, isConnected, characterLimit]);
  const charCountClassName = isOverLimit
    ? [Styles.messageGeneratorCharCount, Styles.messageGeneratorCharCountOver].join(" ")
    : Styles.messageGeneratorCharCount;
  const canSendLinkedIn =
    isLinkedIn &&
    leadId &&
    selectedContact &&
    hasMessage &&
    selectedOutreachConfigId &&
    onOutreachConfigChange &&
    !isSending &&
    !isOverLimit &&
    (!shouldFetchConnection || !isConnectionLoading) &&
    (!runningSequenceName || sequenceRemovalAcknowledged);

  const resolvedFromEmail = useMemo(() => {
    if (!selectedOutreachConfigId || !emailsByConfigId[selectedOutreachConfigId]?.length) return null;
    const list = emailsByConfigId[selectedOutreachConfigId];
    if (selectedFromEmail && list.includes(selectedFromEmail)) return selectedFromEmail;
    return list[0] ?? null;
  }, [selectedOutreachConfigId, emailsByConfigId, selectedFromEmail]);

  useEffect(() => {
    if (!isEmail) {
      setShowProfileValidationError(false);
      return;
    }
    if (selectedOutreachConfigId && resolvedFromEmail) {
      setShowProfileValidationError(false);
    }
  }, [isEmail, selectedOutreachConfigId, resolvedFromEmail]);

  useEffect(() => {
    if (isEmail && selectedOutreachConfigId && emailsByConfigId[selectedOutreachConfigId]?.length) {
      const first = emailsByConfigId[selectedOutreachConfigId][0];
      setSelectedFromEmail((prev) =>
        prev && emailsByConfigId[selectedOutreachConfigId].includes(prev) ? prev : first
      );
    }
  }, [isEmail, selectedOutreachConfigId, emailsByConfigId]);

  const canSendEmail =
    isEmail &&
    leadId &&
    selectedContact &&
    selectedOutreachConfigId &&
    resolvedFromEmail &&
    messageText.trim().length > 0 &&
    !isSending &&
    (!isEmailConfigLoading || emailsByConfigId != null) &&
    (!runningSequenceName || sequenceRemovalAcknowledged);
  const canClickEmailSendButton =
    isEmail &&
    leadId &&
    selectedContact &&
    messageText.trim().length > 0 &&
    !!selectedMethod?.value &&
    !isSending &&
    (!runningSequenceName || sequenceRemovalAcknowledged);

  useEffect(() => {
    if (isGenerating) {
      setGeneratingProgress(0);
      setShowGeneratingComplete(false);
      setLoadingText("Analyzing profile..."); // Reset text
      const start = Date.now();
      const durationMs = 15000;
      const maxProgress = 90;

      generatingTimerRef.current = setInterval(() => {
        const elapsed = Date.now() - start;
        const progress = Math.min(maxProgress, (elapsed / durationMs) * maxProgress);
        setGeneratingProgress(progress);
      }, 100);

      // Cycle through loading texts
      const messages = [
        "Analyzing buying intent...",
        "Identifying key insights...",
        "Matching communication style...",
        "Drafting personalized message...",
        "Polishing content...",
      ];
      let msgIndex = 0;
      const textInterval = setInterval(() => {
        msgIndex = (msgIndex + 1) % messages.length;
        setLoadingText(messages[msgIndex]);
      }, 3000);

      return () => {
        if (generatingTimerRef.current) {
          clearInterval(generatingTimerRef.current);
          generatingTimerRef.current = null;
        }
        clearInterval(textInterval);
      };
    }
    setGeneratingProgress(100);
    setShowGeneratingComplete(true);
    setLoadingText("Finalizing...");

    if (generatingTimerRef.current) {
      clearInterval(generatingTimerRef.current);
      generatingTimerRef.current = null;
    }
    const t = setTimeout(() => setShowGeneratingComplete(false), 400);
    return () => clearTimeout(t);
  }, [isGenerating]);

  useEffect(() => {
    if (!isOutreachSuccess) {
      hasHandledSuccessRef.current = false;
      return;
    }
    if (hasHandledSuccessRef.current) return;
    hasHandledSuccessRef.current = true;

    if (leadId) {
      updateSalesLead({ id: leadId, status: SalesLeadStatusEnum.MEETING_BOOKED });
    }

    if (hasNextContact && onSendSuccess) {
      const method = isEmail ? "email" : "linkedin";
      onSendSuccess(messageText, method);
      toast.success("Sent. Switching to next contact.");
      return;
    }

    setShowSentSuccess(true);
    toast.success("Sent successfully.");
    autoCloseTimerRef.current = setTimeout(() => {
      onClose();
    }, 2500);
    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
        autoCloseTimerRef.current = null;
      }
    };
  }, [isOutreachSuccess, onClose, hasNextContact, onSendSuccess, messageText, isEmail, leadId, updateSalesLead]);

  useEffect(() => {
    if (isOutreachError) {
      toast.error("Failed to send. Please try again.");
    }
  }, [isOutreachError]);

  const getContactText = (methodId: string) => {
    switch (methodId) {
      case "email":
        return "Email";
      case "whatsapp":
        return "WhatsApp";
      case "linkedin":
        return "LinkedIn";
      case "X":
        return "X";
      case "slack":
        return "Slack";
      default:
        return "Copy";
    }
  };

  const getLinkedInOpenUrl = (): string => {
    if (!selectedMethod?.value) return "https://www.linkedin.com";
    const value = selectedMethod.value;
    if (value.startsWith("http://") || value.startsWith("https://")) {
      return value;
    }
    const username = extractLinkedInUsername(value);
    return username ? `https://www.linkedin.com/in/${username}` : "https://www.linkedin.com";
  };

  const doSendLinkedIn = () => {
    if (!canSendLinkedIn || !leadId || !selectedContact || !selectedOutreachConfigId || !selectedMethod?.value) return;
    hasHandledSuccessRef.current = false;
    const recipientUsername = extractLinkedInUsername(selectedMethod.value);
    if (!recipientUsername) return;
    const trimmed = messageText.trim();
    if (isConnected) {
      sendProspectOutreach({
        leadId,
        operation_type: "linkedin_message",
        persona_id: selectedContact,
        outreach_config_id: selectedOutreachConfigId,
        recipient_linkedin_username: recipientUsername,
        message_text: trimmed,
      });
    } else {
      sendProspectOutreach({
        leadId,
        operation_type: "linkedin_connection_request",
        persona_id: selectedContact,
        outreach_config_id: selectedOutreachConfigId,
        recipient_linkedin_username: recipientUsername,
        invite_message: trimmed,
      });
    }
  };

  const handleSendLinkedIn = () => {
    if (!canSendLinkedIn || !leadId || !selectedContact || !selectedOutreachConfigId || !selectedMethod?.value) return;
    doSendLinkedIn();
  };

  const handleCopyAndOpenLinkedIn = () => {
    if (!messageText) return;
    onCopyMessage(messageText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
    window.open(getLinkedInOpenUrl(), "_blank", "noopener,noreferrer");
  };

  const getMailtoUrl = (): string => {
    if (!selectedMethod?.value) return "mailto:";
    const to = encodeURIComponent(selectedMethod.value);
    const subj = encodeURIComponent(emailSubject.trim());
    const body = encodeURIComponent(messageText.trim());
    const params = [subj ? `subject=${subj}` : "", body ? `body=${body}` : ""].filter(Boolean).join("&");
    return params ? `mailto:${to}?${params}` : `mailto:${to}`;
  };

  const doSendEmail = () => {
    if (
      !canSendEmail ||
      !leadId ||
      !selectedContact ||
      !selectedOutreachConfigId ||
      !resolvedFromEmail ||
      !selectedMethod?.value
    )
      return;
    hasHandledSuccessRef.current = false;
    sendProspectOutreach({
      leadId,
      operation_type: "email_send",
      persona_id: selectedContact,
      outreach_config_id: selectedOutreachConfigId,
      to_email: selectedMethod.value,
      from_email: resolvedFromEmail,
      subject: emailSubject.trim(),
      body: messageText.trim(),
    });
  };

  const handleSendEmail = () => {
    if (!leadId || !selectedContact || !selectedMethod?.value) return;
    if (messageText.trim().length === 0) return;

    if (!selectedOutreachConfigId || !resolvedFromEmail) {
      setShowProfileValidationError(true);
      return;
    }
    if (!canSendEmail) return;
    doSendEmail();
  };

  const handleOpenEmail = () => {
    window.open(getMailtoUrl(), "_blank", "noopener,noreferrer");
  };

  const showLoader = isGenerating || showGeneratingComplete;

  const barProgress = isGenerating && !showGeneratingComplete && generatingProgress >= 99 ? 0 : generatingProgress;

  const renderGeneratingLoader = () => (
    <div className={Styles.messageGeneratorAiLoader}>
      <div className={Styles.messageGeneratorAiOrbContainer}>
        <AiOrbLottie size={80} />
      </div>
      <div className={Styles.messageGeneratorAiLoadingText}>{loadingText}</div>
      <div className={Styles.messageGeneratorAiLoadingSubtext}>This may take a few seconds</div>
      <div className={Styles.messageGeneratorAiProgressBar}>
        <div className={Styles.messageGeneratorAiProgressBarFill} style={{ width: `${barProgress}%` }} />
      </div>
    </div>
  );

  const renderContent = () => {
    if (!selectedMethod) {
      return (
        <div className={Styles.messageGeneratorPlaceholderEmpty}>
          <MessageCircle size={48} className={Styles.messageGeneratorPlaceholderEmptyIcon} strokeWidth={1.25} />
          <h3 className={Styles.messageGeneratorPlaceholderEmptyTitle}>Select an outreach method</h3>
          <p className={Styles.messageGeneratorPlaceholderEmptySubtitle}>
            Choose Email or LinkedIn in the left panel to start drafting a message.
          </p>
        </div>
      );
    }

    if (isLinkedIn) {
      if (showLoader) {
        return <div className={Styles.messageGeneratorLinkedInContent}>{renderGeneratingLoader()}</div>;
      }
      if (!hasMessage && !isGenerating) {
        return (
          <div className={Styles.messageGeneratorLinkedInContent}>
            {contactProfile && (
              <div className={Styles.messageGeneratorProfileHeader}>
                <div className={Styles.messageGeneratorProfileAvatarContainer}>
                  <Avatar
                    name={contactProfile.name}
                    src={contactProfile.photoUrl}
                    size="lg"
                    className={Styles.messageGeneratorProfileAvatar}
                  />
                  <div className={Styles.messageGeneratorProfileOnlineStatus} />
                </div>
                <div className={Styles.messageGeneratorProfileInfo}>
                  <div className={Styles.messageGeneratorProfileName}>
                    {contactProfile.name}
                    <span className={Styles.messageGeneratorProfileConnection}>• 1st</span>
                  </div>
                  <div className={Styles.messageGeneratorProfileHeadline} title={contactProfile.designation}>
                    {contactProfile.designation}
                  </div>
                </div>
              </div>
            )}
            <div className={Styles.messageGeneratorEmptyToneState}>
              <div className={Styles.messageGeneratorEmptyToneStateCta}>
                <Sparkles size={40} className={Styles.messageGeneratorEmptyToneStateCtaIcon} strokeWidth={1.25} />
                <h3 className={Styles.messageGeneratorEmptyToneStateCtaTitle}>Generate with AI</h3>
                <p className={Styles.messageGeneratorEmptyToneStateCtaSubtitle}>
                  High-intent, personalized outreach. Pick a tone to draft your message.
                </p>
              </div>
              <div className={Styles.messageGeneratorEmptyToneStateChips}>
                {DRAFT_TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    className={Styles.messageGeneratorEmptyToneStateChip}
                    onClick={() => onGenerateMessage(tone.id)}
                    disabled={!canGenerate || isGenerating}
                  >
                    <span>{tone.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }
      return (
        <div className={Styles.messageGeneratorLinkedInContent}>
          {contactProfile && (
            <div className={Styles.messageGeneratorProfileHeader}>
              <div className={Styles.messageGeneratorProfileAvatarContainer}>
                <Avatar
                  name={contactProfile.name}
                  src={contactProfile.photoUrl}
                  size="lg"
                  className={Styles.messageGeneratorProfileAvatar}
                />
                <div className={Styles.messageGeneratorProfileOnlineStatus} />
              </div>
              <div className={Styles.messageGeneratorProfileInfo}>
                <div className={Styles.messageGeneratorProfileName}>
                  {contactProfile.name}
                  <span className={Styles.messageGeneratorProfileConnection}>• 1st</span>
                </div>
                <div className={Styles.messageGeneratorProfileHeadline} title={contactProfile.designation}>
                  {contactProfile.designation}
                </div>
              </div>
            </div>
          )}
          <textarea
            className={Styles.messageGeneratorTextarea}
            value={messageText}
            onChange={(e) => onMessageChange?.(e.target.value)}
            placeholder="Write a message..."
            disabled={isGenerating}
          />
          {selectedOutreachConfigId && (
            <div className={Styles.messageGeneratorCharCountRow}>
              <span className={charCountClassName}>
                {currentLength} / {characterLimit.toLocaleString()}
              </span>
              {limitErrorMessage && <p className={Styles.messageGeneratorLimitError}>{limitErrorMessage}</p>}
            </div>
          )}
          <div className={Styles.messageGeneratorComposerFooter}>
            <div className={Styles.messageGeneratorAiTools}>
              <div className={Styles.messageGeneratorCtaTitle}>
                <Sparkles size={16} className={Styles.messageGeneratorCtaTitleIcon} />
                <div className={Styles.messageGeneratorCtaTitleText}>
                  <span className={Styles.messageGeneratorCtaTitleMain}>Generate with AI</span>
                  <span className={Styles.messageGeneratorCtaTitleSub}>High-intent, personalized outreach</span>
                </div>
              </div>
              <div className={Styles.messageGeneratorToneChips}>
                {DRAFT_TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    className={Styles.messageGeneratorToneChip}
                    onClick={() => onGenerateMessage(tone.id)}
                    disabled={!canGenerate || isGenerating}
                  >
                    <span>{tone.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (isEmail) {
      if (showLoader) {
        return <div className={Styles.messageGeneratorLinkedInContent}>{renderGeneratingLoader()}</div>;
      }
      if (!generatedMessage && !isGenerating) {
        return (
          <div className={Styles.messageGeneratorLinkedInContent}>
            <div className={Styles.messageGeneratorEmptyToneState}>
              <div className={Styles.messageGeneratorEmptyToneStateCta}>
                <Sparkles size={40} className={Styles.messageGeneratorEmptyToneStateCtaIcon} strokeWidth={1.25} />
                <h3 className={Styles.messageGeneratorEmptyToneStateCtaTitle}>Generate with AI</h3>
                <p className={Styles.messageGeneratorEmptyToneStateCtaSubtitle}>
                  High-intent, personalized outreach. Pick a tone to draft your email.
                </p>
              </div>
              <div className={Styles.messageGeneratorEmptyToneStateChips}>
                {DRAFT_TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    className={Styles.messageGeneratorEmptyToneStateChip}
                    onClick={() => onGenerateMessage(tone.id)}
                    disabled={!canGenerate || isGenerating}
                  >
                    <span>{tone.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }
      return (
        <div className={Styles.messageGeneratorLinkedInContent}>
          <div className={Styles.messageGeneratorEmailSubjectRow}>
            <label className={Styles.messageGeneratorEmailSubjectLabel} htmlFor="email-subject">
              Subject
            </label>
            <input
              id="email-subject"
              type="text"
              className={Styles.messageGeneratorEmailSubjectInput}
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              placeholder="Re: …"
              disabled={isGenerating}
            />
          </div>
          <textarea
            className={Styles.messageGeneratorTextarea}
            value={messageText}
            onChange={(e) => onMessageChange?.(e.target.value)}
            placeholder="Write your email..."
            disabled={isGenerating}
          />
          <div className={Styles.messageGeneratorComposerFooter}>
            <div className={Styles.messageGeneratorAiTools}>
              <div className={Styles.messageGeneratorCtaTitle}>
                <Sparkles size={16} className={Styles.messageGeneratorCtaTitleIcon} />
                <div className={Styles.messageGeneratorCtaTitleText}>
                  <span className={Styles.messageGeneratorCtaTitleMain}>Generate with AI</span>
                  <span className={Styles.messageGeneratorCtaTitleSub}>High-intent, personalized outreach</span>
                </div>
              </div>
              <div className={Styles.messageGeneratorToneChips}>
                {DRAFT_TONE_OPTIONS.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    className={Styles.messageGeneratorToneChip}
                    onClick={() => onGenerateMessage(tone.id)}
                    disabled={!canGenerate || isGenerating}
                  >
                    <span>{tone.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (!generatedMessage && !isGenerating) {
      return (
        <div className={Styles.messageGeneratorLinkedInContent}>
          <div className={Styles.messageGeneratorEmptyToneState}>
            <div className={Styles.messageGeneratorEmptyToneStateCta}>
              <Sparkles size={40} className={Styles.messageGeneratorEmptyToneStateCtaIcon} strokeWidth={1.25} />
              <h3 className={Styles.messageGeneratorEmptyToneStateCtaTitle}>Generate with AI</h3>
              <p className={Styles.messageGeneratorEmptyToneStateCtaSubtitle}>
                High-intent, personalized outreach. Pick a tone to draft your message.
              </p>
            </div>
            <div className={Styles.messageGeneratorEmptyToneStateChips}>
              {DRAFT_TONE_OPTIONS.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  className={Styles.messageGeneratorEmptyToneStateChip}
                  onClick={() => onGenerateMessage(tone.id)}
                  disabled={!canGenerate || isGenerating}
                >
                  <span>{tone.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (showLoader) {
      return <div className={Styles.messageGeneratorLoading}>{renderGeneratingLoader()}</div>;
    }

    return (
      <div className={Styles.messageGeneratorMessage}>
        <div className={Styles.messageGeneratorMessageText}>{generatedMessage}</div>
      </div>
    );
  };

  const handleCloseAfterSend = () => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    onClose();
  };

  const rootClassName = Styles.messageGenerator;
  const sendButtonClassName = [
    Styles.messageGeneratorSendButton,
    !canSendLinkedIn ? Styles.messageGeneratorSendButtonDisabled : "",
  ]
    .filter(Boolean)
    .join(" ");
  const emailSendButtonClassName = [
    Styles.messageGeneratorSendButton,
    !canClickEmailSendButton ? Styles.messageGeneratorSendButtonDisabled : "",
  ]
    .filter(Boolean)
    .join(" ");
  const copyOpenButtonClassName = [
    Styles.messageGeneratorCopyOpenButton,
    !messageText ? Styles.messageGeneratorCopyOpenButtonDisabled : "",
  ]
    .filter(Boolean)
    .join(" ");
  const emailProfileSectionClassName = [
    Styles.messageGeneratorProfileSection,
    showProfileValidationError ? Styles.messageGeneratorProfileSectionError : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (showSentSuccess) {
    return (
      <div className={rootClassName}>
        <div className={Styles.messageGeneratorHeader}>
          <div className={Styles.messageGeneratorHeaderTitleContainer}>
            <div className={Styles.messageGeneratorHeaderTitle}>Generate & Send Message</div>
            <p className={Styles.messageGeneratorHeaderSubtitle}>AI-powered personalized outreach</p>
          </div>
          <div className={Styles.messageGeneratorHeaderCloseButton} onClick={handleCloseAfterSend}>
            <img className={Styles.messageGeneratorHeaderCloseButtonIcon} src={CloseIcon} alt="close" />
          </div>
        </div>
        <div className={Styles.messageGeneratorContent}>
          <div className={Styles.messageGeneratorSentSuccess}>
            <div className={Styles.messageGeneratorSentSuccessIconWrap}>
              <Check size={48} className={Styles.messageGeneratorSentSuccessCheck} strokeWidth={2.5} />
            </div>
            <h3 className={Styles.messageGeneratorSentSuccessTitle}>Message sent!</h3>
            <p className={Styles.messageGeneratorSentSuccessSubtitle}>Your message was delivered successfully.</p>
            <button type="button" className={Styles.messageGeneratorSentSuccessCloseBtn} onClick={handleCloseAfterSend}>
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={rootClassName}>
      <div className={Styles.messageGeneratorHeader}>
        <div className={Styles.messageGeneratorHeaderTitleContainer}>
          <div className={Styles.messageGeneratorHeaderTitle}>Generate & Send Message</div>
          <p className={Styles.messageGeneratorHeaderSubtitle}>AI-powered personalized outreach</p>
        </div>
        <div className={Styles.messageGeneratorHeaderCloseButton} onClick={onClose}>
          <img className={Styles.messageGeneratorHeaderCloseButtonIcon} src={CloseIcon} alt="close" />
        </div>
      </div>

      {isLinkedIn && onOutreachConfigChange && (
        <div className={Styles.messageGeneratorProfileSection}>
          <p className={Styles.messageGeneratorProfileSectionHint}>Send from · connection with this prospect</p>
          {isOutreachConfigsLoading ? (
            <div className={Styles.messageGeneratorProfileSectionLoading}>
              <Loader2 size={20} className={Styles.messageGeneratorProfileSectionLoadingIcon} />
              <span className={Styles.messageGeneratorProfileSectionLoadingText}>Loading sender profiles...</span>
            </div>
          ) : (
            <>
              <FromSenderSelector
                value={selectedOutreachConfigId}
                onChange={onOutreachConfigChange}
                platformConnectedByConfigId={platformConnectedByConfigId}
                connectionStatusByConfigId={connectionStatusByConfigId}
                connectionCheckFailedByConfigId={connectionCheckFailedByConfigId}
                premiumStatusByConfigId={premiumStatusByConfigId}
                connectionStatusLoading={isConnectionLoading}
              />
              {connectionCheckFailed && (
                <div className={Styles.messageGeneratorConnectionNudge} role="alert">
                  <AlertCircle size={18} className={Styles.messageGeneratorConnectionNudgeIcon} />
                  <p className={Styles.messageGeneratorConnectionNudgeText}>
                    We couldn&apos;t verify connection status for some profiles. You can still send—if the prospect
                    isn&apos;t in that profile&apos;s network, your message will go as a connection request (subject to
                    200–300 character limit).
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {isEmail && onOutreachConfigChange && (
        <div className={emailProfileSectionClassName}>
          <p className={Styles.messageGeneratorProfileSectionHint}>Send from · email accounts for this profile</p>
          {isOutreachConfigsLoading ? (
            <div className={Styles.messageGeneratorProfileSectionLoading}>
              <Loader2 size={20} className={Styles.messageGeneratorProfileSectionLoadingIcon} />
              <span className={Styles.messageGeneratorProfileSectionLoadingText}>Loading email profiles...</span>
            </div>
          ) : (
            <>
              <FromSenderSelector
                value={selectedOutreachConfigId}
                onChange={onOutreachConfigChange}
                platformConnectedByConfigId={emailPlatformConnectedByConfigId}
                emailsByConfigId={emailsByConfigId}
                selectedFromEmail={selectedFromEmail}
                onFromEmailChange={setSelectedFromEmail}
                connectionStatusLoading={isEmailConfigLoading}
              />
              {showProfileValidationError && (
                <p className={Styles.messageGeneratorProfileSectionErrorText}>
                  Please select an email profile before sending.
                </p>
              )}
            </>
          )}
        </div>
      )}

      <div className={Styles.messageGeneratorContent}>{renderContent()}</div>

      {(isLinkedIn || isEmail) && hasMessage && runningSequenceName && (
        <div className={Styles.messageGeneratorSequenceCheckbox} role="alert">
          <label className={Styles.messageGeneratorSequenceCheckboxLabel}>
            <input
              type="checkbox"
              checked={sequenceRemovalAcknowledged}
              onChange={(e) => setSequenceRemovalAcknowledged(e.target.checked)}
              className={Styles.messageGeneratorSequenceCheckboxInput}
            />
            <span className={Styles.messageGeneratorSequenceCheckboxText}>
              Sending this message will remove this lead from the running sequence. Do you want to continue?
            </span>
          </label>
        </div>
      )}

      <div className={Styles.messageGeneratorActions}>
        {isLinkedIn && (
          <div className={Styles.messageGeneratorActionRow}>
            <button
              type="button"
              className={copyOpenButtonClassName}
              onClick={handleCopyAndOpenLinkedIn}
              disabled={!messageText}
            >
              {copied ? <Check size={18} /> : <ExternalLink size={18} />}
              <span>{copied ? "Copied" : "Copy & Open LinkedIn"}</span>
            </button>
            <button
              type="button"
              className={sendButtonClassName}
              onClick={handleSendLinkedIn}
              disabled={!canSendLinkedIn}
            >
              <Send size={18} className={Styles.buttonIcon} />
              <span>{isSending ? "Sending..." : isConnected ? "Send message" : "Send connection request"}</span>
            </button>
          </div>
        )}

        {isEmail && (
          <div className={Styles.messageGeneratorActionRowThree}>
            <button
              type="button"
              className={copyOpenButtonClassName}
              onClick={() => {
                onCopyMessage(messageText);
                setCopied(true);
                setTimeout(() => setCopied(false), 1000);
              }}
              disabled={!messageText}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
            <button
              type="button"
              className={copyOpenButtonClassName}
              onClick={handleOpenEmail}
              disabled={!selectedMethod?.value}
            >
              <ExternalLink size={18} />
              <span>Open Email</span>
            </button>
            <button
              type="button"
              className={emailSendButtonClassName}
              onClick={handleSendEmail}
              disabled={!canClickEmailSendButton}
            >
              <Send size={18} className={Styles.buttonIcon} />
              <span>{isSending ? "Sending..." : "Send email"}</span>
            </button>
          </div>
        )}

        {!isLinkedIn && !isEmail && !generatedMessage && !isGenerating && canGenerate && (
          <div className={Styles.messageGeneratorInfoBox}>
            <Info size={20} className={Styles.infoIcon} />
            <p>
              Select a contact and outreach method, then click <strong>"Draft with AI"</strong> to generate a
              personalized message.
            </p>
          </div>
        )}

        {!isLinkedIn && !isEmail && selectedMethod && !canGenerate && !generatedMessage && (
          <div className={Styles.messageGeneratorErrorBox}>
            <AlertCircle size={20} className={Styles.errorIcon} />
            <p>Please select an outreach method to start drafting.</p>
          </div>
        )}

        {!isLinkedIn && !isEmail && (generatedMessage || isGenerating) && (
          <div className={`${Styles.messageGeneratorActionGrid} ${!generatedMessage ? Styles.disabled : ""}`}>
            <button
              className={`${Styles.messageGeneratorSecondaryBtn} ${!generatedMessage ? Styles.disabled : ""}`}
              onClick={() => {
                onCopyMessage(generatedMessage ?? "");
                setCopied(true);
                setTimeout(() => setCopied(false), 1000);
              }}
              disabled={!generatedMessage}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              <span>{copied ? "Copied" : "Copy Text"}</span>
            </button>

            <Link
              to={selectedMethod?.value ?? ""}
              target="_blank"
              rel="noopener noreferrer"
              className={`${Styles.messageGeneratorPrimaryBtn} ${!generatedMessage ? Styles.disabled : ""}`}
              onClick={() => onCopyMessage(generatedMessage ?? "")}
            >
              <ExternalLink size={18} />
              <span>Open {getContactText(selectedMethod?.id ?? "")}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageGenerator;
