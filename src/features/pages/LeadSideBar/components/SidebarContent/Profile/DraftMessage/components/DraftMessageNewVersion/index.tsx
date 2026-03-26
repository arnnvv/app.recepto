import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { mapOutreachConfigsToAccounts, useAutoSelectSenderAccount } from "@utils/services/outreach";
import { AnimatePresence, motion } from "framer-motion";
import Styles from "./index.module.scss";
import { useAppSelector } from "@app/store";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useFetchOutreachConfigsQuery } from "@app/services/api/backend";
import {
  useRequestLeadOpeningNoteMutation,
  useSendProspectEmailOutreachMutation,
  useSendProspectLinkedInOutreachMutation,
} from "@app/services/api/backend/leads";
import { useLeadLinkQuery } from "@services/api/backend/leads";
import { useEmailDraftConfigs } from "@app/hooks/use-email-draft-configs";
import {
  useLinkedInDraftConfigs,
  CONNECTION_NOTE_LIMIT_STANDARD,
  INMAIL_BODY_LIMIT,
  INMAIL_SUBJECT_LIMIT,
  REGULAR_MESSAGE_LIMIT,
} from "@app/hooks/use-linkedin-draft-configs";
import { getDisplayName, extractLinkedInUsername } from "@utils/data-utils/leads";
import Avatar from "@components/Avatar";
import OutreachStatusIcon from "@components/OutreachStatusIcon";
import { getOutreachStatusEntries } from "@utils/outreach-status";
import type { OutreachStatusPresentation } from "@utils/outreach-status";
import { getPlayColorScheme } from "@utils/color-scheme";
import type { EnrichedPersona } from "@app/types";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import type { SenderWizardMode } from "../../types";
import { SenderAccountSetupGlassWizard } from "./components/SenderAccountSetupGlassWizard";
import GmailIcon from "@app/assets/icons/new/gmail.svg";
import LinkedInIcon from "@app/assets/icons/new/linkedin-blue.svg";
import LinkedInIconGray from "@app/assets/icons/new/linkedin-dark-gray.svg";
import { showToast } from "@app/components/CustomToast";

const LINKEDIN_PREMIUM_IMG = "/images/linkedinprem.png";
const LINKEDIN_SALESNAV_IMG = "/images/salesnav.png";

const TONES = [
  { label: "Casual", value: "Casual", image: "/images/image-gen1.png" },
  { label: "Consise", value: "Concise", image: "/images/image-gen2.png" },
  { label: "Less Salesy", value: "Less Salesy", image: "/images/image-gen3.png" },
];
const AVATAR_COLORS = ["#4F6EF7", "#E2735A", "#52A882", "#9B6EF7", "#2DB96B"];

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

type ContactItem = { id: string; name: string; title: string; avatar: string; color: string; profilePic?: string };

function mapEnrichedContactsToItems(enrichedContacts: EnrichedPersona[]): ContactItem[] {
  return enrichedContacts.map((c, i) => {
    const name = getDisplayName({
      first_name: c?.profile?.first_name,
      middle_name: c?.profile?.middle_name,
      last_name: c?.profile?.last_name,
      linkedin: c?.profile?.contact?.verified_social_profiles?.find((p) => p.platform === "linkedin")?.url,
      x: c?.profile?.contact?.verified_social_profiles?.find((p) => p.platform === "X")?.url,
    });
    const designation = c?.profile?.current_employment?.designation ?? "";
    const initials = getInitials(name);
    const color = AVATAR_COLORS[i % AVATAR_COLORS.length];
    return { id: c.id, name, title: designation, avatar: initials, color, profilePic: c.profile?.images?.[0] };
  });
}

function getAvailableMethodsForContact(contact: EnrichedPersona): { id: string; value: string }[] {
  const methods: { id: string; value: string }[] = [];
  if (contact.profile?.contact?.verified_emails?.length) {
    methods.push({ id: "email", value: contact.profile.contact.verified_emails[0] });
  }
  const linkedinProfile = contact.profile?.contact?.verified_social_profiles?.find(
    (p) => p.platform?.toLowerCase() === "linkedin"
  );
  if (linkedinProfile) {
    methods.push({ id: "linkedin", value: linkedinProfile.url || linkedinProfile.username || "" });
  }
  return methods;
}

const Icon = ({ name, size = 16, color = "currentColor" }: { name: string; size?: number; color?: string }) => {
  if (name === "mail") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-10 7L2 7" />
      </svg>
    );
  }
  if (name === "linkedin") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    );
  }
  if (name === "x") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </svg>
    );
  }
  if (name === "copy") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
      </svg>
    );
  }
  if (name === "send") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </svg>
    );
  }
  if (name === "plus") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12h14" />
        <path d="M12 5v14" />
      </svg>
    );
  }
  if (name === "search") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    );
  }
  if (name === "chevronDown") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    );
  }
  if (name === "check") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (name === "alert-circle") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    );
  }
  if (name === "reconnect") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
      </svg>
    );
  }
  if (name === "premium") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M12 2L9 8l-7 1 5 5-1 7 6-3 6 3-1-7 5-5-7-1-3-6z" />
      </svg>
    );
  }
  if (name === "sales-navigator") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 5l2 7-2 5-2-7 2-5" />
      </svg>
    );
  }
  if (name === "degree-1st") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    );
  }
  if (name === "settings") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    );
  }
  return null;
};

type DraftMessageNewVersionProps = {
  enrichedContacts: EnrichedPersona[];
  shortCode: string;
  leadId: string;
  onClose: () => void;
  initialMethod?: "email" | "linkedin";
  outreachStatus?: Record<string, string> | null;
};

