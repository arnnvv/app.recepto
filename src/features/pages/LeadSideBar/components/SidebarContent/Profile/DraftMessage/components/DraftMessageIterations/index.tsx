import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { mapOutreachConfigsToAccounts, AVATAR_COLORS } from "@utils/services/outreach";
import { useAppSelector } from "@app/store";
import { selectActiveCompany } from "@app/store/slices/superadmin";
import { useFetchOutreachConfigsQuery, OutreachConfig } from "@app/services/api/backend";
import { useRequestLeadOpeningNoteMutation, useSendProspectOutreachMutation } from "@app/services/api/backend/leads";
import { useLeadLinkQuery } from "@services/api/backend/leads";
import { useEmailDraftConfigs } from "@app/hooks/use-email-draft-configs";
import { useLinkedInDraftConfigs } from "@app/hooks/use-linkedin-draft-configs";
import { getDisplayName, extractLinkedInUsername } from "@utils/data-utils/leads";
import type { EnrichedPersona } from "@app/types";
import ConnectMailboxModal from "@features/pages/Settings/EmailAccounts/components/ConnectMailboxModal";
import AddLinkedinAccountModal from "@features/pages/Settings/LinkedinAccounts/components/AddLinkedinAccountModal";
import ProfileSelector from "@features/pages/Settings/OutreachAccounts/components/ProfileSelector";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";

const TONES = ["Casual", "Concise", "Less Salesy"];

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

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
    return { id: c.id, name, title: designation, avatar: initials, color };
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

type IconName =
  | "mail"
  | "linkedin"
  | "sparkle"
  | "chevronDown"
  | "check"
  | "copy"
  | "externalLink"
  | "send"
  | "x"
  | "plus"
  | "wifi"
  | "wifiOff"
  | "refresh"
  | "user"
  | "alert";

const Icon = ({ name, size = 16, color = "currentColor" }: { name: IconName; size?: number; color?: string }) => {
  const icons: Record<IconName, React.ReactNode> = {
    mail: (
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
    ),
    linkedin: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
    sparkle: (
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
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3z" />
      </svg>
    ),
    chevronDown: (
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
    ),
    check: (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    ),
    copy: (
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
    ),
    externalLink: (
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
        <path d="M15 3h6v6" />
        <path d="M10 14 21 3" />
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      </svg>
    ),
    send: (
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
    ),
    x: (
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
    ),
    plus: (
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
    ),
    wifi: (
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
        <path d="M5 12.55a11 11 0 0 1 14.08 0" />
        <path d="M1.42 9a16 16 0 0 1 21.16 0" />
        <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
        <circle cx="12" cy="20" r="1" fill={color} />
      </svg>
    ),
    wifiOff: (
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
        <path d="M1 6C1 6 5 2 12 2s11 4 11 4" />
        <path d="M5 12.55a11 11 0 0 1 14.08 0" />
        <path d="M10.71 17.4a5.96 5.96 0 0 1 2.58 0" />
        <circle cx="12" cy="20" r="1" fill={color} />
        <line x1="2" y1="2" x2="22" y2="22" />
      </svg>
    ),
    refresh: (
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
        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
        <path d="M8 16H3v5" />
      </svg>
    ),
    user: (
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
        <circle cx="12" cy="8" r="4" />
        <path d="M20 21a8 8 0 1 0-16 0" />
      </svg>
    ),
    alert: (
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
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
  };
  return <>{icons[name] ?? null}</>;
};

import type { AccountItem, SenderWizardMode } from "../../types";

export type { AccountItem, SenderWizardMode };

const Avatar = ({ initials, color, size = 36 }: { initials: string; color: string; size?: number }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: `${color}18`,
      border: `1.5px solid ${color}30`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: size * 0.33,
      fontWeight: 600,
      color,
      flexShrink: 0,
      letterSpacing: "-0.02em",
    }}
  >
    {initials}
  </div>
);

