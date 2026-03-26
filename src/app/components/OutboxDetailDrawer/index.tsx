import React, { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  Activity,
  Calendar,
  Edit,
  FileText,
  Building2,
  Briefcase,
  Lightbulb,
  Tag,
  Mail,
  Linkedin,
  Phone,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Send,
  AlertCircle,
  PanelRightOpen,
} from "lucide-react";
import { Icon } from "@iconify/react";
import UpArrow from "@assets/icons/leadsidebar/up-arrow.svg";
import DownArrow from "@assets/icons/leadsidebar/down-arrow.svg";
import Styles from "./index.module.scss";
import Avatar from "@components/Avatar";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import { formatRelativeDate, handleLeadTime, formatDurationMinutes } from "@utils/date";
import GmailIcon from "@app/assets/icons/new/gmail.svg";
import LinkedInIcon from "@app/assets/icons/linkedin-large.svg";
import PhoneIcon from "@app/assets/icons/new/phone-blue.svg";
import CopyIcon from "@assets/icons/leadsidebar/copy-icon.svg";
import EmptyStateImage from "@app/assets/images/emptystate_outbox.png";
import DOMPurify from "dompurify";
import { sanitizeMessageBodyHtml } from "@utils/sanitize-message-html";
import { parseIntentSummary } from "@utils/intent-summary";
import { useFetchThreadQuery } from "@services/api/backend/unibox";
import {
  useLeadLinkQuery,
  useSendProspectEmailOutreachMutation,
  useSendProspectLinkedInOutreachMutation,
} from "@services/api/backend/leads";
import type { ThreadItemResponse } from "@services/api/backend/unibox";
import useKeyPress from "@hooks/use-key-press";
import type { UniboxItem } from "@features/pages/Dashboard/Unibox";
import CollapsibleMessage from "@components/CollapsibleMessage";
import InfoIcon from "@components/InfoIcon";
import { GitBranch, ChevronUp } from "lucide-react";
import type { ConditionPath } from "@app/types/model/outreach-activity";
import { useAppSelector } from "@app/store";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useFetchOutreachConfigsQuery } from "@app/services/api/backend";
import { useEmailDraftConfigs } from "@app/hooks/use-email-draft-configs";
import { useLinkedInDraftConfigs, REGULAR_MESSAGE_LIMIT } from "@app/hooks/use-linkedin-draft-configs";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import { getPlayColorScheme } from "@utils/color-scheme";
import FromSenderSelector from "@features/pages/LeadSideBar/components/SidebarContent/Profile/DraftMessage/components/FromSenderSelector";
import { extractLinkedInUsername } from "@utils/data-utils/leads";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from "@app/components/Dialog";
import toast from "react-hot-toast";

// Export OutboxContact type for use in other components
export type OutboxContact = {
  id: string;
  keyContactName: string;
  companyName: string;
  emailCount: number;
  linkedinCount: number;
  xCount: number;
  phoneCount: number;
  lastActivity: string;
  lastStep: string;
  status: "running" | "error" | "completed" | "paused";
  leadId: string;
  displayStatus: string;
  prospectId: string;
  prospectEmails: string[];
  prospectLinkedins: string[];
  prospectPhones: string[];
  /** Profile photo URL for drawer header; also used before thread/prospect data loads */
  photoUrl?: string;
};

/**
 * Adapter function to convert UniboxItem to OutboxContact format
 * This allows OutboxDetailDrawer to work with both data types
 */
export function convertUniboxItemToOutboxContact(item: UniboxItem): OutboxContact {
  return {
    id: item.id,
    keyContactName: item.recipient.name,
    companyName: item.recipient.company || item.company || "—",
    emailCount: item.recipient.emails?.length || 0,
    linkedinCount: item.recipient.linkedins?.length || 0,
    xCount: 0,
    phoneCount: item.recipient.phones?.length || 0,
    lastActivity: item.date,
    lastStep: item.sourceStage || "",
    status: item.sequenceStatus ?? "running",
    leadId: item.leadShortCode,
    displayStatus: item.displayStatus ?? item.label ?? "",
    prospectId: "", // Will be populated from thread data if available
    prospectEmails: item.recipient.emails || [],
    prospectLinkedins: item.recipient.linkedins || [],
    prospectPhones: item.recipient.phones || [],
    photoUrl: item.recipient.avatarUrl || undefined,
  };
}

type OutboxDetailDrawerProps = {
  contact: OutboxContact | null;
  open: boolean;
  onClose: () => void;
  instanceName?: string; // Made optional - will be derived from data if not provided
  templateName?: string;
  onPageUp?: () => void;
  onPageDown?: () => void;
  canGoUp?: boolean;
  canGoDown?: boolean;
  // New props for Unibox compatibility
  leadShortCode?: string;
  threadId?: string;
};

type ConditionBranchProps = {
  label: string;
  path: ConditionPath;
};

const ConditionBranchPreview = ({ label, path }: ConditionBranchProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const { message, node, delay_minutes } = path;
  const channelUpper = node?.channel?.toUpperCase();
  const ChannelIcon =
    channelUpper === "LINKEDIN" ? (
      <img src={LinkedInIcon} alt="LinkedIn" className={Styles.outboxDetailDrawerConditionBranchIcon} />
    ) : channelUpper === "EMAIL" ? (
      <img src={GmailIcon} alt="Email" className={Styles.outboxDetailDrawerConditionBranchIcon} />
    ) : null;
  const bodyClassName = [
    Styles.outboxDetailDrawerConditionBranchMessage,
    !isExpanded && Styles.outboxDetailDrawerConditionBranchMessageCollapsed,
  ]
    .filter(Boolean)
    .join(" ");

  const ExpandIcon = isExpanded ? ChevronUp : ChevronDown;
  const hasContent = message != null && ((message.subject ?? "").trim() !== "" || (message.body ?? "").trim() !== "");

  return (
    <div className={Styles.outboxDetailDrawerConditionBranch}>
      <div className={Styles.outboxDetailDrawerConditionBranchLabel}>{label}</div>
      <div className={Styles.outboxDetailDrawerConditionBranchContent}>
        {ChannelIcon}
        <span className={Styles.outboxDetailDrawerConditionBranchStepLabel}>{node.label}</span>
        {delay_minutes > 0 ? (
          <span className={Styles.outboxDetailDrawerConditionBranchDelay}>
            (after {formatDurationMinutes(delay_minutes)})
          </span>
        ) : null}
      </div>
      {hasContent && message ? (
        <>
          <div className={bodyClassName}>
            {message.subject ? <div className={Styles.outboxDetailDrawerEmailSubject}>{message.subject}</div> : null}
            <div
              className={Styles.outboxDetailDrawerEmailBody}
              dangerouslySetInnerHTML={{
                __html: sanitizeMessageBodyHtml(message.body ?? ""),
              }}
            />
          </div>
          <button
            type="button"
            className={Styles.outboxDetailDrawerShowMoreBtn}
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
          >
            {isExpanded ? "Show less" : "Show full message"}
            <ExpandIcon size={16} strokeWidth={2} />
          </button>
        </>
      ) : null}
    </div>
  );
};

