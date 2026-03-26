import React, { useState } from "react";
import { ChevronDown, ChevronUp, PenLine } from "lucide-react";
import Avatar from "@app/components/Avatar";
import customPlayBg from "@app/assets/customplay.png";
import {
  useFetchOutreachConfigAssignToPlayQuery,
  useFetchOutreachConfigAccountsQuery,
} from "@app/services/api/backend/outreach-config";
import type { OutreachConfig, OutreachConfigEmailItem } from "@app/services/api/backend/outreach-config";
import MailIcon from "@assets/icons/social/mail.png";
import LinkedinIcon from "@assets/icons/social/linkedin.png";
import EmailSignatureDialog from "./components/EmailSignatureDialog";
import Styles from "./index.module.scss";

type SenderAccountsProps = {
  playId: string;
  companyId: string;
};

const SenderAccountCard: React.FC<{
  config: OutreachConfig;
  isExpanded: boolean;
  onToggleExpand: (configId: string) => void;
}> = ({ config, isExpanded, onToggleExpand }) => {
  const [signatureDialogEmail, setSignatureDialogEmail] = useState<string | null>(null);
  const { data: accountsData } = useFetchOutreachConfigAccountsQuery(config.id);
  const rawEmails = accountsData?.emails ?? [];
  const linkedinAccounts = accountsData?.linkedin_accounts ?? [];

  const emailList = rawEmails.map((item): { emailStr: string; signature?: string; signature_image?: string } => {
    if (typeof item === "string") return { emailStr: item };
    const e = item as OutreachConfigEmailItem;
    return { emailStr: e.email, signature: e.signature, signature_image: e.signature_image };
  });

  const signatureByEmail: Record<string, { signature?: string; signature_image?: string }> = {};
  for (const item of emailList) {
    if (item.signature || item.signature_image) {
      signatureByEmail[item.emailStr] = { signature: item.signature ?? "", signature_image: item.signature_image };
    }
  }

  const emailCount = emailList.length;
  const linkedinCount = linkedinAccounts.length;
  const profilePictureUrl = config.linkedin_profile_picture_url_large ?? null;
  const name = config.name ?? "Sender";

  const handleExpandClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleExpand(config.id);
  };

  const handleCardClick = () => {
    onToggleExpand(config.id);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggleExpand(config.id);
    }
  };

  const rootClassName = [Styles.senderAccountsCard, isExpanded ? Styles.senderAccountsCardExpanded : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClassName} onClick={handleCardClick} onKeyDown={handleCardKeyDown} role="button" tabIndex={0}>
      <div
        className={Styles.senderAccountsCardHeader}
        style={{ backgroundImage: `url(${customPlayBg})`, backgroundColor: "transparent" }}
      >
        <button
          type="button"
          className={Styles.senderAccountsCardHeaderDropdown}
          onClick={handleExpandClick}
          aria-label={isExpanded ? "Collapse" : "Expand"}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronUp size={20} strokeWidth={2} /> : <ChevronDown size={20} strokeWidth={2} />}
        </button>
      </div>
      <div className={Styles.senderAccountsCardBody}>
        <div className={Styles.senderAccountsCardAvatarWrap}>
          <Avatar name={name} size="lg" src={profilePictureUrl ?? undefined} />
        </div>
        <div className={Styles.senderAccountsCardNameRow}>
          <span className={Styles.senderAccountsCardName}>{name}</span>
          <span className={Styles.senderAccountsCardChannelTag} title="Email accounts">
            <img src={MailIcon} alt="" className={Styles.senderAccountsCardChannelTagIcon} aria-hidden />
            <span className={Styles.senderAccountsCardChannelTagCount}>{emailCount} connected</span>
          </span>
          <span className={Styles.senderAccountsCardChannelTag} title="LinkedIn accounts">
            <img src={LinkedinIcon} alt="" className={Styles.senderAccountsCardChannelTagIcon} aria-hidden />
            <span className={Styles.senderAccountsCardChannelTagCount}>{linkedinCount} connected</span>
          </span>
          {emailCount > 0 && (
            <button
              type="button"
              className={Styles.senderAccountsCardEmailSignatureBtn}
              onClick={(e) => {
                e.stopPropagation();
                setSignatureDialogEmail(emailList[0]?.emailStr ?? null);
              }}
              aria-label={
                signatureByEmail[emailList[0]?.emailStr ?? ""]
                  ? `Edit signature for ${emailList[0]?.emailStr}`
                  : `Add signature for ${emailList[0]?.emailStr}`
              }
            >
              <PenLine size={14} aria-hidden />
              <span>{signatureByEmail[emailList[0]?.emailStr ?? ""] ? "Edit signature" : "Add signature"}</span>
            </button>
          )}
        </div>
        {isExpanded && (
          <div className={Styles.senderAccountsCardDetail}>
            <div className={Styles.senderAccountsCardDetailSection}>
              <div className={Styles.senderAccountsCardDetailSectionTitle}>
                <img src={MailIcon} alt="" className={Styles.senderAccountsCardDetailSectionIcon} />
                <span className={Styles.senderAccountsCardDetailSectionLabel}>Email</span>
              </div>
              <div className={Styles.senderAccountsCardDetailList}>
                {emailList.length > 0 ? (
                  emailList.map((item) => {
                    const hasSignature = !!signatureByEmail[item.emailStr];
                    return (
                      <div key={item.emailStr} className={Styles.senderAccountsCardDetailEmailRow}>
                        <span className={Styles.senderAccountsCardDetailEmail}>{item.emailStr}</span>
                        <button
                          type="button"
                          className={Styles.senderAccountsCardDetailEmailSignatureBtn}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSignatureDialogEmail(item.emailStr);
                          }}
                          aria-label={
                            hasSignature ? `Edit signature for ${item.emailStr}` : `Add signature for ${item.emailStr}`
                          }
                        >
                          <PenLine size={14} aria-hidden />
                          <span>{hasSignature ? "Edit signature" : "Add signature"}</span>
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className={Styles.senderAccountsCardDetailEmpty}>No email accounts</div>
                )}
              </div>
            </div>
            <div className={Styles.senderAccountsCardDetailSection}>
              <div className={Styles.senderAccountsCardDetailSectionTitle}>
                <img src={LinkedinIcon} alt="" className={Styles.senderAccountsCardDetailSectionIcon} />
                <span className={Styles.senderAccountsCardDetailSectionLabel}>LinkedIn</span>
              </div>
              <div className={Styles.senderAccountsCardDetailList}>
                {linkedinAccounts.length > 0 ? (
                  linkedinAccounts.map((acc) => (
                    <div key={acc.id} className={Styles.senderAccountsCardDetailLinkedIn}>
                      {acc.name}
                    </div>
                  ))
                ) : (
                  <div className={Styles.senderAccountsCardDetailEmpty}>No LinkedIn accounts</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      {signatureDialogEmail && (
        <EmailSignatureDialog
          open={true}
          onOpenChange={(open) => !open && setSignatureDialogEmail(null)}
          outreachConfigId={config.id}
          fromEmail={signatureDialogEmail}
          initialSignature={signatureDialogEmail ? signatureByEmail[signatureDialogEmail]?.signature : undefined}
          initialSignatureImage={
            signatureDialogEmail ? signatureByEmail[signatureDialogEmail]?.signature_image : undefined
          }
        />
      )}
    </div>
  );
};

const SenderAccounts: React.FC<SenderAccountsProps> = ({ playId, companyId }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const {
    data: configs,
    isLoading,
    isError,
  } = useFetchOutreachConfigAssignToPlayQuery({ playId, companyId }, { skip: !playId || !companyId });

  const handleToggleExpand = (configId: string) => {
    setExpandedId((current) => (current === configId ? null : configId));
  };

  const rootClassName = Styles.senderAccounts;

  if (!playId || !companyId) {
    return (
      <div className={rootClassName}>
        <div className={Styles.senderAccountsEmpty}>Play or company not available.</div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className={rootClassName}>
        <div className={Styles.senderAccountsLoading}>Loading sender accounts…</div>
      </div>
    );
  }

  if (isError || !configs) {
    return (
      <div className={rootClassName}>
        <div className={Styles.senderAccountsEmpty}>Unable to load sender accounts.</div>
      </div>
    );
  }

  if (configs.length === 0) {
    return (
      <div className={rootClassName}>
        <div className={Styles.senderAccountsEmpty}>No sender accounts assigned to this play.</div>
      </div>
    );
  }

  return (
    <div className={rootClassName}>
      {configs.map((config) => (
        <SenderAccountCard
          key={config.id}
          config={config}
          isExpanded={expandedId === config.id}
          onToggleExpand={handleToggleExpand}
        />
      ))}
    </div>
  );
};

export default SenderAccounts;