export const SenderAccountSetupWizard = ({
  mode,
  defaultChannel,
  initialConfigId,
  accounts,
  outreachConfigs,
  lockChannel = false,
  onClose,
  onSuccess,
}: {
  mode: SenderWizardMode;
  defaultChannel: "email" | "linkedin";
  initialConfigId: string | null;
  accounts: AccountItem[];
  outreachConfigs: OutreachConfig[];
  lockChannel?: boolean;
  onClose: () => void;
  onSuccess: (selectedConfigId: string | null) => void;
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(initialConfigId);
  const [selectedChannel, setSelectedChannel] = useState<"email" | "linkedin">(defaultChannel);
  const [stepError, setStepError] = useState<string | null>(null);

  const disconnectedAccounts = useMemo(() => accounts.filter((a) => a.status !== "connected"), [accounts]);
  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedConfigId) ?? null,
    [accounts, selectedConfigId]
  );
  const selectedProfileName =
    selectedAccount?.name ||
    outreachConfigs.find((cfg) => cfg.id === selectedConfigId)?.name ||
    (selectedConfigId ? `Profile ${selectedConfigId.slice(0, 8)}` : "No profile selected");
  const isReconnectSelectionValid =
    selectedConfigId != null && disconnectedAccounts.some((account) => account.id === selectedConfigId);
  const canContinueStep1 = mode === "add" ? selectedConfigId != null : isReconnectSelectionValid;

  useEffect(() => {
    if (mode === "reconnect" && selectedConfigId == null && disconnectedAccounts.length === 1) {
      setSelectedConfigId(disconnectedAccounts[0].id);
    }
  }, [mode, selectedConfigId, disconnectedAccounts]);

  const stepItems = [
    {
      id: 1,
      title: mode === "reconnect" ? "Select profile to reconnect" : "Select profile to add account",
    },
    { id: 2, title: lockChannel ? "Confirm selected method" : "Select connection type" },
    { id: 3, title: "Connect sender account" },
  ] as const;

  const goNext = () => {
    if (step === 1) {
      if (!canContinueStep1) {
        setStepError(
          mode === "reconnect"
            ? "Choose which sender profile to reconnect."
            : "Select or create a profile before continuing."
        );
        return;
      }
      setStepError(null);
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
    }
  };

  const goBack = () => {
    if (step === 1) {
      onClose();
      return;
    }
    setStep((prev) => (prev === 3 ? 2 : 1));
  };

  const renderStepOne = () => {
    if (mode === "add") {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#0E1629" }}>Choose outreach profile</div>
          <div style={{ fontSize: 12, color: "#6B7280", lineHeight: 1.5 }}>
            Select an existing profile or create a new one directly from this selector.
          </div>
          <ProfileSelector
            value={selectedConfigId}
            onChange={(profileId) => {
              setSelectedConfigId(profileId);
              setStepError(null);
            }}
          />
          {stepError && <div style={{ fontSize: 12, color: "#D93025" }}>{stepError}</div>}
        </div>
      );
    }

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#0E1629" }}>Choose disconnected profile</div>
        <div style={{ fontSize: 12, color: "#6B7280", lineHeight: 1.5 }}>
          Reconnect must be done on a disconnected sender profile. Pick one below.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {accounts.length === 0 && (
            <div
              style={{
                border: "1px solid #FDD9CF",
                borderRadius: 10,
                padding: 12,
                background: "#FEF2EF",
                fontSize: 12,
                color: "#B93815",
              }}
            >
              No sender profiles found. Use Add account flow to create one first.
            </div>
          )}

          {accounts.map((account) => {
            const isSelected = selectedConfigId === account.id;
            const isDisconnected = account.status === "disconnected";
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => {
                  setSelectedConfigId(account.id);
                  setStepError(null);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  border: "1.5px solid",
                  borderColor: isSelected ? "#4F6EF7" : "#E5E7EB",
                  borderRadius: 10,
                  background: isSelected ? "#EEF3FE" : "#FFFFFF",
                  padding: "10px 12px",
                  cursor: "pointer",
                }}
              >
                <Avatar initials={account.initials} color={account.color} size={30} />
                <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#111827",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {account.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "#6B7280",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {account.email}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 99,
                    background: isDisconnected ? "#FFF3EE" : "#EEFBF3",
                    color: isDisconnected ? "#B93815" : "#0F8A4D",
                  }}
                >
                  {isDisconnected ? "DISCONNECTED" : "CONNECTED"}
                </span>
              </button>
            );
          })}
        </div>
        {stepError && <div style={{ fontSize: 12, color: "#D93025" }}>{stepError}</div>}
      </div>
    );
  };

  const renderStepTwo = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: "#0E1629" }}>
        {mode === "reconnect" ? "Reconnect sender method" : "Add sender method"}
      </div>
      <div style={{ fontSize: 12, color: "#6B7280", lineHeight: 1.5 }}>
        {lockChannel
          ? "This flow is locked to the outreach method selected on the left panel."
          : "Choose the sender channel to continue in the next step."}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: lockChannel ? "1fr" : "1fr 1fr", gap: 10 }}>
        {(lockChannel
          ? [
              selectedChannel === "email"
                ? {
                    id: "email" as const,
                    title: mode === "reconnect" ? "Reconnect Email" : "Add Email",
                    description: "SMTP/IMAP mailbox connection",
                    color: "#EA4335",
                    badge: "G",
                  }
                : {
                    id: "linkedin" as const,
                    title: mode === "reconnect" ? "Reconnect LinkedIn" : "Add LinkedIn",
                    description: "LinkedIn sender authentication",
                    color: "#0077B5",
                    badge: "in",
                  },
            ]
          : [
              {
                id: "email" as const,
                title: mode === "reconnect" ? "Reconnect Email" : "Add Email",
                description: "SMTP/IMAP mailbox connection",
                color: "#EA4335",
                badge: "G",
              },
              {
                id: "linkedin" as const,
                title: mode === "reconnect" ? "Reconnect LinkedIn" : "Add LinkedIn",
                description: "LinkedIn sender authentication",
                color: "#0077B5",
                badge: "in",
              },
            ]
        ).map((item) => {
          const active = selectedChannel === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!lockChannel) {
                  setSelectedChannel(item.id);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                border: "1.5px solid",
                borderColor: active ? "#4F6EF7" : "#E5E7EB",
                borderRadius: 10,
                background: active ? "#EEF3FE" : "#FFFFFF",
                padding: "12px 10px",
                cursor: lockChannel ? "default" : "pointer",
                textAlign: "left",
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: item.color,
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 12,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {item.badge}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#111827" }}>{item.title}</div>
                <div
                  style={{
                    fontSize: 11,
                    color: "#6B7280",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderStepThree = () => {
    if (!selectedConfigId) {
      return (
        <div
          style={{
            border: "1px solid #FDD9CF",
            borderRadius: 10,
            background: "#FEF2EF",
            color: "#B93815",
            padding: 12,
            fontSize: 12,
          }}
        >
          Select a profile first to continue with sender account setup.
        </div>
      );
    }

    if (selectedChannel === "email") {
      return (
        <ConnectMailboxModal
          embed
          outreach_config_id={selectedConfigId}
          onOutreachConfigChange={(profileId) => setSelectedConfigId(profileId)}
          onClose={() => setStep(2)}
          onSuccess={() => onSuccess(selectedConfigId)}
        />
      );
    }

    return (
      <AddLinkedinAccountModal
        embed
        outreach_config_id={selectedConfigId}
        onOutreachConfigChange={(profileId) => setSelectedConfigId(profileId)}
        onClose={() => setStep(2)}
        onSuccess={() => onSuccess(selectedConfigId)}
      />
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 200,
        background: "rgba(255, 255, 255, 0.92)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 20,
        padding: 18,
      }}
    >
      <div
        style={{
          width: "min(1080px, calc(100vw - 48px))",
          maxHeight: "min(88vh, 760px)",
          minHeight: 520,
          background: "#FFFFFF",
          borderRadius: 18,
          boxShadow: "0 24px 64px rgba(0,0,0,0.14), 0 0 0 1px rgba(15,23,42,0.06)",
          display: "flex",
          overflow: "hidden",
        }}
      >
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "18px 20px 14px",
              borderBottom: "1px solid #EEF0F5",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={goBack}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  border: "1px solid #E5E7EB",
                  background: "#fff",
                  color: "#6B7280",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Back"
              >
                <span style={{ transform: "translateY(-1px)", fontSize: 16 }}>‹</span>
              </button>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#0E1629" }}>
                  {mode === "reconnect" ? "Reconnect Sender Account" : "Add Sender Account"}
                </div>
                <div style={{ fontSize: 11, color: "#8B93A8" }}>
                  Complete the setup here before sending through Recepto
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#8B93A8",
                padding: 6,
                margin: -6,
                borderRadius: 8,
              }}
              aria-label="Close"
            >
              <Icon name="x" size={18} />
            </button>
          </div>

          <div
            style={{
              padding: "12px 20px 0",
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 8,
            }}
          >
            {stepItems.map((item) => {
              const isDone = step > item.id;
              const isActive = step === item.id;
              return (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid",
                    borderColor: isActive ? "#4F6EF7" : isDone ? "#B7E6C8" : "#E5E7EB",
                    borderRadius: 10,
                    background: isActive ? "#EEF3FE" : isDone ? "#EEFBF3" : "#FAFBFD",
                    padding: "8px 10px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      background: isDone ? "#2DB96B" : isActive ? "#4F6EF7" : "#D5DBE7",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 10,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {isDone ? <Icon name="check" size={10} color="#fff" /> : item.id}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#334155", lineHeight: 1.2 }}>{item.title}</div>
                </div>
              );
            })}
          </div>

          <div style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "16px 20px 14px" }}>
            {step === 1 && renderStepOne()}
            {step === 2 && renderStepTwo()}
            {step === 3 && renderStepThree()}
          </div>

          {step < 3 && (
            <div
              style={{
                borderTop: "1px solid #EEF0F5",
                padding: "12px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div style={{ fontSize: 11, color: "#8B93A8" }}>
                {step === 1 ? "Step 1 of 3" : step === 2 ? "Step 2 of 3" : "Step 3 of 3"}
              </div>
              <button
                type="button"
                onClick={goNext}
                style={{
                  minWidth: 110,
                  height: 34,
                  borderRadius: 9,
                  border: "none",
                  background: "#4F6EF7",
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Continue
              </button>
            </div>
          )}
        </div>

        <div
          style={{
            width: 320,
            borderLeft: "1px solid #EEF0F5",
            background: "linear-gradient(180deg, #F7F9FF 0%, #FFFFFF 60%)",
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "#8B93A8", letterSpacing: "0.08em" }}>LIVE PREVIEW</div>
          <div
            style={{
              border: "1px solid #E5E7EB",
              borderRadius: 12,
              background: "#fff",
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar
                initials={getInitials(selectedProfileName)}
                color={selectedAccount?.color ?? "#4F6EF7"}
                size={34}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#111827",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {selectedProfileName}
                </div>
                <div style={{ fontSize: 11, color: "#6B7280" }}>
                  {selectedConfigId ? `Profile ID: ${selectedConfigId.slice(0, 8)}…` : "No profile chosen"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 99,
                  background: mode === "reconnect" ? "#EEF3FE" : "#F3F4F6",
                  color: mode === "reconnect" ? "#4F6EF7" : "#4B5563",
                }}
              >
                {mode === "reconnect" ? "RECONNECT FLOW" : "ADD FLOW"}
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 99,
                  background: selectedChannel === "email" ? "#FEF2EF" : "#EEF7FE",
                  color: selectedChannel === "email" ? "#B93815" : "#005D8E",
                }}
              >
                {selectedChannel === "email" ? "EMAIL" : "LINKEDIN"}
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 99,
                  background:
                    selectedAccount?.status === "connected"
                      ? "#EEFBF3"
                      : selectedAccount?.status === "disconnected"
                        ? "#FFF3EE"
                        : "#F3F4F6",
                  color:
                    selectedAccount?.status === "connected"
                      ? "#0F8A4D"
                      : selectedAccount?.status === "disconnected"
                        ? "#B93815"
                        : "#4B5563",
                }}
              >
                {selectedAccount?.status ? selectedAccount.status.toUpperCase() : "PENDING"}
              </span>
            </div>
          </div>

          <div
            style={{
              border: "1px solid #E5E7EB",
              borderRadius: 12,
              background: "#fff",
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748B" }}>What happens next</div>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <Icon name={step > 1 ? "check" : "alert"} size={14} color={step > 1 ? "#2DB96B" : "#9CA3AF"} />
              <div style={{ fontSize: 11, color: "#475569" }}>Profile selected/created for sender setup</div>
            </div>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <Icon name={step > 2 ? "check" : "alert"} size={14} color={step > 2 ? "#2DB96B" : "#9CA3AF"} />
              <div style={{ fontSize: 11, color: "#475569" }}>
                {selectedChannel === "email"
                  ? "Email sender connection will be configured"
                  : "LinkedIn sender authentication will be configured"}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
              <Icon name={step === 3 ? "wifi" : "wifiOff"} size={14} color={step === 3 ? "#4F6EF7" : "#9CA3AF"} />
              <div style={{ fontSize: 11, color: "#475569" }}>
                After successful connection, direct send will be available immediately.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export type ContactItem = { id: string; name: string; title: string; avatar: string; color: string };

const DROPDOWN_Z_INDEX = 10000;
const DROPDOWN_GAP = 6;

const AccountDropdown = ({
  accounts,
  selected,
  onSelect,
  onAdd,
  onReconnect,
  showAdd = true,
}: {
  accounts: AccountItem[];
  selected: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onReconnect: (id: string) => void;
  showAdd?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [dropdownRect, setDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setDropdownRect({
      top: rect.bottom + DROPDOWN_GAP,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  const handleToggle = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setOpen((o) => {
        const next = !o;
        if (next) updatePosition();
        return next;
      });
    },
    [updatePosition]
  );

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  useEffect(() => {
    if (!open || !dropdownRect) return;
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, dropdownRect, updatePosition]);

  const sel = accounts.find((a) => a.id === selected);

  const dropdownContent =
    open && dropdownRect
      ? createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            aria-label="Select sender account"
            data-account-dropdown-portal
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: dropdownRect.top,
              left: dropdownRect.left,
              width: dropdownRect.width,
              maxHeight: 320,
              overflowY: "auto",
              background: "#fff",
              border: "1.5px solid #E8EAF0",
              borderRadius: 12,
              boxShadow: "0 12px 40px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04)",
              zIndex: DROPDOWN_Z_INDEX,
              animation: "fadeDown 0.15s ease",
            }}
          >
            <div style={{ padding: 6 }}>
              {accounts.map((acc) => (
                <button
                  key={acc.id}
                  role="option"
                  aria-selected={selected === acc.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(acc.id);
                    setOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: "10px 12px",
                    marginBottom: 4,
                    background: selected === acc.id ? "#F5F7FF" : "#FAFBFD",
                    border: "1px solid",
                    borderColor: selected === acc.id ? "#4F6EF7" : "#E8EAF0",
                    borderRadius: 10,
                    cursor: "pointer",
                    transition: "all 0.15s",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#F5F7FF";
                    e.currentTarget.style.borderColor = "#C8D4F8";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = selected === acc.id ? "#F5F7FF" : "#FAFBFD";
                    e.currentTarget.style.borderColor = selected === acc.id ? "#4F6EF7" : "#E8EAF0";
                  }}
                >
                  <Avatar initials={acc.initials} color={acc.color} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#0E1629" }}>{acc.name}</div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "#8B93A8",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {acc.email}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    {acc.status === "disconnected" ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReconnect(acc.id);
                          setOpen(false);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 10,
                          fontWeight: 600,
                          color: "#4F6EF7",
                          background: "#EEF3FE",
                          border: "none",
                          borderRadius: 6,
                          padding: "4px 8px",
                          cursor: "pointer",
                        }}
                        aria-label={`Reconnect ${acc.name}`}
                      >
                        <Icon name="refresh" size={10} color="#4F6EF7" /> Reconnect
                      </button>
                    ) : (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          padding: "2px 8px",
                          borderRadius: 20,
                          background: "#EEFBF3",
                          color: "#2DB96B",
                        }}
                      >
                        Live
                      </span>
                    )}
                    {selected === acc.id && <Icon name="check" size={14} color="#4F6EF7" />}
                  </div>
                </button>
              ))}
            </div>
            {showAdd && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd();
                  setOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: "12px 14px",
                  border: "none",
                  borderTop: "1px solid #F0F2F8",
                  cursor: "pointer",
                  background: "#FAFBFC",
                  transition: "background 0.15s",
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#4F6EF7",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "#EEF3FE";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "#FAFBFC";
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: "#EEF3FE",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="plus" size={14} color="#4F6EF7" />
                </div>
                Add new account
              </button>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div style={{ position: "relative" }}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={sel ? `Sender: ${sel.name}` : "Select sender account"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          padding: "10px 12px",
          border: "1.5px solid #E8EAF0",
          borderRadius: 10,
          background: "#FAFBFD",
          cursor: "pointer",
          transition: "all 0.15s",
          ...(open ? { borderColor: "#4F6EF7", background: "#F5F7FF" } : {}),
        }}
      >
        {sel ? (
          <>
            <Avatar initials={sel.initials} color={sel.color} size={30} />
            <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#0E1629" }}>{sel.name}</div>
              <div
                style={{
                  fontSize: 11,
                  color: "#8B93A8",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {sel.email}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  padding: "2px 7px",
                  borderRadius: 20,
                  background: sel.status === "connected" ? "#EEFBF3" : "#FFF3EE",
                  color: sel.status === "connected" ? "#2DB96B" : "#E2735A",
                }}
              >
                {sel.status === "connected" ? "Live" : "Offline"}
              </span>
              <Icon name="chevronDown" size={14} color="#8B93A8" />
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                background: "#F0F2F8",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="user" size={14} color="#8B93A8" />
            </div>
            <div style={{ flex: 1, textAlign: "left", fontSize: 13, color: "#8B93A8" }}>Select account…</div>
            <Icon name="chevronDown" size={14} color="#8B93A8" />
          </>
        )}
      </button>
      {dropdownContent}
    </div>
  );
};