const OutboxDetailDrawer: React.FC<OutboxDetailDrawerProps> = ({
  contact,
  open,
  onClose,
  instanceName,
  templateName,
  onPageUp,
  onPageDown,
  canGoUp = false,
  canGoDown = false,
  leadShortCode,
  threadId,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [contactInfoExpanded, setContactInfoExpanded] = useState(true);
  const [companyInfoExpanded, setCompanyInfoExpanded] = useState(true);
  const [emailIndices, setEmailIndices] = useState<Record<string, number>>({});
  const [headerAvatarError, setHeaderAvatarError] = useState(false);
  const { copyToClipboard } = useCopyToClipboard();

  // Helper function to convert text to proper title case
  const toTitleCase = (str: string): string => {
    return str
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  // Format names properly
  const fallbackContactName = toTitleCase(contact?.keyContactName ?? "");
  const fallbackCompanyName = toTitleCase(contact?.companyName ?? "");

  const handleCopy = (text: string) => {
    if (!text) return;
    copyToClipboard(text);
  };

  const [messageText, setMessageText] = useState("");
  const [messageHtml, setMessageHtml] = useState("");
  const [showQuotedText, setShowQuotedText] = useState(false);

  // Kept: used in useEffect dependency array
  const updateMessageContent = useCallback((text: string, html: string) => {
    setMessageText(text);
    setMessageHtml(html);
    setShowQuotedText(false);
  }, []);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [channelMode, setChannelMode] = useState<"email" | "linkedin">("email");
  const [emailSubject, setEmailSubject] = useState("");
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null);
  const [selectedFromEmail, setSelectedFromEmail] = useState<string | null>(null);
  const [selectedRecipientAddress, setSelectedRecipientAddress] = useState<string>("");
  const [showSequenceWarning, setShowSequenceWarning] = useState(false);
  const pendingSendActionRef = useRef<(() => void) | null>(null);

  const activeCompany = useAppSelector(selectActiveCompany);
  const [
    sendProspectEmailOutreach,
    { isLoading: isSendingEmail, isSuccess: isEmailSendSuccess, isError: isEmailSendError },
  ] = useSendProspectEmailOutreachMutation();
  const [
    sendProspectLinkedInOutreach,
    { isLoading: isSendingLinkedIn, isSuccess: isLinkedInSendSuccess, isError: isLinkedInSendError },
  ] = useSendProspectLinkedInOutreachMutation();

  const isSending = isSendingEmail || isSendingLinkedIn;
  const isSendSuccess = isEmailSendSuccess || isLinkedInSendSuccess;
  const isSendError = isEmailSendError || isLinkedInSendError;

  // Extract email subject and body from text
  const parseEmailContent = (text: string) => {
    const subjectMatch = text.match(/Subject:\s*(.+?)(?:\n|$)/);
    const subject = subjectMatch ? subjectMatch[1].trim() : "";
    const body = text.replace(/Subject:\s*.+?(?:\n|$)/, "").trim();
    return { subject, body };
  };

  const handleEmailNavigation = (messageId: string, direction: "prev" | "next", totalEmails: number) => {
    setEmailIndices((prev) => {
      const currentIndex = prev[messageId] || 0;
      let newIndex = currentIndex;

      if (direction === "prev" && currentIndex > 0) {
        newIndex = currentIndex - 1;
      } else if (direction === "next" && currentIndex < totalEmails - 1) {
        newIndex = currentIndex + 1;
      }

      return { ...prev, [messageId]: newIndex };
    });
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  };

  const cleanRichText = (value?: string) => {
    if (!value) return "";
    return value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\*+/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  };

  const formatStatus = (value?: string) => {
    if (!value) return "";
    return value
      .split(/[\s_-]+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  type MessageChannel = "email" | "linkedin";

  type ThreadMessage = {
    id: string;
    sender: "contact" | "user";
    text: string;
    htmlContent?: string;
    time: string;
    channel?: MessageChannel;
    emailAddress?: string;
    emailAddresses?: string[];
    showReply?: boolean;
    subject?: string;
    isReply?: boolean;
    groupedItems?: ThreadItemResponse[]; // Store grouped items for navigation
    itemsByEmail?: ThreadItemResponse[]; // Store items in same order as emailAddresses
    triggeredBy?: string; // Email/user who triggered the send when present in metadata
  };

  type DisplayItem =
    | { kind: "message"; message: ThreadMessage; sortTime: string }
    | { kind: "condition"; item: ThreadItemResponse; sortTime: string };

  type ContactRow = {
    id: string;
    icon: React.ReactNode;
    label: string;
    value: string;
    href?: string;
    copyValue?: string;
  };

  type InfoRow = {
    key: string;
    icon: React.ComponentType<{ size?: string | number }>;
    label: string;
    value: string;
    multiline?: boolean;
    isHtml?: boolean;
  };

  const formatRelativeTime = (iso?: string) => {
    if (!iso) return "—";
    return formatRelativeDate(handleLeadTime(iso));
  };

  const convertHtmlToPlainText = (html?: string) => {
    if (!html) return "";
    const sanitized = DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
    return sanitized
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\n+/g, "\n")
      .trim();
  };

  const deriveChannel = (item: ThreadItemResponse): MessageChannel | undefined => {
    const platform = (item.metadata?.platform || item.activity_type || "").toString().toLowerCase();
    if (platform.includes("linkedin")) return "linkedin";
    if (platform.includes("email")) return "email";
    if (item.metadata?.to_email || item.metadata?.from_email) return "email";
    return undefined;
  };

  const collectRecipientEmails = (item: ThreadItemResponse): string[] => {
    const recipients = new Set<string>();
    const metadata = item.metadata ?? {};

    const add = (value?: string | string[]) => {
      if (!value) return;
      if (Array.isArray(value)) {
        value.forEach((entry) => entry && recipients.add(entry));
      } else {
        recipients.add(value);
      }
    };

    add(metadata.to_email);
    add(metadata.to_emails);
    add(metadata.cc_emails);
    add(metadata.bcc_emails);

    return Array.from(recipients);
  };

  // Derive instanceName from playTitle or sourceStage if not provided
  const derivedInstanceName = (() => {
    if (instanceName) return instanceName;

    if (contact?.lastStep) {
      const ofIdx = contact.lastStep.toLowerCase().indexOf(" of ");
      if (ofIdx > -1) {
        const playName = contact.lastStep
          .slice(ofIdx + 4)
          .replace(/^\s*-+\s*/i, "")
          .trim();
        if (playName) return playName;
      }
      if (/outside\s+/i.test(contact.lastStep)) {
        return contact.lastStep.replace(/outside\s+/i, "").trim();
      }
    }

    return "—";
  })();

  // Use threadId if provided (for Unibox compatibility), otherwise use prospectId from contact
  const threadQueryId = threadId || contact?.prospectId || "";
  const leadQueryCode = leadShortCode || contact?.leadId || "";

  const { data: threadData, isLoading: isThreadLoading } = useFetchThreadQuery(
    { id: threadQueryId },
    {
      skip: !open || !threadQueryId,
    }
  );

  const { data: leadData, isLoading: isLeadLoading } = useLeadLinkQuery(
    { short_code: leadQueryCode },
    {
      skip: !open || !leadQueryCode,
    }
  );

  const prospect = threadData?.data?.prospect;

  const { data: outreachProfilesData } = useFetchOutreachConfigsQuery(
    { companyId: activeCompany?.id },
    { skip: !activeCompany?.id || !isComposerOpen }
  );
  const outreachProfiles = useMemo(() => outreachProfilesData ?? [], [outreachProfilesData]);

  const emailConfigIdsToFetch = channelMode === "email" && selectedConfigId && isComposerOpen ? [selectedConfigId] : [];

  const {
    emailsByConfigId,
    platformConnectedByConfigId: emailPlatformConnectedByConfigId,
    isLoading: isEmailConfigLoading,
  } = useEmailDraftConfigs(emailConfigIdsToFetch);

  const prospectFirstName = prospect?.name?.trim().split(/\s+/)[0] ?? fallbackContactName.trim().split(/\s+/)[0] ?? "";
  const prospectEmails = prospect?.emails ?? [];
  const prospectLinkedins = prospect?.linkedins ?? [];
  const prospectPhones = prospect?.phones ?? [];

  const dedupeValues = (values: Array<string | null | undefined>) => {
    return Array.from(new Set(values.map((value) => value?.trim()).filter((value): value is string => Boolean(value))));
  };

  const contactEmails = useMemo(
    () => dedupeValues([...(prospectEmails ?? []), ...(contact?.prospectEmails ?? [])]),
    [prospectEmails, contact?.prospectEmails]
  );
  const contactLinkedins = useMemo(
    () => dedupeValues([...(prospectLinkedins ?? []), ...(contact?.prospectLinkedins ?? [])]),
    [prospectLinkedins, contact?.prospectLinkedins]
  );
  const contactPhones = dedupeValues([...(prospectPhones ?? []), ...(contact?.prospectPhones ?? [])]);

  // Use the contact's LinkedIn profile for checking connections
  const prospectLinkedInUsername =
    channelMode === "linkedin" && contactLinkedins.length > 0 ? extractLinkedInUsername(contactLinkedins[0]) : null;

  const {
    connectionStatusByConfigId,
    connectionCheckFailedByConfigId,
    premiumStatusByConfigId,
    platformConnectedByConfigId,
    connectionNoteLimitByConfigId,
    isLoading: isConnectionLoading,
  } = useLinkedInDraftConfigs(
    channelMode === "linkedin" && outreachProfiles.length > 0 && isComposerOpen
      ? outreachProfiles.map((p) => p.id)
      : [],
    prospectFirstName,
    prospectLinkedInUsername
  );

  // Use prospect photo from thread API when loaded, else from contact (e.g. list item)
  const headerPhotoUrl = prospect?.photo_url?.trim() || contact?.photoUrl?.trim() || "";
  const showHeaderPhoto = Boolean(headerPhotoUrl) && !headerAvatarError;

  const displayContactName = prospect?.name?.trim() ? prospect.name : fallbackContactName;
  const contactDesignation = prospect?.designation ?? leadData?.tags?.designation ?? "";
  const companyCta = leadData?.ctas?.find((cta) => cta.type === "company");
  const displayCompanyName =
    companyCta?.name ?? leadData?.company?.name ?? leadData?.company_details?.name ?? fallbackCompanyName;

  const normalizeLinkedinUrl = (url: string) => {
    if (!url) return "";
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://www.linkedin.com/in/${trimmed.replace(/^\/+/, "")}`;
  };

  const trimDisplayUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "");

  // Helper to extract name from email address
  const getNameFromEmail = (email: string): string => {
    if (!email) return "";
    const localPart = email.split("@")[0];
    // Convert email format like "ann.stewart" or "ann_stewart" to "Ann Stewart"
    return localPart
      .replace(/[._-]/g, " ")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
      .trim();
  };

  // Helper to get sender information for tooltip (only person info - name and email)
  const getSenderInfo = (item: ThreadItemResponse | undefined) => {
    if (!item) {
      return { name: "", email: "" };
    }
    const metadata = item.metadata || {};

    // Show the sender (from_email) for both contact and user messages
    const senderEmail = metadata.from_email || "";
    const senderName = senderEmail ? getNameFromEmail(senderEmail) : "";

    return {
      name: senderName,
      email: senderEmail,
    };
  };

  const primaryEmail = contactEmails[0];
  const primaryLinkedin = contactLinkedins[0];
  const primaryPhone = contactPhones[0];

  const handlePrimaryEmailClick = () => {
    if (!primaryEmail) return;
    window.location.href = `mailto:${primaryEmail}`;
  };

  const handlePrimaryLinkedinClick = () => {
    if (!primaryLinkedin) return;
    window.open(normalizeLinkedinUrl(primaryLinkedin), "_blank", "noopener,noreferrer");
  };

  const handlePrimaryPhoneClick = () => {
    if (!primaryPhone) return;
    window.location.href = `tel:${primaryPhone}`;
  };

  const parsedIntentSummary = leadData?.content?.message
    ? parseIntentSummary(leadData.content.message, leadData?.intent_parameters ?? null)
    : "Intent summary not available.";
  const sanitizedReason = cleanRichText(leadData?.reason) || "Reason not available.";

  // Tooltip component matching template library style
  const SenderTooltip: React.FC<{
    name: string;
    email: string;
    children: React.ReactNode;
    placement?: "left" | "right";
  }> = ({ name, email, children, placement = "right" }) => {
    const [isHovered, setIsHovered] = useState(false);
    const tooltipRef = useRef<HTMLDivElement>(null);

    if (!name && !email) {
      return <>{children}</>;
    }

    return (
      <div
        className={Styles.outboxDetailDrawerTooltipWrapper}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {children}
        {isHovered && (
          <div
            ref={tooltipRef}
            className={Styles.outboxDetailDrawerTooltipContent}
            style={{
              position: "absolute",
              top: "50%",
              ...(placement === "left" ? { right: "calc(100% + 8px)" } : { left: "calc(100% + 8px)" }),
              transform: "translateY(-50%)",
              background: "white",
              padding: "12px 16px",
              borderRadius: "6px",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)",
              zIndex: 9999999999,
              minWidth: "200px",
              maxWidth: "280px",
              pointerEvents: "none",
            }}
          >
            {name && <div className={Styles.outboxDetailDrawerTooltipContentName}>{name}</div>}
            {email && <div className={Styles.outboxDetailDrawerTooltipContentEmail}>{email}</div>}
            <div
              style={{
                position: "absolute",
                top: "50%",
                ...(placement === "left"
                  ? {
                      right: "-4px",
                      clipPath: "polygon(0 0, 100% 50%, 0 100%)",
                    }
                  : {
                      left: "-4px",
                      clipPath: "polygon(100% 0, 0 50%, 100% 100%)",
                    }),
                transform: "translateY(-50%)",
                width: "4px",
                height: "12px",
                background: "white",
                boxShadow: "0 2px 4px -2px rgba(0, 0, 0, 0.1)",
              }}
            />
          </div>
        )}
      </div>
    );
  };

  const companyTagsSummary = (() => {
    const tags = leadData?.tags;
    if (!tags) return "—";
    const parts: string[] = [];
    if (tags.country) parts.push(tags.country);
    if (tags.industry) parts.push(tags.industry);
    if (tags.funding) parts.push(tags.funding);
    if (typeof tags.size === "number") parts.push(`${tags.size.toLocaleString()} employees`);
    if (tags.designation) parts.push(tags.designation);
    return parts.length ? parts.join(" • ") : "—";
  })();

  const createdTimestamp = threadData?.data?.created_at || leadData?.created_at;
  const lastActivityTimestamp = threadData?.data?.updated_at || contact?.lastActivity;

  const normalizedContactDisplayStatus = (contact?.displayStatus ?? "").trim().toLowerCase();
  const isSkippedStatus = normalizedContactDisplayStatus === "skipped";
  const emptyStateText = isSkippedStatus
    ? "This lead was skipped. No outreach will be sent."
    : "This lead is queued. Updates will appear here once the outreach begins.";
  const emptyStateAltText = isSkippedStatus ? "Skipped" : "No messages";

  const overviewRows: InfoRow[] = [
    { key: "created", icon: Calendar, label: "Created at", value: formatDateTime(createdTimestamp) },
    {
      key: "last-edit",
      icon: Edit,
      label: "Last activity",
      value: formatDateTime(lastActivityTimestamp),
    },
    {
      key: "template",
      icon: FileText,
      label: "Play",
      value: leadData?.play?.title ?? derivedInstanceName ?? templateName ?? "—",
    },
    {
      key: "status",
      icon: Activity,
      label: "Status",
      value: contact?.displayStatus || formatStatus(leadData?.shortlisted_status) || "—",
    },
  ];

  const companyInfoRows: InfoRow[] = [
    {
      key: "company-name",
      icon: Building2,
      label: "Company Name",
      value: displayCompanyName,
    },
    {
      key: "industry",
      icon: Briefcase,
      label: "Industry",
      value: leadData?.tags?.industry ?? "—",
    },
    {
      key: "intent-summary",
      icon: FileText,
      label: "Intent Summary",
      value: parsedIntentSummary,
      multiline: true,
      isHtml: true,
    },
    {
      key: "reason",
      icon: Lightbulb,
      label: "Why this lead?",
      value: sanitizedReason,
      multiline: true,
    },
    {
      key: "tags",
      icon: Tag,
      label: "Tags",
      value: companyTagsSummary,
    },
  ];

  const contactRows: ContactRow[] = [];
  contactEmails.forEach((value, index) => {
    const cleanValue = value.trim();
    contactRows.push({
      id: `email-${index}-${cleanValue}`,
      icon: <Mail size={14} />,
      label: contactEmails.length > 1 ? `Mail ${index + 1}` : "Mail",
      value: cleanValue,
      href: `mailto:${cleanValue}`,
      copyValue: cleanValue,
    });
  });
  contactLinkedins.forEach((value, index) => {
    const url = normalizeLinkedinUrl(value);
    contactRows.push({
      id: `linkedin-${index}-${url}`,
      icon: <Linkedin size={14} />,
      label: contactLinkedins.length > 1 ? `LinkedIn ${index + 1}` : "LinkedIn",
      value: trimDisplayUrl(url),
      href: url,
      copyValue: url,
    });
  });
  contactPhones.forEach((value, index) => {
    const cleanValue = value.trim();
    contactRows.push({
      id: `phone-${index}-${cleanValue}`,
      icon: <Phone size={14} />,
      label: contactPhones.length > 1 ? `Phone ${index + 1}` : "Phone",
      value: cleanValue,
      href: `tel:${cleanValue}`,
      copyValue: cleanValue,
    });
  });

  const displayList = useMemo<DisplayItem[]>(() => {
    const threadItems = threadData?.data?.thread_items ?? [];
    if (!threadItems.length) return [];

    // Separate conditions and groupable items
    const conditionItems: ThreadItemResponse[] = [];
    const groupableItems: ThreadItemResponse[] = [];

    threadItems.forEach((item) => {
      if (item.item_type === "scheduled_condition" && item.condition_paths != null) {
        conditionItems.push(item);
      } else {
        groupableItems.push(item);
      }
    });

    // Group thread items by content and subject to aggregate to_email values
    const groupedItems = new Map<string, ThreadItemResponse[]>();

    // Helper to normalize content for grouping
    const normalizeContent = (text: string): string => {
      return text.replace(/\s+/g, " ").trim().toLowerCase();
    };

    const isFromContact = (item: ThreadItemResponse) => item.is_reply === true || item.item_type === "reply";

    groupableItems.forEach((item) => {
      const sender: "contact" | "user" = isFromContact(item) ? "contact" : "user";
      const rawText = item.metadata?.message_text || convertHtmlToPlainText(item.content || item.description || "");
      const { subject: parsedSubject } = parseEmailContent(rawText);
      const subject = (item.subject || parsedSubject || "").trim().toLowerCase();
      const content = item.content || item.metadata?.message_text || rawText;
      const normalizedContent = normalizeContent(content);

      // Create a key based on sender, subject, and normalized content to group similar messages
      // Use a hash-like approach: take first 200 chars of normalized content for grouping
      const groupKey = `${sender}-${subject}-${normalizedContent.substring(0, 200)}`;

      if (!groupedItems.has(groupKey)) {
        groupedItems.set(groupKey, []);
      }
      groupedItems.get(groupKey)!.push(item);
    });

    // Convert grouped items to messages
    const displayEntries: DisplayItem[] = [];

    groupedItems.forEach((items) => {
      // Sort items by created_at to get the earliest one
      const sortedItems = [...items].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      const firstItem = sortedItems[0];
      const sender: "contact" | "user" = isFromContact(firstItem) ? "contact" : "user";
      const channel = deriveChannel(firstItem);
      const rawText =
        firstItem.metadata?.message_text || convertHtmlToPlainText(firstItem.content || firstItem.description || "");
      const { subject: parsedSubject } = parseEmailContent(rawText);

      // Collect all unique to_email values from all items in this group, preserving order
      // Also create a mapping from email to item for quick lookup
      const emailAddresses: string[] = [];
      const itemsByEmail: ThreadItemResponse[] = [];
      const seenEmails = new Set<string>();

      sortedItems.forEach((item) => {
        const toEmail = item.metadata?.to_email;
        if (toEmail && !seenEmails.has(toEmail)) {
          emailAddresses.push(toEmail);
          itemsByEmail.push(item);
          seenEmails.add(toEmail);
        }
        // Also collect from collectRecipientEmails
        const recipientEmails = collectRecipientEmails(item);
        recipientEmails.forEach((email) => {
          if (email && !seenEmails.has(email)) {
            emailAddresses.push(email);
            itemsByEmail.push(item); // Use the same item for recipient emails
            seenEmails.add(email);
          }
        });
      });

      const primaryEmail = sender === "contact" ? firstItem.metadata?.from_email : emailAddresses[0];

      // Use the earliest created_at for the time display
      const earliestTime = sortedItems[0].created_at;

      const triggeredBy =
        typeof firstItem.metadata?.triggered_by === "string" ? firstItem.metadata.triggered_by : undefined;

      displayEntries.push({
        kind: "message",
        message: {
          id: firstItem.id, // Use first item's ID as the message ID
          sender,
          channel,
          emailAddresses: emailAddresses.length > 0 ? emailAddresses : undefined,
          emailAddress: primaryEmail || emailAddresses[0],
          text: firstItem.content || firstItem.metadata?.message_text || rawText,
          htmlContent: firstItem.body ?? firstItem.content,
          subject: firstItem.subject || parsedSubject,
          time: formatRelativeTime(earliestTime),
          showReply: sender === "contact" && channel === "linkedin",
          isReply: isFromContact(firstItem),
          groupedItems: sortedItems, // Store all grouped items for navigation
          itemsByEmail: itemsByEmail, // Store items in same order as emailAddresses
          triggeredBy,
        },
        sortTime: earliestTime,
      });
    });

    conditionItems.forEach((item) => {
      displayEntries.push({
        kind: "condition",
        item,
        sortTime: item.created_at,
      });
    });

    // Sort all entries by their earliest time
    return displayEntries.sort((a, b) => new Date(a.sortTime).getTime() - new Date(b.sortTime).getTime());
  }, [threadData]);

  // Validation & Limits for Composer
  const isConnected = selectedConfigId ? connectionStatusByConfigId[selectedConfigId] === true : false;
  const characterLimit =
    !selectedConfigId || isConnected ? REGULAR_MESSAGE_LIMIT : (connectionNoteLimitByConfigId[selectedConfigId] ?? 200);

  const currentLength = messageText.length;
  const isOverLimit = channelMode === "linkedin" && currentLength > characterLimit;

  const limitErrorMessage = isOverLimit
    ? isConnected
      ? "Message exceeds the 8,000-character limit for direct messages."
      : `Message exceeds the ${characterLimit}-character limit for connection notes. Shorten your message or use a connected profile.`
    : null;

  const resolvedFromEmail = (() => {
    if (!selectedConfigId || !emailsByConfigId[selectedConfigId]?.length) return null;
    const list = emailsByConfigId[selectedConfigId];
    if (selectedFromEmail && list.includes(selectedFromEmail)) return selectedFromEmail;
    return list[0] ?? null;
  })();

  const emailsForSelectedConfig =
    channelMode === "email" && selectedConfigId ? (emailsByConfigId[selectedConfigId] ?? []) : [];
  const emailsForSelectedConfigKey = emailsForSelectedConfig.join(",");

  useEffect(() => {
    if (channelMode !== "email" || !selectedConfigId) return;
    const list = emailsByConfigId[selectedConfigId];
    if (!list?.length) return;
    const first = list[0];
    setSelectedFromEmail((prev) => (prev && list.includes(prev) ? prev : first));
  }, [channelMode, selectedConfigId, emailsForSelectedConfigKey]); // emailsForSelectedConfigKey is stable; emailsByConfigId ref changes every render

  const hasMessage = messageText.trim().length > 0;

  const canSendEmail =
    channelMode === "email" &&
    leadQueryCode &&
    prospect?.id &&
    selectedConfigId &&
    resolvedFromEmail &&
    selectedRecipientAddress &&
    hasMessage &&
    !isSending &&
    !isEmailConfigLoading;

  const canSendLinkedIn =
    channelMode === "linkedin" &&
    leadQueryCode &&
    prospect?.id &&
    selectedConfigId &&
    selectedRecipientAddress &&
    hasMessage &&
    !isSending &&
    !isOverLimit &&
    !isConnectionLoading;

  const canSend = channelMode === "email" ? canSendEmail : canSendLinkedIn;

  const doSendLinkedIn = () => {
    if (!canSendLinkedIn || !leadQueryCode || !prospect?.id || !selectedConfigId || !selectedRecipientAddress) return;
    const recipientUsername = extractLinkedInUsername(selectedRecipientAddress);
    if (!recipientUsername) return;

    sendProspectLinkedInOutreach({
      leadId: leadQueryCode,
      persona_id: prospect.id,
      outreach_config_id: selectedConfigId,
      action: isConnected ? "message" : "connection_request",
      recipient_linkedin_username: recipientUsername,
      body: messageText.trim(),
    });
  };

  const doSendEmail = () => {
    if (
      !canSendEmail ||
      !leadQueryCode ||
      !prospect?.id ||
      !selectedConfigId ||
      !resolvedFromEmail ||
      !selectedRecipientAddress
    )
      return;

    sendProspectEmailOutreach({
      leadId: leadQueryCode,
      persona_id: prospect.id,
      outreach_config_id: selectedConfigId,
      to_email: selectedRecipientAddress,
      from_email: resolvedFromEmail,
      subject: emailSubject.trim(),
      body: `${messageText.trim().replace(/\n/g, "<br/>")}${messageHtml}`,
    });
  };

  const handleSendClick = () => {
    if (!canSend) return;

    const sendAction = channelMode === "email" ? doSendEmail : doSendLinkedIn;

    if (contact?.status === "running") {
      pendingSendActionRef.current = sendAction;
      setShowSequenceWarning(true);
    } else {
      sendAction();
    }
  };

  const handleSendConfirmContinue = () => {
    const action = pendingSendActionRef.current;
    pendingSendActionRef.current = null;
    setShowSequenceWarning(false);
    if (action) action();
  };

  const handleSendConfirmCancel = () => {
    pendingSendActionRef.current = null;
    setShowSequenceWarning(false);
  };

  useEffect(() => {
    if (isSendSuccess) {
      toast.success("Sent successfully.");
      setIsComposerOpen(false);
    }
  }, [isSendSuccess]);

  useEffect(() => {
    if (isSendError) {
      toast.error("Failed to send. Please try again.");
    }
  }, [isSendError]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Reset avatar error when contact or prospect changes so we retry image for new contact
  useEffect(() => {
    setHeaderAvatarError(false);
  }, [contact?.id, prospect?.id]);

  const isFocusedInEditable = () => {
    const el = document.activeElement;
    if (!el) return false;
    return (
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      (el instanceof HTMLElement && el.isContentEditable)
    );
  };

  // Keyboard navigation support
  useKeyPress("Escape", () => {
    if (open) onClose();
  });

  useKeyPress(
    "ArrowUp",
    () => {
      if (open && onPageDown && canGoDown) onPageDown();
    },
    { when: () => !isFocusedInEditable() }
  );

  useKeyPress(
    "ArrowDown",
    () => {
      if (open && onPageUp && canGoUp) onPageUp();
    },
    { when: () => !isFocusedInEditable() }
  );

  useEffect(() => {
    if (isComposerOpen && threadData?.data?.thread_items) {
      const threadItems = threadData.data.thread_items;
      const validItems = threadItems.filter(
        (i) => i.item_type !== "scheduled_condition" && i.item_type !== "scheduled"
      );
      validItems.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      const lastItem = validItems[0];
      const lastUserItem = validItems.find((i) => i.item_type !== "reply" && i.is_reply !== true);

      let inferredChannel: "email" | "linkedin" = "email";
      if (lastItem) {
        const itemChannel = deriveChannel(lastItem);
        if (itemChannel === "linkedin") inferredChannel = "linkedin";
      }

      setChannelMode(inferredChannel);

      if (inferredChannel === "email") {
        if (lastItem?.subject) {
          const lowerSubj = lastItem.subject.toLowerCase();
          setEmailSubject(lowerSubj.startsWith("re:") ? lastItem.subject : `Re: ${lastItem.subject}`);
        } else {
          setEmailSubject("");
        }

        if (lastItem && (lastItem.item_type === "reply" || lastItem.is_reply)) {
          const rawText =
            lastItem.metadata?.message_text || convertHtmlToPlainText(lastItem.content || lastItem.description || "");
          const { body } = parseEmailContent(rawText);
          const htmlContent = lastItem.body || body;

          if (htmlContent) {
            const dateStr = lastItem.created_at ? new Date(lastItem.created_at).toLocaleString() : "";
            const fromStr = lastItem.metadata?.from_email ? `&lt;${lastItem.metadata.from_email}&gt;` : "";

            const replyHeader = `<div dir="ltr">On ${dateStr} ${fromStr} wrote:<br></div>`;
            const formattedHistory = `\n\n\n${replyHeader}\n<blockquote class="gmail_quote" style="margin:0 0 0 .8ex;border-left:1px #ccc solid;padding-left:1ex">\n${htmlContent}\n</blockquote>`;
            updateMessageContent("", formattedHistory);
          } else {
            updateMessageContent("", "");
          }
        } else {
          updateMessageContent("", "");
        }

        if (lastUserItem?.metadata?.outreach_config_id) {
          setSelectedConfigId(lastUserItem.metadata.outreach_config_id);
          if (lastUserItem.metadata.from_email) {
            setSelectedFromEmail(lastUserItem.metadata.from_email);
          }
        } else if (outreachProfiles.length > 0) {
          setSelectedConfigId(outreachProfiles[0].id);
        }

        if (lastItem && (lastItem.item_type === "reply" || lastItem.is_reply) && lastItem.metadata?.from_email) {
          setSelectedRecipientAddress(lastItem.metadata.from_email);
        } else if (lastUserItem?.metadata?.to_email) {
          setSelectedRecipientAddress(lastUserItem.metadata.to_email);
        } else if (contactEmails.length > 0) {
          setSelectedRecipientAddress(contactEmails[0]);
        }
      } else {
        // LinkedIn
        if (lastUserItem?.metadata?.outreach_config_id) {
          setSelectedConfigId(lastUserItem.metadata.outreach_config_id);
        } else if (outreachProfiles.length > 0) {
          setSelectedConfigId(outreachProfiles[0].id);
        }

        if (contactLinkedins.length > 0) {
          setSelectedRecipientAddress(contactLinkedins[0]);
        }
        updateMessageContent("", "");
        setEmailSubject("");
      }
    } else if (!isComposerOpen) {
      updateMessageContent("", "");
      setEmailSubject("");
      setSelectedConfigId(null);
      setSelectedFromEmail(null);
      setSelectedRecipientAddress("");
    }
  }, [isComposerOpen, threadData, contactEmails, contactLinkedins, outreachProfiles, updateMessageContent]);

  // Scroll to bottom of messages when messages change or loading completes
  useEffect(() => {
    if (messagesContainerRef.current && !isThreadLoading && displayList.length > 0) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [displayList, isThreadLoading]);

  // Early return after all hooks have been called (React requires hooks to be in consistent order)
  if (!open) return null;

  // Guard against null contact to prevent race conditions during state updates
  if (!contact) return null;

  const handleChannelSwitch = (mode: "email" | "linkedin") => {
    setChannelMode(mode);
    if (mode === "email") {
      if (contactEmails.length > 0 && !contactEmails.includes(selectedRecipientAddress)) {
        setSelectedRecipientAddress(contactEmails[0]);
      }
    } else {
      if (contactLinkedins.length > 0 && !contactLinkedins.includes(selectedRecipientAddress)) {
        setSelectedRecipientAddress(contactLinkedins[0]);
      }
    }
  };

  return (
    <div className={Styles.outboxDetailDrawerOverlay} onClick={onClose}>
      <div className={Styles.outboxDetailDrawer} ref={drawerRef} onClick={(e) => e.stopPropagation()}>
        {/* Left Panel - Profile Card */}
        <div className={Styles.outboxDetailDrawerLeftPanel}>
          <div className={Styles.outboxDetailDrawerProfileCard}>
            {isLeadLoading ? (
              <>
                {/* Shimmer for Header */}
                <div className={Styles.outboxDetailDrawerHeader}>
                  <div className={Styles.outboxDetailDrawerHeaderLeft}>
                    <div className={Styles.outboxDetailDrawerProfilePicture}>
                      <div className={Styles.outboxDetailDrawerShimmerAvatar} />
                    </div>
                    <div className={Styles.outboxDetailDrawerHeaderInfo}>
                      <div className={Styles.outboxDetailDrawerShimmerName} />
                      <div className={Styles.outboxDetailDrawerShimmerCompany} />
                    </div>
                  </div>
                  <div className={Styles.outboxDetailDrawerContactButtons}>
                    <div className={Styles.outboxDetailDrawerShimmerButton} />
                    <div className={Styles.outboxDetailDrawerShimmerButton} />
                    <div className={Styles.outboxDetailDrawerShimmerButton} />
                  </div>
                </div>

                {/* Shimmer for Overview */}
                <div className={Styles.outboxDetailDrawerOverview}>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className={Styles.outboxDetailDrawerShimmerFieldRow}>
                      <div className={Styles.outboxDetailDrawerShimmerFieldIcon} />
                      <div className={Styles.outboxDetailDrawerShimmerFieldLabel} />
                      <div className={Styles.outboxDetailDrawerShimmerFieldValue} />
                    </div>
                  ))}
                </div>

                {/* Shimmer for Company Info */}
                <div className={Styles.outboxDetailDrawerCompanyInfo}>
                  <div className={Styles.outboxDetailDrawerShimmerSectionHeader} />
                  {[1, 2, 3].map((i) => (
                    <div key={i} className={Styles.outboxDetailDrawerShimmerFieldRow}>
                      <div className={Styles.outboxDetailDrawerShimmerFieldIcon} />
                      <div className={Styles.outboxDetailDrawerShimmerFieldLabel} />
                      <div className={Styles.outboxDetailDrawerShimmerFieldValue} />
                    </div>
                  ))}
                </div>

                {/* Shimmer for Contact Info */}
                <div className={Styles.outboxDetailDrawerContactInfo}>
                  <div className={Styles.outboxDetailDrawerShimmerSectionHeader} />
                  {[1, 2].map((i) => (
                    <div key={i} className={Styles.outboxDetailDrawerShimmerFieldRow}>
                      <div className={Styles.outboxDetailDrawerShimmerFieldIcon} />
                      <div className={Styles.outboxDetailDrawerShimmerFieldLabel} />
                      <div className={Styles.outboxDetailDrawerShimmerFieldValue} />
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className={Styles.outboxDetailDrawerHeader}>
                  <div className={Styles.outboxDetailDrawerHeaderLeft}>
                    <div className={Styles.outboxDetailDrawerProfilePicture}>
                      {showHeaderPhoto ? (
                        <img
                          src={headerPhotoUrl}
                          alt={displayContactName}
                          className={Styles.outboxDetailDrawerAvatarImage}
                          onError={() => setHeaderAvatarError(true)}
                        />
                      ) : (
                        <Avatar name={displayContactName} size="lg" className={Styles.outboxDetailDrawerAvatarImage} />
                      )}
                      <div className={Styles.outboxDetailDrawerProfileCheckmark}>
                        <svg viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" fill="#4c7ce5" />
                          <path d="M10 14.17L6.83 11L5.41 12.41L10 17L18 9L16.59 7.59L10 14.17Z" fill="white" />
                        </svg>
                      </div>
                    </div>

                    <div className={Styles.outboxDetailDrawerHeaderInfo}>
                      <h2 className={Styles.outboxDetailDrawerName}>{displayContactName}</h2>
                      <p className={Styles.outboxDetailDrawerCompany}>{displayCompanyName}</p>
                      {contactDesignation && (
                        <p className={Styles.outboxDetailDrawerDesignation}>{contactDesignation}</p>
                      )}
                    </div>
                  </div>

                  <div className={Styles.outboxDetailDrawerContactButtons}>
                    <button
                      className={Styles.outboxDetailDrawerContactIconButton}
                      aria-label="Email"
                      disabled={!primaryEmail}
                      onClick={handlePrimaryEmailClick}
                    >
                      <img src={GmailIcon} alt="Email" width="20" height="20" />
                    </button>
                    <button
                      className={Styles.outboxDetailDrawerContactIconButton}
                      aria-label="LinkedIn"
                      disabled={!primaryLinkedin}
                      onClick={handlePrimaryLinkedinClick}
                    >
                      <img src={LinkedInIcon} alt="LinkedIn" width="20" height="20" />
                    </button>
                    <button
                      className={Styles.outboxDetailDrawerContactIconButton}
                      aria-label="Phone"
                      disabled={!primaryPhone}
                      onClick={handlePrimaryPhoneClick}
                    >
                      <img src={PhoneIcon} alt="Phone" width="20" height="20" />
                    </button>
                  </div>
                </div>

                <div className={Styles.outboxDetailDrawerOverview}>
                  {overviewRows.map((row) => {
                    const Icon = row.icon;
                    const isPlayRow = row.key === "template";
                    const playColorSeed = leadData?.play?.id || row.value;
                    const playColorScheme = getPlayColorScheme(playColorSeed);
                    const PlayIcon = getIconForPlay(row.value);

                    return (
                      <div key={row.key} className={Styles.outboxDetailDrawerFieldRow}>
                        <div className={Styles.outboxDetailDrawerFieldLabelGroup}>
                          <div className={Styles.outboxDetailDrawerFieldIcon}>
                            <Icon size={14} />
                          </div>
                          <span className={Styles.outboxDetailDrawerFieldLabel}>{row.label}</span>
                        </div>
                        {isPlayRow ? (
                          <span className={Styles.outboxDetailDrawerPlayValue}>
                            <span
                              className={Styles.outboxDetailDrawerPlayIconBadge}
                              style={{ backgroundColor: playColorScheme.primary }}
                            >
                              <PlayIcon className={Styles.outboxDetailDrawerPlayIcon} size={10} strokeWidth={2.5} />
                            </span>
                            <span className={Styles.outboxDetailDrawerFieldValue}>{row.value}</span>
                          </span>
                        ) : (
                          <span className={Styles.outboxDetailDrawerFieldValue}>{row.value}</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className={Styles.outboxDetailDrawerCompanyInfo}>
                  <div
                    className={`${Styles.outboxDetailDrawerSectionHeader} ${Styles.outboxDetailDrawerSectionHeaderCentered}`}
                    onClick={() => setCompanyInfoExpanded(!companyInfoExpanded)}
                  >
                    <div className={Styles.outboxDetailDrawerSectionHeaderLeft}>
                      <span>COMPANY INFO</span>
                    </div>
                    <ChevronDown
                      size={16}
                      className={[
                        Styles.outboxDetailDrawerSectionHeaderChevron,
                        companyInfoExpanded ? Styles.outboxDetailDrawerSectionHeaderChevronExpanded : "",
                      ].join(" ")}
                    />
                  </div>
                  {companyInfoExpanded && (
                    <>
                      {companyInfoRows.map((row) => {
                        const Icon = row.icon;
                        return (
                          <div
                            key={row.key}
                            className={
                              row.multiline
                                ? Styles.outboxDetailDrawerFieldRowMultiline
                                : Styles.outboxDetailDrawerFieldRow
                            }
                          >
                            <div className={Styles.outboxDetailDrawerFieldLabelGroup}>
                              <div className={Styles.outboxDetailDrawerFieldIcon}>
                                <Icon size={14} />
                              </div>
                              <span className={Styles.outboxDetailDrawerFieldLabel}>{row.label}</span>
                            </div>
                            {row.multiline ? (
                              row.key === "reason" ? (
                                <CollapsibleMessage
                                  text={row.value}
                                  lines={3}
                                  lineHeight={20}
                                  btnText="See more"
                                  className={Styles.outboxDetailDrawerFieldValueMultiline}
                                />
                              ) : row.isHtml ? (
                                <div
                                  className={Styles.outboxDetailDrawerFieldValueMultiline}
                                  dangerouslySetInnerHTML={{ __html: row.value }}
                                />
                              ) : (
                                <p className={Styles.outboxDetailDrawerFieldValueMultiline}>{row.value}</p>
                              )
                            ) : row.key === "tags" ? (
                              <div className={Styles.outboxDetailDrawerTagsValue}>
                                {row.value
                                  .split("•")
                                  .map((part) => part.trim())
                                  .filter(Boolean)
                                  .map((part, index, parts) => (
                                    <span key={`${part}-${index}`} className={Styles.outboxDetailDrawerTagChip}>
                                      <span className={Styles.outboxDetailDrawerTagText}>{part}</span>
                                      {index < parts.length - 1 && <span className={Styles.outboxDetailDrawerTagDot} />}
                                    </span>
                                  ))}
                              </div>
                            ) : row.key === "company-name" && leadQueryCode ? (
                              <div className={Styles.outboxDetailDrawerCompanyNameValueWrap}>
                                <span className={Styles.outboxDetailDrawerCompanyNameValueText}>{row.value}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    onClose();
                                    navigate(`/dashboard/lead/${leadQueryCode}`);
                                  }}
                                  className={Styles.outboxDetailDrawerViewLeadButton}
                                  aria-label="Open lead details"
                                  title="Open lead details"
                                >
                                  <span className={Styles.outboxDetailDrawerViewLeadButtonText}>Open Details</span>
                                  <PanelRightOpen size={14} />
                                </button>
                              </div>
                            ) : (
                              <span className={Styles.outboxDetailDrawerFieldValue}>{row.value}</span>
                            )}
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>

                <div className={Styles.outboxDetailDrawerContactInfo}>
                  <div
                    className={`${Styles.outboxDetailDrawerSectionHeader} ${Styles.outboxDetailDrawerSectionHeaderCentered}`}
                    onClick={() => setContactInfoExpanded(!contactInfoExpanded)}
                  >
                    <div className={Styles.outboxDetailDrawerSectionHeaderLeft}>
                      <span>CONTACT INFO</span>
                    </div>
                    <ChevronDown
                      size={16}
                      className={[
                        Styles.outboxDetailDrawerSectionHeaderChevron,
                        contactInfoExpanded ? Styles.outboxDetailDrawerSectionHeaderChevronExpanded : "",
                      ].join(" ")}
                    />
                  </div>
                  {contactInfoExpanded && (
                    <div className={Styles.outboxDetailDrawerContactDetailsList}>
                      {contactRows.length ? (
                        contactRows.map((row) => {
                          const isExternal = row.href?.startsWith("http");
                          const linkProps = isExternal ? { target: "_blank", rel: "noopener noreferrer" as const } : {};
                          return (
                            <div key={row.id} className={Styles.outboxDetailDrawerContactRow}>
                              <div className={Styles.outboxDetailDrawerFieldLabelGroup}>
                                <div className={Styles.outboxDetailDrawerFieldIcon}>{row.icon}</div>
                                <span className={Styles.outboxDetailDrawerFieldLabel}>{row.label}</span>
                              </div>
                              {row.href ? (
                                <a
                                  href={row.href}
                                  className={Styles.outboxDetailDrawerContactLink}
                                  {...linkProps}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {row.value}
                                </a>
                              ) : (
                                <span className={Styles.outboxDetailDrawerContactLink}>{row.value}</span>
                              )}
                              <button
                                className={Styles.outboxDetailDrawerContactRowCopy}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopy(row.copyValue ?? row.value);
                                }}
                                aria-label={`Copy ${row.label}`}
                              >
                                <img src={CopyIcon} alt="Copy" />
                              </button>
                            </div>
                          );
                        })
                      ) : (
                        <div className={Styles.outboxDetailDrawerContactEmpty}>
                          No contact information available yet.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Panel - Thread/Chat */}
        <div className={Styles.outboxDetailDrawerRightPanel}>
          <div className={Styles.outboxDetailDrawerThreadHeader}>
            <h2 className={Styles.outboxDetailDrawerThreadTitle}>Thread</h2>
            <div className={Styles.outboxDetailDrawerThreadActions}>
              {(onPageUp || onPageDown) && (
                <div className={Styles.outboxDetailDrawerThreadNavGroup}>
                  <button
                    className={Styles.outboxDetailDrawerThreadNavBtn}
                    onClick={onPageDown}
                    disabled={!canGoDown}
                    aria-label="Previous contact"
                    title="Previous contact"
                  >
                    <img src={UpArrow} alt="up-arrow" className={Styles.outboxDetailDrawerThreadNavBtnIcon} />
                  </button>
                  <button
                    className={Styles.outboxDetailDrawerThreadNavBtn}
                    onClick={onPageUp}
                    disabled={!canGoUp}
                    aria-label="Next contact"
                    title="Next contact"
                  >
                    <img src={DownArrow} alt="down-arrow" className={Styles.outboxDetailDrawerThreadNavBtnIcon} />
                  </button>
                </div>
              )}
              <button className={Styles.outboxDetailDrawerHeaderClose} onClick={onClose} aria-label="Close drawer">
                <X />
              </button>
            </div>
          </div>

          <div className={Styles.outboxDetailDrawerMessages} ref={messagesContainerRef}>
            {isThreadLoading ? (
              <>
                {[1, 2, 3].map((i) => (
                  <div key={i} className={Styles.outboxDetailDrawerShimmerMessage}>
                    <div className={Styles.outboxDetailDrawerShimmerMessageAvatar} />
                    <div className={Styles.outboxDetailDrawerShimmerMessageBubble}>
                      <div className={Styles.outboxDetailDrawerShimmerMessageLine} />
                      <div className={Styles.outboxDetailDrawerShimmerMessageLine} />
                      <div className={Styles.outboxDetailDrawerShimmerMessageLine} />
                    </div>
                  </div>
                ))}
              </>
            ) : displayList.length === 0 ? (
              <div className={Styles.outboxDetailDrawerEmptyState}>
                <img
                  src={EmptyStateImage}
                  alt={emptyStateAltText}
                  className={Styles.outboxDetailDrawerEmptyStateImage}
                />
                <p className={Styles.outboxDetailDrawerEmptyStateText}>{emptyStateText}</p>
              </div>
            ) : (
              displayList.map((entry) => {
                if (entry.kind === "condition") {
                  const { item } = entry;
                  const successPath = item.condition_paths?.success;
                  const failurePath = item.condition_paths?.failure;

                  if (!successPath || !failurePath) return null;

                  return (
                    <div key={item.id} className={Styles.outboxDetailDrawerConditionContainer}>
                      <div className={Styles.outboxDetailDrawerConditionHeader}>
                        <GitBranch className={Styles.outboxDetailDrawerConditionIcon} size={16} />
                        <span className={Styles.outboxDetailDrawerConditionLabel}>{item.activity_type_label}</span>
                        {item.description && (
                          <span className={Styles.outboxDetailDrawerConditionDescription}>- {item.description}</span>
                        )}
                        <div className={Styles.outboxDetailDrawerConditionMeta}>
                          <span className={Styles.outboxDetailDrawerConditionTag}>Scheduled</span>
                          <span className={Styles.outboxDetailDrawerConditionTime}>
                            {formatRelativeTime(item.created_at)}
                          </span>
                        </div>
                      </div>
                      <div className={Styles.outboxDetailDrawerConditionBody}>
                        <ConditionBranchPreview label="If Yes" path={successPath} />
                        <ConditionBranchPreview label="If No" path={failurePath} />
                      </div>
                    </div>
                  );
                }

                const msg = entry.message;
                const isContact = msg.sender === "contact";
                const isEmail = msg.channel === "email";
                const recipientCount = msg.emailAddresses?.length ?? 0;
                const hasMultipleRecipients = isEmail && recipientCount > 1;
                const currentEmailIndex = emailIndices[msg.id] || 0;
                const currentEmailAddress =
                  hasMultipleRecipients && msg.emailAddresses
                    ? msg.emailAddresses[currentEmailIndex]
                    : msg.emailAddress;

                // Get the thread item corresponding to the current email index
                let currentItem: ThreadItemResponse | undefined;
                if (msg.itemsByEmail && hasMultipleRecipients && currentEmailIndex < msg.itemsByEmail.length) {
                  currentItem = msg.itemsByEmail[currentEmailIndex];
                } else if (msg.groupedItems && msg.groupedItems.length > 0) {
                  // Fallback to first item if no itemsByEmail mapping
                  currentItem = msg.groupedItems[0];
                }

                // Use the current item's data if available, otherwise fall back to message defaults
                const displayText = currentItem
                  ? currentItem.content || currentItem.metadata?.message_text || msg.text
                  : msg.text;
                const displayHtmlContent = currentItem?.body ?? currentItem?.content ?? msg.htmlContent;
                const displaySubject = currentItem?.subject || msg.subject;
                const displayTime = currentItem ? formatRelativeTime(currentItem.created_at) : msg.time;
                const displayTriggeredBy =
                  typeof currentItem?.metadata?.triggered_by === "string"
                    ? currentItem.metadata.triggered_by
                    : msg.triggeredBy;

                if (msg.sender === "contact") {
                  // Contact message (receiving)
                  const senderInfo = getSenderInfo(currentItem);
                  const senderName = senderInfo.name || displayContactName;
                  const senderEmail = senderInfo.email || "";

                  return (
                    <div
                      key={msg.id}
                      className={`${Styles.outboxDetailDrawerMessage} ${Styles.outboxDetailDrawerMessageContact}`}
                    >
                      <div className={Styles.outboxDetailDrawerAvatar}>
                        <SenderTooltip name={senderInfo.name} email={senderInfo.email} placement="right">
                          <Avatar
                            name={senderName || senderEmail || displayContactName}
                            size="sm"
                            src={showHeaderPhoto ? headerPhotoUrl : undefined}
                          />
                        </SenderTooltip>
                        {msg.channel === "linkedin" && (
                          <div className={Styles.outboxDetailDrawerLinkedinBadge}>
                            <img
                              src={LinkedInIcon}
                              alt="LinkedIn"
                              className={Styles.outboxDetailDrawerLinkedinBadgeIcon}
                            />
                          </div>
                        )}
                      </div>
                      <div className={`${Styles.outboxDetailDrawerBubble} ${Styles.outboxDetailDrawerBubbleContact}`}>
                        {isEmail && currentEmailAddress && (
                          <div className={Styles.outboxDetailDrawerBubbleHeader}>
                            {msg.channel === "email" ? (
                              <img src={GmailIcon} alt="Email" className={Styles.outboxDetailDrawerBubbleHeaderIcon} />
                            ) : msg.channel === "linkedin" ? (
                              <img
                                src={LinkedInIcon}
                                alt="LinkedIn"
                                className={Styles.outboxDetailDrawerBubbleHeaderIcon}
                              />
                            ) : null}
                            <span className={Styles.outboxDetailDrawerBubbleHeaderText}>
                              {isContact ? "From" : "To"}: {currentEmailAddress}
                            </span>
                            {hasMultipleRecipients && msg.emailAddresses && (
                              <div className={Styles.outboxDetailDrawerEmailPagination}>
                                <button
                                  className={Styles.outboxDetailDrawerEmailNavBtn}
                                  onClick={() => handleEmailNavigation(msg.id, "prev", recipientCount)}
                                  disabled={currentEmailIndex === 0}
                                  aria-label="Previous email"
                                >
                                  <ChevronLeft size={14} />
                                </button>
                                <span className={Styles.outboxDetailDrawerEmailPageInfo}>
                                  {currentEmailIndex + 1} of {recipientCount}
                                </span>
                                <button
                                  className={Styles.outboxDetailDrawerEmailNavBtn}
                                  onClick={() => handleEmailNavigation(msg.id, "next", recipientCount)}
                                  disabled={currentEmailIndex === recipientCount - 1}
                                  aria-label="Next email"
                                >
                                  <ChevronRight size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                        {isEmail && displaySubject && (
                          <div className={Styles.outboxDetailDrawerEmailSubject}>Subject: {displaySubject}</div>
                        )}
                        <div
                          className={Styles.outboxDetailDrawerMessageContent}
                          dangerouslySetInnerHTML={{
                            __html: sanitizeMessageBodyHtml(displayHtmlContent || displayText),
                          }}
                        />
                        <div className={Styles.outboxDetailDrawerMeta}>
                          <Icon icon="icon-park-outline:message" width={14} height={14} />
                          <span>{displayTime}</span>
                          {msg.showReply && (
                            <button className={Styles.outboxDetailDrawerReplyBtn}>
                              <svg viewBox="0 0 24 24" fill="none" width="14" height="14">
                                <path
                                  d="M21 11.5C21.0034 12.8199 20.6951 14.1219 20.1 15.3C19.3944 16.7118 18.3098 17.8992 16.9674 18.7293C15.6251 19.5594 14.0782 19.9994 12.5 20C11.1801 20.0035 9.87812 19.6951 8.7 19.1L3 21L4.9 15.3C4.30493 14.1219 3.99656 12.8199 4 11.5C4.00061 9.92179 4.44061 8.37488 5.27072 7.03258C6.10083 5.69028 7.28825 4.6056 8.7 3.90003C9.87812 3.30496 11.1801 2.99659 12.5 3.00003H13C15.0843 3.11502 17.053 3.99479 18.5291 5.47089C20.0052 6.94699 20.885 8.91568 21 11V11.5Z"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              Reply
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  // User message (sending) - light blue
                  const senderInfo = getSenderInfo(currentItem);
                  const senderName = senderInfo.name || "Recepto";
                  const senderEmail = senderInfo.email || "";

                  return (
                    <div
                      key={msg.id}
                      className={`${Styles.outboxDetailDrawerMessage} ${Styles.outboxDetailDrawerMessageUser}`}
                    >
                      <div className={`${Styles.outboxDetailDrawerBubble} ${Styles.outboxDetailDrawerBubbleUser}`}>
                        {isEmail && currentEmailAddress && (
                          <div className={Styles.outboxDetailDrawerBubbleHeader}>
                            {msg.channel === "email" ? (
                              <img src={GmailIcon} alt="Email" className={Styles.outboxDetailDrawerBubbleHeaderIcon} />
                            ) : msg.channel === "linkedin" ? (
                              <img
                                src={LinkedInIcon}
                                alt="LinkedIn"
                                className={Styles.outboxDetailDrawerBubbleHeaderIcon}
                              />
                            ) : null}
                            <span className={Styles.outboxDetailDrawerBubbleHeaderText}>
                              {isContact ? "From" : "To"}: {currentEmailAddress}
                            </span>
                            {hasMultipleRecipients && msg.emailAddresses && (
                              <div className={Styles.outboxDetailDrawerEmailPagination}>
                                <button
                                  className={Styles.outboxDetailDrawerEmailNavBtn}
                                  onClick={() => handleEmailNavigation(msg.id, "prev", recipientCount)}
                                  disabled={currentEmailIndex === 0}
                                  aria-label="Previous email"
                                >
                                  <ChevronLeft size={14} />
                                </button>
                                <span className={Styles.outboxDetailDrawerEmailPageInfo}>
                                  {currentEmailIndex + 1} of {recipientCount}
                                </span>
                                <button
                                  className={Styles.outboxDetailDrawerEmailNavBtn}
                                  onClick={() => handleEmailNavigation(msg.id, "next", recipientCount)}
                                  disabled={currentEmailIndex === recipientCount - 1}
                                  aria-label="Next email"
                                >
                                  <ChevronRight size={14} />
                                </button>
                              </div>
                            )}
                            {displayTriggeredBy && (
                              <div className={Styles.outboxDetailDrawerBubbleHeaderManuallySent}>
                                <Send size={12} className={Styles.outboxDetailDrawerManuallySentSendIcon} />
                                <span className={Styles.outboxDetailDrawerManuallySentTag}>Manually sent</span>
                                <InfoIcon
                                  tooltip={
                                    displayTriggeredBy
                                      ? `Sent via ${displayTriggeredBy}. This was skipped sequence due to manual intervention.`
                                      : "This was skipped sequence due to manual intervention."
                                  }
                                  size={14}
                                  className={Styles.outboxDetailDrawerManuallySentInfoIcon}
                                  placement="top"
                                />
                              </div>
                            )}
                          </div>
                        )}
                        {isEmail && displaySubject && (
                          <div className={Styles.outboxDetailDrawerEmailSubject}>Subject: {displaySubject}</div>
                        )}
                        <div
                          className={Styles.outboxDetailDrawerMessageContent}
                          dangerouslySetInnerHTML={{
                            __html: sanitizeMessageBodyHtml(displayHtmlContent || displayText),
                          }}
                        />
                        <div className={`${Styles.outboxDetailDrawerMeta} ${Styles.outboxDetailDrawerMetaRight}`}>
                          <Icon icon="icon-park-outline:message" width={14} height={14} />
                          <span>Sent</span>
                          <span className={Styles.outboxDetailDrawerMetaDot} />
                          <span>{displayTime}</span>
                        </div>
                      </div>
                      <div className={Styles.outboxDetailDrawerAvatar}>
                        <SenderTooltip name={senderInfo.name} email={senderInfo.email} placement="left">
                          <Avatar name={senderName || senderEmail || "Recepto"} size="sm" />
                        </SenderTooltip>
                      </div>
                    </div>
                  );
                }
              })
            )}
          </div>

          {/* Input Footer */}
          <div
            className={[Styles.outboxDetailDrawerComposer, isComposerOpen ? Styles.outboxDetailDrawerComposerOpen : ""]
              .filter(Boolean)
              .join(" ")}
          >
            {!isComposerOpen ? (
              <div className={Styles.outboxDetailDrawerFooter} onClick={() => setIsComposerOpen(true)}>
                <button type="button" className={Styles.outboxDetailDrawerFooterIcon}>
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div className={Styles.outboxDetailDrawerInputMock}>Reply to {displayContactName}...</div>
                <button type="button" className={Styles.outboxDetailDrawerChannelBtn}>
                  {channelMode === "email" ? (
                    <>
                      <Mail size={16} color="#4c7ce5" /> Email <ChevronDown size={14} />
                    </>
                  ) : (
                    <>
                      <Linkedin size={16} color="#0a66c2" /> LinkedIn <ChevronDown size={14} />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className={Styles.outboxDetailDrawerComposerExpanded}>
                <div className={Styles.outboxDetailDrawerComposerHeader}>
                  {channelMode === "email" ? (
                    <div className={Styles.outboxDetailDrawerComposerHeaderRow}>
                      <FromSenderSelector
                        value={selectedConfigId}
                        onChange={setSelectedConfigId}
                        platformConnectedByConfigId={emailPlatformConnectedByConfigId}
                        emailsByConfigId={emailsByConfigId}
                        selectedFromEmail={selectedFromEmail}
                        onFromEmailChange={setSelectedFromEmail}
                        connectionStatusLoading={isEmailConfigLoading}
                      />
                    </div>
                  ) : (
                    <div className={Styles.outboxDetailDrawerComposerHeaderRow}>
                      <FromSenderSelector
                        value={selectedConfigId}
                        onChange={setSelectedConfigId}
                        platformConnectedByConfigId={platformConnectedByConfigId}
                        connectionStatusByConfigId={connectionStatusByConfigId}
                        connectionCheckFailedByConfigId={connectionCheckFailedByConfigId}
                        premiumStatusByConfigId={premiumStatusByConfigId}
                        connectionStatusLoading={isConnectionLoading}
                      />
                    </div>
                  )}

                  <div className={Styles.outboxDetailDrawerComposerHeaderRow}>
                    <div className={Styles.outboxDetailDrawerComposerLabel}>
                      <span className={Styles.outboxDetailDrawerComposerLabelText}>To:</span>
                      <Avatar name={displayContactName} size="xs" className={Styles.outboxDetailDrawerComposerAvatar} />
                    </div>
                    {channelMode === "email" ? (
                      <select
                        className={Styles.outboxDetailDrawerComposerSelect}
                        value={selectedRecipientAddress}
                        onChange={(e) => setSelectedRecipientAddress(e.target.value)}
                      >
                        {contactEmails.map((email) => (
                          <option key={email} value={email}>
                            {email}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        className={Styles.outboxDetailDrawerComposerSelect}
                        value={selectedRecipientAddress}
                        onChange={(e) => setSelectedRecipientAddress(e.target.value)}
                      >
                        {contactLinkedins.map((url) => (
                          <option key={url} value={url}>
                            {trimDisplayUrl(url)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {channelMode === "email" && (
                    <div className={Styles.outboxDetailDrawerComposerHeaderRow}>
                      <div className={Styles.outboxDetailDrawerComposerLabel}>
                        <span className={Styles.outboxDetailDrawerComposerLabelText}>Subject:</span>
                      </div>
                      <input
                        type="text"
                        className={Styles.outboxDetailDrawerComposerSubject}
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder="Re: ..."
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    className={Styles.outboxDetailDrawerComposerClose}
                    onClick={() => setIsComposerOpen(false)}
                    aria-label="Close composer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className={Styles.outboxDetailDrawerComposerBody}>
                  <textarea
                    className={Styles.outboxDetailDrawerComposerTextarea}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={channelMode === "email" ? "Write your reply..." : "Write a message..."}
                    disabled={isSending}
                  />
                  {channelMode === "email" && messageHtml && (
                    <div className={Styles.outboxDetailDrawerComposerQuoteSection}>
                      {!showQuotedText ? (
                        <button
                          type="button"
                          className={Styles.outboxDetailDrawerComposerQuoteToggle}
                          onClick={() => setShowQuotedText(true)}
                          title="Show trimmed content"
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M6 12H6.01M12 12H12.01M18 12H18.01"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ) : (
                        <div className={Styles.outboxDetailDrawerComposerHtmlPreview}>
                          <div
                            className={Styles.outboxDetailDrawerComposerHtmlPreviewContent}
                            dangerouslySetInnerHTML={{ __html: messageHtml }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                  {channelMode === "linkedin" && selectedConfigId && (
                    <div className={Styles.outboxDetailDrawerCharCountRow}>
                      <span
                        className={
                          isOverLimit ? Styles.outboxDetailDrawerCharCountOver : Styles.outboxDetailDrawerCharCount
                        }
                      >
                        {currentLength} / {characterLimit.toLocaleString()}
                      </span>
                      {limitErrorMessage && <p className={Styles.outboxDetailDrawerLimitError}>{limitErrorMessage}</p>}
                    </div>
                  )}
                </div>

                <div className={Styles.outboxDetailDrawerComposerFooterActions}>
                  <div className={Styles.outboxDetailDrawerChannelTabs}>
                    <button
                      type="button"
                      className={[
                        Styles.outboxDetailDrawerChannelTab,
                        channelMode === "email" ? Styles.outboxDetailDrawerChannelTabActive : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => handleChannelSwitch("email")}
                      disabled={contactEmails.length === 0}
                    >
                      <img src={GmailIcon} alt="Email" className={Styles.outboxDetailDrawerChannelTabIcon} /> Email
                    </button>
                    <button
                      type="button"
                      className={[
                        Styles.outboxDetailDrawerChannelTab,
                        channelMode === "linkedin" ? Styles.outboxDetailDrawerChannelTabActive : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => handleChannelSwitch("linkedin")}
                      disabled={contactLinkedins.length === 0}
                    >
                      <img src={LinkedInIcon} alt="LinkedIn" className={Styles.outboxDetailDrawerChannelTabIcon} />{" "}
                      LinkedIn
                    </button>
                  </div>

                  <button
                    type="button"
                    className={[
                      Styles.outboxDetailDrawerSendActionButton,
                      !canSend ? Styles.outboxDetailDrawerSendActionButtonDisabled : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={handleSendClick}
                    disabled={!canSend}
                  >
                    <Send size={14} />
                    {isSending ? "Sending..." : "Send"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog
        open={showSequenceWarning}
        onOpenChange={(open) => {
          if (!open) pendingSendActionRef.current = null;
          setShowSequenceWarning(open);
        }}
      >
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle icon={<AlertCircle size={24} />}>Confirm Send In Running Sequence</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <DialogDescription>
              This lead is in a running sequence. Sending this message would skip them from it. Do you want to continue?
            </DialogDescription>
          </DialogBody>
          <DialogFooter>
            <button
              type="button"
              className={Styles.outboxDetailDrawerConfirmCancelBtn}
              onClick={handleSendConfirmCancel}
            >
              Cancel
            </button>
            <button
              type="button"
              className={Styles.outboxDetailDrawerConfirmContinueBtn}
              onClick={handleSendConfirmContinue}
            >
              {channelMode === "email" ? "Send email" : "Send message"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OutboxDetailDrawer;