export const DraftMessageNewVersion = ({
  enrichedContacts,
  shortCode,
  leadId,
  onClose,
  initialMethod,
  outreachStatus,
}: DraftMessageNewVersionProps) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id ?? "";
  const { copyToClipboard } = useCopyToClipboard();

  const contacts = useMemo(() => mapEnrichedContactsToItems(enrichedContacts), [enrichedContacts]);

  const outreachStatusEntries = useMemo(() => getOutreachStatusEntries(outreachStatus ?? null), [outreachStatus]);

  const getOutreachStatusForContact = useCallback(
    (personaId: string | undefined, index: number): OutreachStatusPresentation | null => {
      if (!outreachStatusEntries.length) return null;
      if (personaId) {
        const entry = outreachStatusEntries.find((e) => e.personaId === personaId);
        return entry?.status ?? null;
      }
      return outreachStatusEntries[index]?.status ?? null;
    },
    [outreachStatusEntries]
  );

  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<{ id: string; value: string } | null>(null);
  const [selectedOutreachConfigId, setSelectedOutreachConfigId] = useState<string | null>(null);
  const [generatedText, setGeneratedText] = useState("");
  const [editableMessage, setEditableMessage] = useState("");
  const [generating, setGenerating] = useState(false);
  const [selectedTone, setSelectedTone] = useState<string | null>(null);
  const [senderWizard, setSenderWizard] = useState<{ mode: SenderWizardMode; initialConfigId: string | null } | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const pendingKeyRef = useRef<string | null>(null);
  const [showSenderDropdown, setShowSenderDropdown] = useState(false);
  const [shakeMethod, setShakeMethod] = useState(false);
  const [shakeSender, setShakeSender] = useState(false);
  const [loadingTone, setLoadingTone] = useState<string | null>(null);
  const [senderSearchQuery, setSenderSearchQuery] = useState("");
  const [sequenceRemovalAcknowledged, setSequenceRemovalAcknowledged] = useState(true);
  const [showSentSuccess, setShowSentSuccess] = useState(false);
  const [lastSentType, setLastSentType] = useState<
    "email" | "linkedin_message" | "linkedin_connection_request" | "linkedin_inmail" | null
  >(null);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [emailSubject, setEmailSubject] = useState("");
  const [inmailSubject, setInmailSubject] = useState("");
  const [linkedInAction, setLinkedInAction] = useState<"message" | "connection_request" | "inmail">("message");

  useEffect(() => {
    if (contacts.length > 0 && !selectedContactId) setSelectedContactId(contacts[0].id);
  }, [contacts, selectedContactId]);

  useEffect(() => {
    if (selectedContactId && selectedMethod) {
      setSelectedOutreachConfigId(null);
    }
    setGeneratedText("");
    setEditableMessage("");
    setEmailSubject("");
    setInmailSubject("");
    setSelectedTone(null);
    setSequenceRemovalAcknowledged(true);
    setShowSentSuccess(false);
    setLastSentType(null);
    setLinkedInAction("message");
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }, [selectedContactId, selectedMethod]);

  const selectedContact = contacts.find((c) => c.id === selectedContactId);
  const enrichedContact = enrichedContacts.find((c) => c.id === selectedContactId);
  const availableMethods = useMemo(
    () => (enrichedContact ? getAvailableMethodsForContact(enrichedContact) : []),
    [enrichedContact]
  );

  useEffect(() => {
    if (initialMethod && selectedContactId && !selectedMethod && availableMethods.length > 0) {
      const m = availableMethods.find((x) => x.id === initialMethod);
      if (m) setSelectedMethod(m);
    }
  }, [initialMethod, selectedContactId, selectedMethod, availableMethods]);

  const isEmail = selectedMethod?.id === "email";
  const isLinkedIn = selectedMethod?.id === "linkedin";

  const { data: outreachConfigs = [], refetch: refetchConfigs } = useFetchOutreachConfigsQuery(
    { companyId },
    { skip: !companyId }
  );
  const configIds = useMemo(() => outreachConfigs.map((c) => c.id), [outreachConfigs]);

  const { platformConnectedByConfigId: emailPlatformConnected, emailsByConfigId } = useEmailDraftConfigs(configIds);

  const prospectFirstName = selectedContact?.name?.trim().split(/\s+/)[0] ?? "";
  const prospectLinkedInUsername = useMemo(() => {
    if (selectedMethod?.id !== "linkedin" || !selectedMethod?.value) return null;
    return extractLinkedInUsername(selectedMethod.value);
  }, [selectedMethod?.id, selectedMethod?.value]);

  const {
    platformConnectedByConfigId: linkedInPlatformConnected,
    premiumStatusByConfigId,
    connectionStatusByConfigId,
    connectionNoteLimitByConfigId,
    inmailCreditsByConfigId,
    isLoading: linkedInConfigLoading,
  } = useLinkedInDraftConfigs(configIds, prospectFirstName, prospectLinkedInUsername);

  const inmailCredits = selectedOutreachConfigId ? inmailCreditsByConfigId[selectedOutreachConfigId] : undefined;

  const linkedInBodyLimit = useMemo(() => {
    if (!isLinkedIn) return REGULAR_MESSAGE_LIMIT;
    if (linkedInAction === "connection_request") {
      return connectionNoteLimitByConfigId[selectedOutreachConfigId ?? ""] ?? CONNECTION_NOTE_LIMIT_STANDARD;
    }
    if (linkedInAction === "inmail") return INMAIL_BODY_LIMIT;
    return REGULAR_MESSAGE_LIMIT;
  }, [isLinkedIn, linkedInAction, selectedOutreachConfigId, connectionNoteLimitByConfigId]);

  const accounts = useMemo(
    () =>
      mapOutreachConfigsToAccounts(
        outreachConfigs,
        emailPlatformConnected,
        linkedInPlatformConnected,
        emailsByConfigId ?? {},
        isEmail
      ),
    [outreachConfigs, emailPlatformConnected, linkedInPlatformConnected, emailsByConfigId, isEmail]
  );

  const filteredAccounts = useMemo(() => {
    let list = accounts;
    if (selectedMethod?.id === "email") {
      list = list.filter((a) => a.hasEmail);
    } else if (selectedMethod?.id === "linkedin") {
      list = list.filter((a) => a.hasLinkedIn);
    }
    if (senderSearchQuery) {
      const lower = senderSearchQuery.toLowerCase();
      list = list.filter((a) => a.name.toLowerCase().includes(lower) || a.email.toLowerCase().includes(lower));
    }
    return list;
  }, [accounts, selectedMethod?.id, senderSearchQuery]);

  const selectedAccount = accounts.find((a) => a.id === selectedOutreachConfigId);

  useAutoSelectSenderAccount({
    accounts: filteredAccounts,
    selectedAccountId: selectedOutreachConfigId,
    setSelectedAccountId: setSelectedOutreachConfigId,
    isEmailMode: isEmail,
    isLinkedInMode: isLinkedIn,
    connectionStatusByConfigId,
    connectionStatusLoading: linkedInConfigLoading,
  });

  const availableLinkedInActions = useMemo((): Array<"message" | "connection_request" | "inmail"> => {
    if (!isLinkedIn || !selectedOutreachConfigId) return ["message"];
    const isConnected = connectionStatusByConfigId[selectedOutreachConfigId] === true;
    const premiumStatus = premiumStatusByConfigId[selectedOutreachConfigId];
    const hasInmailAccess = premiumStatus === "premium" || premiumStatus === "sales_navigator";

    if (isConnected) return ["message"];
    if (hasInmailAccess) return ["connection_request", "inmail"];
    return ["connection_request"];
  }, [isLinkedIn, selectedOutreachConfigId, connectionStatusByConfigId, premiumStatusByConfigId]);

  useEffect(() => {
    if (isLinkedIn && availableLinkedInActions.length > 0 && !availableLinkedInActions.includes(linkedInAction)) {
      setLinkedInAction(availableLinkedInActions[0]);
    }
  }, [isLinkedIn, availableLinkedInActions, linkedInAction]);

  const { data: leadDetails } = useLeadLinkQuery({ short_code: shortCode ?? "" });

  const runningSequenceName = leadDetails?.campaign?.type === "automated" ? (leadDetails.campaign.name ?? null) : null;
  const [requestLeadOpeningNote, { data: openingNote, isLoading: isLoadingOpeningNote }] =
    useRequestLeadOpeningNoteMutation();
  const [sendProspectEmailOutreach, { isLoading: isSendingEmail }] = useSendProspectEmailOutreachMutation();
  const [sendProspectLinkedInOutreach, { isLoading: isSendingLinkedIn }] = useSendProspectLinkedInOutreachMutation();
  const isSending = isSendingEmail || isSendingLinkedIn;

  const handleGenerate = useCallback(
    (tone: string) => {
      if (!selectedMethod) {
        setShakeMethod(true);
        setTimeout(() => setShakeMethod(false), 500);
        return;
      }
      if (!selectedContactId || !shortCode || !leadId) return;

      setSelectedTone(tone);
      setGenerating(true);
      setLoadingTone(tone);
      setGeneratedText("");

      const openingNotePlatform =
        isLinkedIn && linkedInAction
          ? linkedInAction === "connection_request"
            ? "linkedin_connection"
            : linkedInAction === "inmail"
              ? "linkedin_inmail"
              : "linkedin_message"
          : selectedMethod.id;
      const apiCacheKey = `${selectedContactId}:${openingNotePlatform}:${selectedMethod.value}`;
      const cached = leadDetails?.opening_notes?.[apiCacheKey] as any;
      if (cached) {
        setTimeout(() => {
          if (typeof cached === "object" && "subject" in cached && "body" in cached) {
            if (isEmail) {
              setEmailSubject(cached.subject);
              setEditableMessage(cached.body);
              setGeneratedText(cached.body);
            } else if (linkedInAction === "inmail") {
              setInmailSubject(cached.subject);
              setEditableMessage(cached.body);
              setGeneratedText(cached.body);
            } else {
              setEditableMessage(cached.body);
              setGeneratedText(cached.body);
            }
          } else {
            const text = typeof cached === "string" ? cached : String(cached);
            setEditableMessage(text);
            setGeneratedText(text);
          }
          setGenerating(false);
          setLoadingTone(null);
        }, 800);
        return;
      }

      const key = `${selectedContactId}:${openingNotePlatform}:${selectedMethod.value}:${selectedOutreachConfigId ?? ""}`;
      pendingKeyRef.current = key;
      requestLeadOpeningNote({
        short_code: shortCode,
        lead_id: leadId,
        contact: selectedMethod.value,
        persona_id: selectedContactId,
        platform: openingNotePlatform,
        tone,
      });
    },
    [
      selectedContactId,
      selectedMethod,
      selectedOutreachConfigId,
      shortCode,
      leadId,
      leadDetails?.opening_notes,
      isLinkedIn,
      linkedInAction,
      isEmail,
      requestLeadOpeningNote,
    ]
  );

  useEffect(() => {
    if (!openingNote || isLoadingOpeningNote) return;
    const key = pendingKeyRef.current;
    if (key) {
      if (typeof openingNote === "object" && "subject" in openingNote && "body" in openingNote) {
        if (isEmail) {
          setEmailSubject(openingNote.subject);
          setEditableMessage(openingNote.body);
          setGeneratedText(openingNote.body);
        } else if (linkedInAction === "inmail") {
          setInmailSubject(openingNote.subject);
          setEditableMessage(openingNote.body);
          setGeneratedText(openingNote.body);
        } else {
          setEditableMessage(openingNote.body);
          setGeneratedText(openingNote.body);
        }
      } else {
        const text = typeof openingNote === "string" ? openingNote : String(openingNote);
        setGeneratedText(text);
        setEditableMessage(text);
      }
    }
    pendingKeyRef.current = null;
    setGenerating(false);
    setLoadingTone(null);
  }, [openingNote, isLoadingOpeningNote, isEmail, linkedInAction]);

  const handleCopy = useCallback(() => {
    const text = editableMessage || generatedText;
    if (text) {
      copyToClipboard(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast.success("Copied to clipboard", "Success");
    } else {
      showToast.info("Generate a message first to copy", "Info");
    }
  }, [editableMessage, generatedText, copyToClipboard]);

  const resolvedFromEmail = useMemo(() => {
    if (!selectedOutreachConfigId || !emailsByConfigId?.[selectedOutreachConfigId]?.length) return null;
    return emailsByConfigId[selectedOutreachConfigId][0];
  }, [selectedOutreachConfigId, emailsByConfigId]);

  const emailBodyToSend = editableMessage || generatedText;

  const doSendEmail = useCallback(async () => {
    if (!leadId || !selectedContactId || !selectedMethod?.value || !selectedOutreachConfigId || !resolvedFromEmail)
      return;
    try {
      await sendProspectEmailOutreach({
        leadId,
        persona_id: selectedContactId,
        outreach_config_id: selectedOutreachConfigId,
        to_email: selectedMethod.value,
        from_email: resolvedFromEmail,
        subject: emailSubject.trim(),
        body: emailBodyToSend.trim(),
      }).unwrap();
      showToast.success("Email sent successfully!", "Success");
      setLastSentType("email");
      setShowSentSuccess(true);
    } catch (e) {
      console.error(e);
      showToast.error("Failed to send email. Please try again.", "Error");
    }
  }, [
    leadId,
    selectedContactId,
    selectedMethod,
    selectedOutreachConfigId,
    resolvedFromEmail,
    emailSubject,
    emailBodyToSend,
    sendProspectEmailOutreach,
  ]);

  const doSendLinkedIn = useCallback(async () => {
    if (!leadId || !selectedContactId || !selectedOutreachConfigId || !selectedMethod?.value) return;
    const username = extractLinkedInUsername(selectedMethod.value);
    if (!username) return;

    const bodyToSend = editableMessage || generatedText;
    const subjectToSend = linkedInAction === "inmail" ? inmailSubject : undefined;

    if (linkedInAction !== "connection_request" && !bodyToSend.trim()) return;
    if (linkedInAction === "inmail" && !bodyToSend.trim()) return;

    try {
      await sendProspectLinkedInOutreach({
        leadId,
        persona_id: selectedContactId,
        outreach_config_id: selectedOutreachConfigId,
        action: linkedInAction,
        recipient_linkedin_username: username,
        ...(linkedInAction === "inmail" && subjectToSend ? { subject: subjectToSend.trim() } : {}),
        body: bodyToSend.trim(),
      }).unwrap();

      const successMessage =
        linkedInAction === "message"
          ? "Message sent successfully!"
          : linkedInAction === "inmail"
            ? "InMail sent successfully!"
            : "Connection request sent successfully!";
      showToast.success(successMessage, "Success");
      setLastSentType(
        linkedInAction === "message"
          ? "linkedin_message"
          : linkedInAction === "inmail"
            ? "linkedin_inmail"
            : "linkedin_connection_request"
      );
      setShowSentSuccess(true);
    } catch (e) {
      console.error(e);
      showToast.error("Failed to send request. Please try again.", "Error");
    }
  }, [
    leadId,
    selectedContactId,
    selectedOutreachConfigId,
    selectedMethod,
    editableMessage,
    generatedText,
    linkedInAction,
    inmailSubject,
    sendProspectLinkedInOutreach,
  ]);

  const handleSendClick = useCallback(() => {
    if (!selectedOutreachConfigId && (isEmail || isLinkedIn)) {
      setShakeSender(true);
      setTimeout(() => setShakeSender(false), 500);
      return;
    }
    if (isEmail) doSendEmail();
    else if (isLinkedIn) doSendLinkedIn();
  }, [selectedOutreachConfigId, isEmail, isLinkedIn, doSendEmail, doSendLinkedIn]);

  const handleCloseAfterSend = () => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    onClose();
  };

  const rootClassName = [Styles.draftMessageNewVersion, senderWizard ? Styles.draftMessageNewVersionWizardOpen : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName}>
      <div className={Styles.draftMessageNewVersionContainer}>
        {/* Left Panel */}
        <div className={Styles.draftMessageNewVersionLeftPanel}>
          <div className={Styles.draftMessageNewVersionLeftTitle}>Contact Decision Maker</div>

          <div>
            <div className={Styles.draftMessageNewVersionSectionTitle}>Select Contact</div>
            <div className={Styles.draftMessageNewVersionContactList}>
              {contacts.map((c, index) => {
                const isActive = selectedContactId === c.id;
                const enrichedContact = enrichedContacts[index];
                const contactOutreachStatus = getOutreachStatusForContact(enrichedContact?.id, index);
                const itemClassName = [
                  Styles.draftMessageNewVersionContactItem,
                  isActive ? Styles.draftMessageNewVersionContactItemActive : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                const tagTone =
                  contactOutreachStatus?.normalizedValue === "pending"
                    ? "neutral"
                    : (contactOutreachStatus?.tone ?? "neutral");
                const tagClassName = [
                  Styles.draftMessageNewVersionContactStatusTag,
                  Styles[`draftMessageNewVersionContactStatusTag${tagTone.charAt(0).toUpperCase() + tagTone.slice(1)}`],
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <div
                    key={c.id}
                    className={itemClassName}
                    onClick={() => {
                      setSelectedContactId(c.id);
                      setSelectedMethod(null);
                    }}
                  >
                    {c.profilePic ? (
                      <img src={c.profilePic} alt="" className={Styles.draftMessageNewVersionContactAvatar} />
                    ) : (
                      <div
                        className={Styles.draftMessageNewVersionContactInitials}
                        style={{ backgroundColor: c.color }}
                      >
                        {c.avatar}
                      </div>
                    )}
                    <div className={Styles.draftMessageNewVersionContactDetails}>
                      <div className={Styles.draftMessageNewVersionContactNameRow}>
                        <div className={Styles.draftMessageNewVersionContactName}>{c.name}</div>
                        {contactOutreachStatus && (
                          <span className={tagClassName} title={contactOutreachStatus.label}>
                            <OutreachStatusIcon
                              icon={contactOutreachStatus.icon}
                              size={10}
                              strokeWidth={2.2}
                              className={Styles.draftMessageNewVersionContactStatusTagIcon}
                            />
                            <span className={Styles.draftMessageNewVersionContactStatusTagText}>
                              {contactOutreachStatus.shortLabel}
                            </span>
                          </span>
                        )}
                      </div>
                      <div className={Styles.draftMessageNewVersionContactRole}>{c.title}</div>
                    </div>
                    {isActive ? (
                      <div className={Styles.draftMessageNewVersionRadioChecked}>
                        <div className={Styles.draftMessageNewVersionRadioCheckedInner} />
                      </div>
                    ) : (
                      <div className={Styles.draftMessageNewVersionRadioEmpty} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className={Styles.draftMessageNewVersionSectionTitle}>Select outreach method</div>
            <div
              className={Styles.draftMessageNewVersionMethodList}
              style={
                shakeMethod
                  ? { animation: "shake 0.5s ease-in-out", border: "1px solid #ff4d4f", borderRadius: "8px" }
                  : {}
              }
            >
              {availableMethods.map((m) => {
                const isActive = selectedMethod?.id === m.id;
                const itemClassName = [
                  Styles.draftMessageNewVersionMethodItem,
                  isActive ? Styles.draftMessageNewVersionMethodItemActive : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <div key={m.id} className={itemClassName} onClick={() => setSelectedMethod(m)}>
                    <Icon
                      name={m.id === "email" ? "mail" : "linkedin"}
                      size={14}
                      color={isActive ? "#2859DF" : "#667085"}
                    />
                    <div className={Styles.draftMessageNewVersionMethodLabel}>
                      {m.id === "email" ? "Email" : "LinkedIn"}
                    </div>
                    {isActive ? (
                      <div className={Styles.draftMessageNewVersionRadioChecked}>
                        <div className={Styles.draftMessageNewVersionRadioCheckedInner} />
                      </div>
                    ) : (
                      <div className={Styles.draftMessageNewVersionRadioEmpty} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className={Styles.draftMessageNewVersionRightPanel}>
          <div className={Styles.draftMessageNewVersionHeader}>
            <div className={Styles.draftMessageNewVersionHeaderTitle}>Generate & Send Message</div>
            <button className={Styles.draftMessageNewVersionCloseBtn} onClick={handleCloseAfterSend}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18"></path>
                <path d="m6 6 12 12"></path>
              </svg>
            </button>
          </div>

          {showSentSuccess ? (
            <div className={Styles.draftMessageNewVersionSentSuccess}>
              <div className={Styles.draftMessageNewVersionSentSuccessIconWrap}>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 className={Styles.draftMessageNewVersionSentSuccessTitle}>
                {lastSentType === "linkedin_connection_request"
                  ? "Connection request sent!"
                  : lastSentType === "linkedin_inmail"
                    ? "InMail sent!"
                    : lastSentType === "email"
                      ? "Email sent!"
                      : "Message sent!"}
              </h3>
              <p className={Styles.draftMessageNewVersionSentSuccessSubtitle}>
                {lastSentType === "linkedin_connection_request"
                  ? "Your connection request was sent successfully."
                  : lastSentType === "linkedin_inmail"
                    ? "Your InMail was delivered successfully."
                    : lastSentType === "email"
                      ? "Your email was delivered successfully."
                      : "Your message was delivered successfully."}
              </p>
              <button
                type="button"
                className={Styles.draftMessageNewVersionSentSuccessCloseBtn}
                onClick={handleCloseAfterSend}
              >
                Close
              </button>
            </div>
          ) : (
            <>
              <div className={Styles.draftMessageNewVersionRightPanelScroll}>
                <div className={Styles.draftMessageNewVersionAccountBox}>
                  <div className={Styles.draftMessageNewVersionAccountBoxLeft}>
                    <div className={Styles.draftMessageNewVersionAccountBoxTitle}>Choose your account</div>
                    <div className={Styles.draftMessageNewVersionAccountBoxSub}>To sent message via recepto</div>
                  </div>
                  <div className={Styles.draftMessageNewVersionAccountBoxRight}>
                    <button
                      className={Styles.draftMessageNewVersionAccountSelector}
                      onClick={() => {
                        setShowSenderDropdown(!showSenderDropdown);
                      }}
                      style={shakeSender ? { animation: "shake 0.5s ease-in-out" } : {}}
                    >
                      <div className={Styles.draftMessageNewVersionAccountSelectorContent}>
                        {selectedAccount ? (
                          <>
                            <Avatar
                              name={selectedAccount.name}
                              size="sm"
                              src={selectedAccount.profilePic ?? undefined}
                              primaryColor={getPlayColorScheme(selectedAccount.name).primary}
                              className={Styles.draftMessageNewVersionAccountAvatar}
                            />
                            <div className={Styles.draftMessageNewVersionAccountSelectorMeta}>
                              <div className={Styles.draftMessageNewVersionAccountName}>{selectedAccount.name}</div>
                            </div>
                            <div className={Styles.draftMessageNewVersionAccountSelectorIcons}>
                              {(isEmail || !selectedMethod) && (
                                <div
                                  className={[
                                    Styles.draftMessageNewVersionSenderIcon,
                                    !selectedAccount.isEmailConnected
                                      ? Styles.draftMessageNewVersionSenderIconInactive
                                      : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" ")}
                                >
                                  <img src={GmailIcon} alt="Email" width={16} height={16} />
                                </div>
                              )}
                              {(isLinkedIn || !selectedMethod) && (
                                <div
                                  className={[
                                    Styles.draftMessageNewVersionSenderIcon,
                                    !selectedAccount.isLinkedInConnected
                                      ? Styles.draftMessageNewVersionSenderIconInactive
                                      : "",
                                  ]
                                    .filter(Boolean)
                                    .join(" ")}
                                >
                                  <img
                                    src={
                                      premiumStatusByConfigId?.[selectedAccount.id] === "sales_navigator"
                                        ? LINKEDIN_SALESNAV_IMG
                                        : premiumStatusByConfigId?.[selectedAccount.id] === "premium"
                                          ? LINKEDIN_PREMIUM_IMG
                                          : selectedAccount.isLinkedInConnected
                                            ? LinkedInIcon
                                            : LinkedInIconGray
                                    }
                                    alt="LinkedIn"
                                    width={16}
                                    height={16}
                                  />
                                </div>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className={Styles.draftMessageNewVersionAccountName}>
                            Select account
                            {shakeSender && (
                              <div style={{ display: "inline-flex", marginLeft: 6 }}>
                                <Icon name="alert-circle" size={14} color="#ff4d4f" />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <motion.div animate={{ rotate: showSenderDropdown ? 180 : 0 }} transition={{ duration: 0.2 }}>
                        <Icon name="chevronDown" size={14} color="#213856" />
                      </motion.div>
                    </button>

                    <AnimatePresence>
                      {showSenderDropdown && (
                        <motion.div
                          className={Styles.draftMessageNewVersionSenderDropdownMenu}
                          initial={{ opacity: 0, y: -10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -10, scale: 0.95 }}
                          transition={{ duration: 0.15, ease: "easeOut" }}
                        >
                          <div className={Styles.draftMessageNewVersionSenderDropdownSearch}>
                            <Icon name="search" size={16} color="#213856" />
                            <input
                              placeholder="Search sender account"
                              value={senderSearchQuery}
                              onChange={(e) => setSenderSearchQuery(e.target.value)}
                              autoFocus
                            />
                          </div>
                          <div className={Styles.draftMessageNewVersionSenderDropdownList}>
                            {filteredAccounts.map((acc) => {
                              const isActive = acc.id === selectedOutreachConfigId;
                              const itemClass = [
                                Styles.draftMessageNewVersionSenderDropdownItem,
                                isActive ? Styles.draftMessageNewVersionSenderDropdownItemActive : "",
                              ]
                                .filter(Boolean)
                                .join(" ");

                              return (
                                <div
                                  key={acc.id}
                                  className={itemClass}
                                  onClick={() => {
                                    setSelectedOutreachConfigId(acc.id);
                                    setShowSenderDropdown(false);
                                    setSenderSearchQuery("");
                                  }}
                                >
                                  <div className={Styles.draftMessageNewVersionSenderDropdownItemLeft}>
                                    <Avatar
                                      name={acc.name}
                                      size="sm"
                                      src={acc.profilePic ?? undefined}
                                      primaryColor={getPlayColorScheme(acc.name).primary}
                                      className={Styles.draftMessageNewVersionAccountAvatar}
                                    />
                                    <div className={Styles.draftMessageNewVersionSenderDropdownItemMeta}>
                                      <div className={Styles.draftMessageNewVersionSenderDropdownNameWrap}>
                                        <div className={Styles.draftMessageNewVersionSenderDropdownName}>
                                          {acc.name}
                                        </div>
                                        {isActive && (
                                          <div className={Styles.draftMessageNewVersionSenderActiveTick}>
                                            <Icon name="check" size={14} color="#2859DF" />
                                          </div>
                                        )}
                                      </div>
                                      <div className={Styles.draftMessageNewVersionSenderDropdownEmail}>
                                        {acc.email}
                                      </div>
                                      {isLinkedIn &&
                                        prospectLinkedInUsername != null &&
                                        connectionStatusByConfigId != null &&
                                        connectionStatusByConfigId[acc.id] && (
                                          <div className={Styles.draftMessageNewVersionSenderDropdownBadges}>
                                            <span
                                              className={Styles.draftMessageNewVersionSenderBadgeIcon}
                                              title="Prospect's 1st degree"
                                            >
                                              <Icon name="degree-1st" size={12} color="#057642" />
                                            </span>
                                          </div>
                                        )}
                                    </div>
                                  </div>
                                  <div className={Styles.draftMessageNewVersionSenderDropdownItemRight}>
                                    {(isEmail || !selectedMethod) && (
                                      <div className={Styles.draftMessageNewVersionSenderIconWrapper}>
                                        <div
                                          className={[
                                            Styles.draftMessageNewVersionSenderIcon,
                                            !acc.isEmailConnected
                                              ? Styles.draftMessageNewVersionSenderIconInactive
                                              : "",
                                          ]
                                            .filter(Boolean)
                                            .join(" ")}
                                        >
                                          <img src={GmailIcon} alt="Email" width={16} height={16} />
                                        </div>
                                        {acc.hasEmail && !acc.isEmailConnected && (
                                          <button
                                            type="button"
                                            className={Styles.draftMessageNewVersionSenderIconBadgeReconnect}
                                            title="Reconnect"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedMethod((prev) =>
                                                prev ? { ...prev, id: "email" } : { id: "email", value: "" }
                                              );
                                              setSenderWizard({ mode: "reconnect", initialConfigId: acc.id });
                                              setShowSenderDropdown(false);
                                            }}
                                          >
                                            <Icon name="reconnect" size={10} color="#fff" />
                                          </button>
                                        )}
                                        {!acc.hasEmail && (
                                          <div className={Styles.draftMessageNewVersionSenderIconBadgePlus}>
                                            <Icon name="plus" color="#475467" />
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    {(isLinkedIn || !selectedMethod) && (
                                      <div className={Styles.draftMessageNewVersionSenderIconWrapper}>
                                        <div
                                          className={[
                                            Styles.draftMessageNewVersionSenderIcon,
                                            !acc.isLinkedInConnected
                                              ? Styles.draftMessageNewVersionSenderIconInactive
                                              : "",
                                          ]
                                            .filter(Boolean)
                                            .join(" ")}
                                        >
                                          <img
                                            src={
                                              premiumStatusByConfigId?.[acc.id] === "sales_navigator"
                                                ? LINKEDIN_SALESNAV_IMG
                                                : premiumStatusByConfigId?.[acc.id] === "premium"
                                                  ? LINKEDIN_PREMIUM_IMG
                                                  : acc.isLinkedInConnected
                                                    ? LinkedInIcon
                                                    : LinkedInIconGray
                                            }
                                            alt={
                                              premiumStatusByConfigId?.[acc.id] === "sales_navigator"
                                                ? "Sales Navigator"
                                                : premiumStatusByConfigId?.[acc.id] === "premium"
                                                  ? "Premium"
                                                  : "LinkedIn"
                                            }
                                            width={16}
                                            height={16}
                                          />
                                        </div>
                                        {acc.hasLinkedIn && !acc.isLinkedInConnected && (
                                          <button
                                            type="button"
                                            className={Styles.draftMessageNewVersionSenderIconBadgeReconnect}
                                            title="Reconnect"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedMethod((prev) =>
                                                prev ? { ...prev, id: "linkedin" } : { id: "linkedin", value: "" }
                                              );
                                              setSenderWizard({ mode: "reconnect", initialConfigId: acc.id });
                                              setShowSenderDropdown(false);
                                            }}
                                          >
                                            <Icon name="reconnect" size={10} color="#fff" />
                                          </button>
                                        )}
                                        {!acc.hasLinkedIn && (
                                          <div className={Styles.draftMessageNewVersionSenderIconBadgePlus}>
                                            <Icon name="plus" color="#475467" />
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                            {filteredAccounts.length === 0 && (
                              <div
                                style={{ padding: "12px 16px", color: "#6B7280", fontSize: 13, textAlign: "center" }}
                              >
                                No accounts found
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      className={Styles.draftMessageNewVersionCreateAccountBtn}
                      title="Add"
                      onClick={() => {
                        if (!selectedMethod) {
                          setShakeMethod(true);
                          setTimeout(() => setShakeMethod(false), 500);
                          return;
                        }
                        setSenderWizard({
                          mode: "reconnect",
                          initialConfigId: selectedOutreachConfigId ?? null,
                        });
                      }}
                    >
                      <Icon name="plus" size={16} color="#475467" />
                    </button>
                  </div>
                </div>

                <div className={Styles.draftMessageNewVersionMessageCard}>
                  <div className={Styles.draftMessageNewVersionMessageCardHeader}>
                    <div className={Styles.draftMessageNewVersionMessageContactInfo}>
                      <div className={Styles.draftMessageNewVersionMessageContactAvatarWrap}>
                        <Avatar
                          name={selectedContact?.fullName || selectedContact?.name || "Unknown Person"}
                          src={selectedContact?.profilePic}
                          size="md"
                          className={Styles.draftMessageNewVersionMessageContactAvatarImg}
                          primaryColor={selectedContact?.color}
                        />
                        <div className={Styles.draftMessageNewVersionMessageContactStatus}>
                          <div className={Styles.draftMessageNewVersionMessageContactStatusInner} />
                        </div>
                      </div>
                      <div className={Styles.draftMessageNewVersionMessageContactNameWrap}>
                        <div className={Styles.draftMessageNewVersionMessageContactNameRow}>
                          <div className={Styles.draftMessageNewVersionMessageContactName}>
                            {selectedContact?.name || "Select a contact"}
                          </div>
                          <div className={Styles.draftMessageNewVersionMessageContactDegree}>• 1st</div>
                        </div>
                        <div className={Styles.draftMessageNewVersionMessageContactRole}>
                          {selectedContact?.title || "No title available"}
                        </div>
                      </div>
                    </div>
                    <div className={Styles.draftMessageNewVersionToBadge}>Recipient</div>
                  </div>

                  {isLinkedIn && availableLinkedInActions.length > 1 && (
                    <div className={Styles.draftMessageNewVersionLinkedInActionRow}>
                      <div className={Styles.draftMessageNewVersionSectionTitle}>LinkedIn action</div>
                      {linkedInConfigLoading ? (
                        <div
                          className={Styles.draftMessageNewVersionMessageLength}
                          style={{ position: "static", marginTop: 4 }}
                        >
                          Checking connection...
                        </div>
                      ) : (
                        <div className={Styles.draftMessageNewVersionLinkedInActionContent}>
                          <div className={Styles.draftMessageNewVersionMethodList}>
                            {availableLinkedInActions.map((action) => {
                              const isActive = linkedInAction === action;
                              const label =
                                action === "message"
                                  ? "Message"
                                  : action === "inmail"
                                    ? "InMail"
                                    : "Connection Request";
                              const itemClassName = [
                                Styles.draftMessageNewVersionMethodItem,
                                isActive ? Styles.draftMessageNewVersionMethodItemActive : "",
                              ]
                                .filter(Boolean)
                                .join(" ");
                              return (
                                <div key={action} className={itemClassName} onClick={() => setLinkedInAction(action)}>
                                  {label}
                                </div>
                              );
                            })}
                          </div>
                          {availableLinkedInActions.includes("inmail") && typeof inmailCredits === "number" && (
                            <div className={Styles.draftMessageNewVersionInmailCreditsBadge}>
                              {inmailCredits} InMail credits
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className={Styles.draftMessageNewVersionMessageBody}>
                    {isEmail && (
                      <div className={Styles.draftMessageNewVersionSubjectRow}>
                        <label className={Styles.draftMessageNewVersionSubjectLabel}>Subject</label>
                        <input
                          type="text"
                          className={Styles.draftMessageNewVersionSubjectInput}
                          value={emailSubject}
                          onChange={(e) => setEmailSubject(e.target.value)}
                          placeholder="Email subject..."
                        />
                      </div>
                    )}
                    {isLinkedIn && linkedInAction === "inmail" && (
                      <div className={Styles.draftMessageNewVersionSubjectRow}>
                        <label className={Styles.draftMessageNewVersionSubjectLabel}>
                          Subject{" "}
                          <span className={Styles.draftMessageNewVersionCharLimit}>
                            ({inmailSubject.length}/{INMAIL_SUBJECT_LIMIT})
                          </span>
                        </label>
                        <input
                          type="text"
                          className={Styles.draftMessageNewVersionSubjectInput}
                          value={inmailSubject}
                          onChange={(e) => setInmailSubject(e.target.value)}
                          placeholder="InMail subject..."
                          maxLength={INMAIL_SUBJECT_LIMIT}
                        />
                      </div>
                    )}
                    <div className={Styles.draftMessageNewVersionMessageTextAreaWrap}>
                      <textarea
                        className={Styles.draftMessageNewVersionMessageTextArea}
                        value={editableMessage || generatedText}
                        onChange={(e) => setEditableMessage(e.target.value)}
                        placeholder={
                          isEmail
                            ? "Email body..."
                            : linkedInAction === "connection_request"
                              ? "Add a note (optional)..."
                              : "Your message will appear here..."
                        }
                      />
                      {isLinkedIn && (
                        <div
                          className={[
                            Styles.draftMessageNewVersionMessageLength,
                            generating ? Styles.draftMessageNewVersionMessageLengthGenerating : "",
                            (editableMessage || generatedText).length > linkedInBodyLimit
                              ? Styles.draftMessageNewVersionMessageLengthExceeded
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          {generating
                            ? "Generating..."
                            : `${(editableMessage || generatedText).length} / ${linkedInBodyLimit}`}
                          {(editableMessage || generatedText).length > linkedInBodyLimit && (
                            <span
                              title="LinkedIn character limit exceeded"
                              style={{ marginLeft: 4, display: "inline-flex" }}
                            >
                              <Icon name="alert-circle" size={12} color="#d92d20" />
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={Styles.draftMessageNewVersionAiFooter}>
                    <img src="/images/image.png" alt="" className={Styles.draftMessageNewVersionAiBgImage} />
                    <div className={Styles.draftMessageNewVersionAiTitles}>
                      <div className={Styles.draftMessageNewVersionAiTitleMain}>Generate with AI</div>
                      <div className={Styles.draftMessageNewVersionAiTitleSub}>High-intent, personalized outreach</div>
                    </div>
                    <div className={Styles.draftMessageNewVersionToneButtons}>
                      {TONES.map((t) => {
                        const isGeneratingThisTone = loadingTone === t.value;
                        const isSelectedTone = selectedTone === t.value;
                        const toneBtnClassName = [
                          Styles.draftMessageNewVersionToneBtn,
                          isGeneratingThisTone ? Styles.draftMessageNewVersionToneBtnGenerating : "",
                          isSelectedTone && !isGeneratingThisTone ? Styles.draftMessageNewVersionToneBtnSelected : "",
                        ]
                          .filter(Boolean)
                          .join(" ");
                        return (
                          <button
                            key={t.value}
                            className={toneBtnClassName}
                            onClick={() => handleGenerate(t.value)}
                            disabled={generating && !isGeneratingThisTone}
                          >
                            <div className={Styles.draftMessageNewVersionToneBtnIcon}>
                              {isGeneratingThisTone ? (
                                <div className={Styles.spinner} />
                              ) : (
                                <img src={t.image ?? "/images/generateai.svg"} alt="" />
                              )}
                            </div>
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {(isLinkedIn || isEmail) &&
                  ((isEmail && emailBodyToSend.trim()) ||
                    (isLinkedIn &&
                      (linkedInAction === "connection_request" || (editableMessage || generatedText).trim()))) &&
                  runningSequenceName && (
                    <div className={Styles.draftMessageNewVersionSequenceCheckbox} role="alert">
                      <label className={Styles.draftMessageNewVersionSequenceCheckboxLabel}>
                        <input
                          type="checkbox"
                          checked={sequenceRemovalAcknowledged}
                          onChange={(e) => setSequenceRemovalAcknowledged(e.target.checked)}
                          className={Styles.draftMessageNewVersionSequenceCheckboxInput}
                        />
                        <span className={Styles.draftMessageNewVersionSequenceCheckboxText}>
                          Sending this message will remove this lead from the running sequence. Do you want to continue?
                        </span>
                      </label>
                    </div>
                  )}
              </div>
              <div className={Styles.draftMessageNewVersionActions}>
                <button
                  className={Styles.draftMessageNewVersionCopyBtn}
                  onClick={handleCopy}
                  title={copied ? "Copied!" : "Copy message"}
                >
                  {copied ? (
                    <>
                      <Icon name="check" size={16} color="#057642" /> Copied!
                    </>
                  ) : (
                    <>
                      <Icon name="copy" size={16} color="#0F0F10" /> Copy
                    </>
                  )}
                </button>
                <button
                  className={Styles.draftMessageNewVersionSendBtn}
                  onClick={handleSendClick}
                  title={
                    isLinkedIn && linkedInAction === "inmail" && inmailCredits === 0
                      ? "No InMail credits remaining"
                      : undefined
                  }
                  disabled={
                    generating ||
                    isSending ||
                    !selectedOutreachConfigId ||
                    (isEmail && (!emailSubject.trim() || !emailBodyToSend.trim())) ||
                    (isLinkedIn &&
                      linkedInAction !== "connection_request" &&
                      !(editableMessage || generatedText).trim()) ||
                    (isLinkedIn && (editableMessage || generatedText).length > linkedInBodyLimit) ||
                    (isLinkedIn && linkedInAction === "inmail" && inmailSubject.length > INMAIL_SUBJECT_LIMIT) ||
                    (isLinkedIn && linkedInAction === "inmail" && inmailCredits === 0) ||
                    (runningSequenceName != null && !sequenceRemovalAcknowledged)
                  }
                >
                  <Icon name="send" size={16} color="#FFFFFF" />{" "}
                  {isEmail
                    ? "Send via Email"
                    : linkedInAction === "message"
                      ? "Send message"
                      : linkedInAction === "inmail"
                        ? "Send InMail"
                        : "Send connection request"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {senderWizard && (
        <SenderAccountSetupGlassWizard
          mode={senderWizard.mode}
          initialConfigId={senderWizard.initialConfigId}
          defaultChannel={isEmail ? "email" : "linkedin"}
          accounts={accounts}
          outreachConfigs={outreachConfigs}
          onClose={() => setSenderWizard(null)}
          onSuccess={(id) => {
            if (id) setSelectedOutreachConfigId(id);
            setSenderWizard(null);
            refetchConfigs();
          }}
        />
      )}
    </div>
  );
};