const LeftPanel = ({
  contacts,
  selectedContact,
  onSelectContact,
  outreachMethod,
  onSelectOutreach,
  accounts,
  selectedAccount,
  onSelectAccount,
  onAddAccount,
  onReconnect,
  showAccountSelector,
  accountFirst = false,
  panelWidth = 260,
}: {
  contacts: ContactItem[];
  selectedContact: string;
  onSelectContact: (id: string) => void;
  outreachMethod: string;
  onSelectOutreach: (id: string) => void;
  accounts: AccountItem[];
  selectedAccount: string | null;
  onSelectAccount: (id: string) => void;
  onAddAccount: () => void;
  onReconnect: (id: string) => void;
  showAccountSelector: boolean;
  accountFirst?: boolean;
  panelWidth?: number;
}) => {
  const contactSection = (
    <div key="contact">
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "#8B93A8",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 10,
        }}
      >
        Contact
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {contacts.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelectContact(c.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 12px",
              borderRadius: 10,
              border: "1.5px solid",
              cursor: "pointer",
              textAlign: "left",
              transition: "all 0.15s",
              borderColor: selectedContact === c.id ? "#4F6EF7" : "#E8EAF0",
              background: selectedContact === c.id ? "#F5F7FF" : "#FAFBFD",
            }}
          >
            <Avatar initials={c.avatar} color={c.color} size={32} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#0E1629",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {c.name}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "#8B93A8",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {c.title}
              </div>
            </div>
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: "50%",
                border: "2px solid",
                borderColor: selectedContact === c.id ? "#4F6EF7" : "#C8CEDE",
                background: selectedContact === c.id ? "#4F6EF7" : "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {selectedContact === c.id && (
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#fff" }} />
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  const methodSection = (
    <div key="method">
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "#8B93A8",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 10,
        }}
      >
        Outreach Method
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {[
          { id: "email", label: "Email", icon: "mail" as IconName },
          { id: "linkedin", label: "LinkedIn", icon: "linkedin" as IconName },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => onSelectOutreach(m.id)}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: "9px 8px",
              borderRadius: 9,
              border: "1.5px solid",
              cursor: "pointer",
              transition: "all 0.15s",
              fontSize: 12,
              fontWeight: 600,
              borderColor: outreachMethod === m.id ? "#4F6EF7" : "#E8EAF0",
              background: outreachMethod === m.id ? "#F5F7FF" : "#FAFBFD",
              color: outreachMethod === m.id ? "#4F6EF7" : "#5A6480",
            }}
          >
            <Icon name={m.icon} size={13} color={outreachMethod === m.id ? "#4F6EF7" : "#5A6480"} />
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );

  const accountSection = showAccountSelector ? (
    <div key="account" style={{ animation: "slideUp 0.2s ease" }}>
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "#8B93A8",
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          marginBottom: 10,
        }}
      >
        Send From
      </div>
      <AccountDropdown
        accounts={accounts}
        selected={selectedAccount}
        onSelect={onSelectAccount}
        onAdd={onAddAccount}
        onReconnect={onReconnect}
      />
      <button
        style={{
          marginTop: 8,
          display: "flex",
          alignItems: "center",
          gap: 6,
          width: "100%",
          padding: "9px 12px",
          border: "1.5px dashed #E8EAF0",
          borderRadius: 10,
          background: "transparent",
          cursor: "pointer",
          fontSize: 12,
          fontWeight: 500,
          color: "#8B93A8",
          justifyContent: "center",
          transition: "all 0.15s",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "#4F6EF7";
          e.currentTarget.style.color = "#4F6EF7";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "#E8EAF0";
          e.currentTarget.style.color = "#8B93A8";
        }}
        onClick={onAddAccount}
      >
        <Icon name="plus" size={13} color="currentColor" />
        Add new account
      </button>
    </div>
  ) : null;

  const sections = accountFirst
    ? [accountSection, contactSection, methodSection].filter(Boolean)
    : [contactSection, methodSection, accountSection].filter(Boolean);

  return (
    <div
      style={{
        width: panelWidth,
        flexShrink: 0,
        padding: "24px 20px",
        borderRight: "1px solid #F0F2F8",
        display: "flex",
        flexDirection: "column",
        gap: 22,
        minHeight: 0,
        overflowY: "auto",
      }}
    >
      {sections}
    </div>
  );
};

const GeneratePanel = ({
  contact,
  selectedAccount,
  accounts,
  onGenerateClick,
  generatedText,
  generating,
  selectedTone,
  messageText,
  onMessageChange,
}: {
  contact: ContactItem | undefined;
  selectedAccount: string | null;
  accounts: AccountItem[];
  onGenerateClick: (tone: string) => void;
  generatedText: string;
  generating: boolean;
  selectedTone: string | null;
  messageText: string;
  onMessageChange: (value: string) => void;
}) => {
  const acc = accounts.find((a) => a.id === selectedAccount);
  const displayText = messageText !== "" ? messageText : generatedText;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
      {acc && (
        <div
          style={{
            padding: "14px 20px",
            borderBottom: "1px solid #F0F2F8",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Avatar initials={acc.initials} color={acc.color} size={28} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#0E1629" }}>{acc.name}</div>
            <div style={{ fontSize: 11, color: "#8B93A8" }}>{acc.email}</div>
          </div>
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              padding: "2px 8px",
              borderRadius: 20,
              background: acc.status === "connected" ? "#EEFBF3" : "#FFF3EE",
              color: acc.status === "connected" ? "#2DB96B" : "#E2735A",
            }}
          >
            {acc.status === "connected" ? "● Live" : "⚠ Offline"}
          </span>
        </div>
      )}

      <div
        style={{
          flex: 1,
          width: "100%",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          overflow: "hidden",
          minWidth: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            minWidth: 0,
            border: "1.5px solid #E8EAF0",
            borderRadius: 12,
            padding: "16px",
            background: "#FAFBFD",
            display: "flex",
            flexDirection: "column",
            minHeight: 200,
            position: "relative",
            overflow: "hidden",
          }}
        >
          {!displayText && !generating && (
            <div
              style={{
                flex: 1,
                minWidth: 280,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "#EEF3FE",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="sparkle" size={22} color="#4F6EF7" />
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#0E1629" }}>Generate with AI</div>
              <div style={{ fontSize: 12, color: "#8B93A8", textAlign: "center", minWidth: 260 }}>
                High-intent, personalized outreach for <strong style={{ color: "#5A6480" }}>{contact?.name}</strong>.
                Pick a tone.
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                {TONES.map((t) => (
                  <button
                    key={t}
                    onClick={() => onGenerateClick(t)}
                    style={{
                      padding: "7px 14px",
                      border: "1.5px solid",
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.15s",
                      borderColor: selectedTone === t ? "#4F6EF7" : "#E0E4EF",
                      background: selectedTone === t ? "#4F6EF7" : "#fff",
                      color: selectedTone === t ? "#fff" : "#5A6480",
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}

          {generating && (
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", gap: 5 }}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#4F6EF7",
                      animation: `bounce 0.8s ease ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 12, color: "#8B93A8" }}>Crafting your message…</div>
            </div>
          )}

          {displayText && !generating && (
            <div style={{ flex: 1, overflow: "auto" }}>
              <textarea
                value={displayText}
                onChange={(e) => onMessageChange(e.target.value)}
                style={{
                  width: "100%",
                  height: "100%",
                  minHeight: 160,
                  border: "none",
                  background: "transparent",
                  fontSize: 13,
                  lineHeight: 1.6,
                  color: "#0E1629",
                  resize: "none",
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

type DraftIterationProps = {
  enrichedContacts: EnrichedPersona[];
  shortCode: string;
  leadId: string;
  onClose: () => void;
  initialMethod?: "email" | "linkedin";
  variant: "iteration1" | "iteration2" | "iteration3";
};

function DraftIterationContent({
  enrichedContacts,
  shortCode,
  leadId,
  onClose: _onClose,
  initialMethod,
  variant,
}: DraftIterationProps) {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id ?? "";
  const { copyToClipboard } = useCopyToClipboard();

  const contacts = useMemo(() => mapEnrichedContactsToItems(enrichedContacts), [enrichedContacts]);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<{ id: string; value: string } | null>(null);
  const [selectedOutreachConfigId, setSelectedOutreachConfigId] = useState<string | null>(null);
  const [generatedText, setGeneratedText] = useState("");
  const [editableMessage, setEditableMessage] = useState("");
  const [generating, setGenerating] = useState(false);
  const [selectedTone, setSelectedTone] = useState<string | null>(null);
  const [senderWizard, setSenderWizard] = useState<{
    mode: SenderWizardMode;
    initialConfigId: string | null;
  } | null>(null);
  const [showAccountPrompt, setShowAccountPrompt] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const pendingKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (contacts.length > 0 && !selectedContactId) setSelectedContactId(contacts[0].id);
  }, [contacts, selectedContactId]);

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
  const outreachMethod = selectedMethod?.id ?? "email";

  const { data: outreachConfigs = [], refetch: refetchConfigs } = useFetchOutreachConfigsQuery(
    { companyId },
    { skip: !companyId }
  );
  const configIds = useMemo(() => outreachConfigs.map((c) => c.id), [outreachConfigs]);

  const emailConfigIds = isEmail ? configIds : [];
  const { platformConnectedByConfigId: emailPlatformConnected, emailsByConfigId } =
    useEmailDraftConfigs(emailConfigIds);

  const prospectFirstName = selectedContact?.name?.trim().split(/\s+/)[0] ?? "";
  const prospectLinkedInUsername = useMemo(() => {
    if (selectedMethod?.id !== "linkedin" || !selectedMethod?.value) return null;
    return extractLinkedInUsername(selectedMethod.value);
  }, [selectedMethod?.id, selectedMethod?.value]);
  const linkedInConfigIds = isLinkedIn ? configIds : [];
  const { platformConnectedByConfigId: linkedInPlatformConnected, connectionStatusByConfigId } =
    useLinkedInDraftConfigs(linkedInConfigIds, prospectFirstName, prospectLinkedInUsername);

  const platformConnectedByConfigId = isEmail ? emailPlatformConnected : linkedInPlatformConnected;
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

  const { data: leadDetails } = useLeadLinkQuery({ short_code: shortCode ?? "" });
  const [requestLeadOpeningNote, { data: openingNote, isLoading: isLoadingOpeningNote }] =
    useRequestLeadOpeningNoteMutation();
  const [sendProspectOutreach, { isLoading: isSending }] = useSendProspectOutreachMutation();

  const handleGenerate = useCallback(
    (tone: string) => {
      if (!selectedContactId || !selectedMethod || !shortCode || !leadId) return;
      const isChannelScoped = selectedMethod.id === "linkedin" || selectedMethod.id === "email";
      // Version 1 & 3: require account before generate. Version 2: account only required when sending.
      if ((variant === "iteration1" || variant === "iteration3") && isChannelScoped && !selectedOutreachConfigId)
        return;

      setSelectedTone(tone);
      setGenerating(true);
      setGeneratedText("");

      const apiCacheKey = `${selectedContactId}:${selectedMethod.id}:${selectedMethod.value}`;
      const cached = leadDetails?.opening_notes?.[apiCacheKey] as any;
      if (cached) {
        setTimeout(() => {
          if (typeof cached === "object" && "subject" in cached && "body" in cached) {
            setGeneratedText(cached.body);
            setEditableMessage(cached.body);
          } else {
            const text = typeof cached === "string" ? cached : String(cached);
            setGeneratedText(text);
            setEditableMessage(text);
          }
          setGenerating(false);
        }, 800);
        return;
      }

      const key = `${selectedContactId}:${selectedMethod.id}:${selectedMethod.value}:${selectedOutreachConfigId ?? ""}`;
      pendingKeyRef.current = key;
      requestLeadOpeningNote({
        short_code: shortCode,
        lead_id: leadId,
        contact: selectedMethod.value,
        persona_id: selectedContactId,
        platform: selectedMethod.id,
        tone,
      });
    },
    [
      variant,
      selectedContactId,
      selectedMethod,
      selectedOutreachConfigId,
      shortCode,
      leadId,
      leadDetails?.opening_notes,
      requestLeadOpeningNote,
    ]
  );

  useEffect(() => {
    if (!openingNote || isLoadingOpeningNote) return;
    const key = pendingKeyRef.current;
    if (key) {
      if (typeof openingNote === "object" && "subject" in openingNote && "body" in openingNote) {
        setGeneratedText(openingNote.body);
        setEditableMessage(openingNote.body);
      } else {
        const text = typeof openingNote === "string" ? openingNote : String(openingNote);
        setGeneratedText(text);
        setEditableMessage(text);
      }
    }
    pendingKeyRef.current = null;
    setGenerating(false);
  }, [openingNote, isLoadingOpeningNote]);

  const openAddSenderWizard = useCallback(() => {
    setAccountError(null);
    setSenderWizard({
      mode: "add",
      initialConfigId: selectedOutreachConfigId,
    });
  }, [selectedOutreachConfigId]);

  const openReconnectSenderWizard = useCallback((configId: string) => {
    setSenderWizard({
      mode: "reconnect",
      initialConfigId: configId,
    });
  }, []);

  const handleSenderWizardSuccess = useCallback(
    (connectedConfigId: string | null) => {
      if (connectedConfigId) {
        setSelectedOutreachConfigId(connectedConfigId);
      }
      setSenderWizard(null);
      setShowAccountPrompt(false);
      refetchConfigs();
    },
    [refetchConfigs]
  );

  const handleCopy = useCallback(() => {
    const text = editableMessage || generatedText;
    if (text) {
      copyToClipboard(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [editableMessage, generatedText, copyToClipboard]);

  const resolvedFromEmail = useMemo(() => {
    if (!selectedOutreachConfigId || !emailsByConfigId?.[selectedOutreachConfigId]?.length) return null;
    return emailsByConfigId[selectedOutreachConfigId][0];
  }, [selectedOutreachConfigId, emailsByConfigId]);

  const messageToSend = editableMessage || generatedText;

  const doSendEmail = useCallback(() => {
    if (!leadId || !selectedContactId || !selectedMethod?.value || !selectedOutreachConfigId || !resolvedFromEmail)
      return;
    sendProspectOutreach({
      leadId,
      operation_type: "email_send",
      persona_id: selectedContactId,
      outreach_config_id: selectedOutreachConfigId,
      to_email: selectedMethod.value,
      from_email: resolvedFromEmail,
      subject: messageToSend.split("\n")[0]?.replace(/^Subject:\s*/i, "") ?? "",
      body: messageToSend,
    });
  }, [
    leadId,
    selectedContactId,
    selectedMethod,
    selectedOutreachConfigId,
    resolvedFromEmail,
    messageToSend,
    sendProspectOutreach,
  ]);

  const doSendLinkedIn = useCallback(() => {
    if (!leadId || !selectedContactId || !selectedOutreachConfigId || !selectedMethod?.value) return;
    const username = extractLinkedInUsername(selectedMethod.value);
    if (!username) return;
    const isConnected = connectionStatusByConfigId[selectedOutreachConfigId] === true;
    if (isConnected) {
      sendProspectOutreach({
        leadId,
        operation_type: "linkedin_message",
        persona_id: selectedContactId,
        outreach_config_id: selectedOutreachConfigId,
        recipient_linkedin_username: username,
        message_text: messageToSend.trim(),
      });
    } else {
      sendProspectOutreach({
        leadId,
        operation_type: "linkedin_connection_request",
        persona_id: selectedContactId,
        outreach_config_id: selectedOutreachConfigId,
        recipient_linkedin_username: username,
        invite_message: messageToSend.trim(),
      });
    }
  }, [
    leadId,
    selectedContactId,
    selectedOutreachConfigId,
    selectedMethod,
    messageToSend,
    connectionStatusByConfigId,
    sendProspectOutreach,
  ]);

  const handleSendClick = useCallback(() => {
    setAccountError(null);
    if (!selectedOutreachConfigId && (isEmail || isLinkedIn)) {
      setAccountError("Please select or add a sender account to send.");
      setShowAccountPrompt(true);
      return;
    }
    if (selectedOutreachConfigId && platformConnectedByConfigId[selectedOutreachConfigId] === false) {
      setAccountError("Please connect this sender account before sending. Use Reconnect or add a new account.");
      return;
    }
    if (isEmail) doSendEmail();
    else if (isLinkedIn) doSendLinkedIn();
  }, [selectedOutreachConfigId, isEmail, isLinkedIn, platformConnectedByConfigId, doSendEmail, doSendLinkedIn]);

  const handlePrimaryAction = useCallback(() => {
    if (editableMessage || generatedText) {
      handleSendClick();
      return;
    }
    if (variant === "iteration1" || variant === "iteration3") {
      if (!selectedOutreachConfigId && (isEmail || isLinkedIn)) {
        setAccountError("Please select or add a sender account before generating.");
        return;
      }
      if (selectedOutreachConfigId && platformConnectedByConfigId[selectedOutreachConfigId] === false) {
        setAccountError("Please connect this sender account before generating. Use Reconnect or add a new account.");
        return;
      }
    }
    handleGenerate("Concise");
  }, [
    editableMessage,
    generatedText,
    variant,
    selectedOutreachConfigId,
    isEmail,
    isLinkedIn,
    platformConnectedByConfigId,
    handleSendClick,
    handleGenerate,
  ]);

  const showAccountSelectorInPanel = variant === "iteration1" || variant === "iteration3";
  // Version 3: Contact → Outreach Method → Send From (send from below outreach method)
  const accountFirstInPanel = variant === "iteration1";
  const openEmailUrl = selectedMethod?.value
    ? `mailto:${selectedMethod.value}?body=${encodeURIComponent(messageToSend)}`
    : "#";
  const linkedInOpenUrl = selectedMethod?.value
    ? selectedMethod.value.startsWith("http")
      ? selectedMethod.value
      : `https://www.linkedin.com/in/${extractLinkedInUsername(selectedMethod.value) ?? ""}`
    : "#";

  const isV3 = variant === "iteration3";
  const containerMinWidth = isV3 ? 900 : 660;
  const rightPanelWidth = isV3 ? 680 : 600;
  const leftPanelWidth = isV3 ? 300 : 260;

  return (
    <div style={{ display: "flex", flex: 1, minWidth: containerMinWidth, overflow: "hidden", position: "relative" }}>
      <style>{`
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeDown { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-8px); } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {senderWizard && (
        <SenderAccountSetupWizard
          mode={senderWizard.mode}
          initialConfigId={senderWizard.initialConfigId}
          defaultChannel={isEmail ? "email" : "linkedin"}
          accounts={accounts}
          outreachConfigs={outreachConfigs}
          onClose={() => setSenderWizard(null)}
          onSuccess={handleSenderWizardSuccess}
        />
      )}

      <LeftPanel
        contacts={contacts}
        selectedContact={selectedContactId ?? ""}
        onSelectContact={(id) => {
          setSelectedContactId(id);
          setSelectedMethod(null);
        }}
        outreachMethod={outreachMethod}
        onSelectOutreach={(id) => {
          const m = availableMethods.find((x) => x.id === id);
          setSelectedMethod(m ?? null);
          setSelectedOutreachConfigId(null);
        }}
        accounts={accounts}
        selectedAccount={selectedOutreachConfigId}
        onSelectAccount={(id) => {
          setSelectedOutreachConfigId(id);
          setAccountError(null);
        }}
        onAddAccount={openAddSenderWizard}
        onReconnect={openReconnectSenderWizard}
        showAccountSelector={showAccountSelectorInPanel}
        accountFirst={accountFirstInPanel}
        panelWidth={leftPanelWidth}
      />

      <div
        style={{
          flex: `0 0 ${rightPanelWidth}px`,
          width: rightPanelWidth,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        {accountError && (variant === "iteration1" || variant === "iteration3") && (
          <div
            style={{
              flexShrink: 0,
              margin: "0 16px 12px",
              padding: "12px 14px",
              background: "#FFF3EE",
              border: "1.5px solid #F5AEAE",
              borderRadius: 12,
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <span style={{ flexShrink: 0, display: "inline-flex", marginTop: 1 }}>
              <Icon name="alert" size={18} color="#C8A800" />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#7A2E0E" }}>Sender account required</div>
              <div style={{ fontSize: 12, color: "#9A4A2E", marginTop: 4 }}>{accountError}</div>
              <button
                type="button"
                onClick={() => setAccountError(null)}
                style={{
                  marginTop: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#4F6EF7",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        <GeneratePanel
          contact={selectedContact ?? undefined}
          selectedAccount={selectedOutreachConfigId}
          accounts={accounts}
          onGenerateClick={handleGenerate}
          generatedText={generatedText}
          generating={generating}
          selectedTone={selectedTone}
          messageText={editableMessage}
          onMessageChange={setEditableMessage}
        />

        {showAccountPrompt && variant === "iteration2" && (
          <div
            style={{
              margin: "0 16px",
              marginBottom: 8,
              padding: "14px 16px",
              background: "#FFFBEE",
              border: "1.5px solid #F5D76E",
              borderRadius: 12,
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <Icon name="alert" size={18} color="#C8A800" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#7A5E00" }}>
                    {`Choose how to send this ${isEmail ? "email" : "message"}`}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAccountPrompt(false)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#C8A800",
                      padding: 2,
                      flexShrink: 0,
                    }}
                    aria-label="Close"
                  >
                    <Icon name="x" size={14} />
                  </button>
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#9A7800",
                    marginBottom: 10,
                  }}
                >
                  Select an outreach account to send from, or send manually.
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{ flex: "1 1 200px", minWidth: 0 }}>
                    <AccountDropdown
                      accounts={accounts}
                      selected={selectedOutreachConfigId}
                      onSelect={(id) => {
                        setSelectedOutreachConfigId(id);
                        setShowAccountPrompt(false);
                      }}
                      onAdd={openAddSenderWizard}
                      onReconnect={openReconnectSenderWizard}
                      showAdd={true}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      openAddSenderWizard();
                      setShowAccountPrompt(false);
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "9px 14px",
                      border: "1.5px solid #E8EAF0",
                      borderRadius: 9,
                      background: "#fff",
                      color: "#5A6480",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon name="user" size={13} /> Create profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            padding: "14px 20px",
            borderTop: "1px solid #F0F2F8",
            display: "flex",
            gap: 8,
            alignItems: "center",
          }}
        >
          {(editableMessage || generatedText) && (
            <>
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "9px 14px",
                  border: "1.5px solid #E8EAF0",
                  borderRadius: 9,
                  background: "#fff",
                  color: "#5A6480",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icon name="copy" size={14} /> {copied ? "Copied!" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => window.open(isEmail ? openEmailUrl : linkedInOpenUrl, "_blank", "noopener,noreferrer")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "9px 14px",
                  border: "1.5px solid #E8EAF0",
                  borderRadius: 9,
                  background: "#fff",
                  color: "#5A6480",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icon name="externalLink" size={14} /> {isEmail ? "Open email" : "Open LinkedIn"}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={generating || isSending}
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 20px",
              borderRadius: 9,
              border: "none",
              background: "#4F6EF7",
              color: "#fff",
              fontSize: 13,
              fontWeight: 600,
              cursor: generating || isSending ? "not-allowed" : "pointer",
              opacity: generating || isSending ? 0.6 : 1,
            }}
          >
            <Icon name="send" size={14} color="#fff" />
            {generatedText ? (isSending ? "Sending…" : "Send") : "Generate & Send"}
          </button>
        </div>
      </div>
    </div>
  );
}

export const Iteration1 = (props: Omit<DraftIterationProps, "variant">) => (
  <DraftIterationContent {...props} variant="iteration1" />
);

export const Iteration2 = (props: Omit<DraftIterationProps, "variant">) => (
  <DraftIterationContent {...props} variant="iteration2" />
);

export const Iteration3 = (props: Omit<DraftIterationProps, "variant">) => (
  <DraftIterationContent {...props} variant="iteration3" />
);
