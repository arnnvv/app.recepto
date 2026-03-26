import React from "react";
import { formatRelativeDate, handleLeadTime } from "@utils/date";
import Avatar from "@components/Avatar";
import ReactCountryFlag from "react-country-flag";
import { countryCodeMap } from "@utils/constants";
import Tooltip from "@components/Tooltip";
import { getPlayColorScheme } from "@utils/color-scheme";
import HoverToggle from "@app/components/HoverToggle";
import { getIconForPlay } from "@utils/data-utils/playIcon";
import SequenceStatus from "@components/SequenceStatus";
import Label from "../Label";
import { resolvePlayDisplayName, isUnreadMessage } from "../../utils";
import type { UniboxItem } from "../../types";
import Styles from "../../index.module.scss";

import EmailIcon from "@assets/icons/new/mail.svg";
import LinkedinIcon from "@assets/icons/linkedin-large.svg";
import WhatsappIcon from "@assets/icons/whatsapp.svg";
import SlackIcon from "@assets/icons/new/slack.svg";
import EmptyStateIcon from "@assets/icons/new/empty-archive.png";

const MessageSnippet: React.FC<{ subject?: string; content?: string; fallbackSnippet?: string }> = ({
  subject,
  content,
  fallbackSnippet,
}) => {
  const stripHtml = (html: string): string => {
    if (typeof window === "undefined") {
      return html
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .trim();
    }
    const tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  const truncateText = (text: string, maxLength = 100): string => {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength).trim() + "...";
  };

  if (subject && content) {
    const bodyText = stripHtml(content);
    const truncatedBody = truncateText(bodyText, 80);
    return (
      <div className={Styles.uniboxSnippetContainer}>
        <div className={Styles.uniboxSnippetHeader}>{subject}</div>
        <div className={Styles.uniboxSnippetBody}>{truncatedBody}</div>
      </div>
    );
  }

  return <div className={Styles.uniboxSnippetTitleOnly}>{fallbackSnippet || ""}</div>;
};

const EmptyState: React.FC<{ title?: string; text?: string }> = ({
  title = "No conversations yet",
  text = "It looks like there are no conversations that match your current filters.\nTry adjusting your search or filter settings.",
}) => (
  <div className={Styles.uniboxEmpty}>
    <img src={EmptyStateIcon} alt="No conversations" className={Styles.uniboxEmptyIcon} />
    <h3 className={Styles.uniboxEmptyTitle}>{title}</h3>
    <p className={Styles.uniboxEmptyText}>{text}</p>
  </div>
);

const LoadingRow: React.FC = () => (
  <div className={Styles.uniboxRow}>
    <div className={Styles.uniboxCellRecipient}>
      <div className={Styles.uniboxProfileInfoContainer}>
        <div className={Styles.uniboxAvatarContainer}>
          <div className={Styles.uniboxShimmer} style={{ width: 32, height: 32, borderRadius: "50%" }} />
        </div>
        <div className={Styles.uniboxTextContainer}>
          <div className={Styles.uniboxShimmer} style={{ width: 120, height: 16, marginBottom: 4 }} />
          <div className={Styles.uniboxShimmer} style={{ width: 80, height: 12 }} />
        </div>
      </div>
    </div>
    <div className={Styles.uniboxCellCompany}>
      <div className={Styles.uniboxShimmer} style={{ width: 100, height: 16 }} />
    </div>
    <div className={Styles.uniboxCellChannel} />
    <div className={Styles.uniboxCellContent}>
      <div className={Styles.uniboxShimmer} style={{ width: 200, height: 16 }} />
    </div>
    <div className={Styles.uniboxCellLabel}>
      <div className={Styles.uniboxShimmer} style={{ width: 80, height: 16, marginBottom: 4 }} />
      <div className={Styles.uniboxShimmer} style={{ width: 60, height: 16 }} />
    </div>
    <div className={Styles.uniboxCellSource}>
      <div className={Styles.uniboxShimmer} style={{ width: 100, height: 24, borderRadius: 4 }} />
    </div>
  </div>
);

export type UniboxTableVariant = "inbox" | "outbox" | "search";

export interface UniboxTableProps {
  variant: UniboxTableVariant;
  items: UniboxItem[];
  activeItemId: string | null;
  onRowClick: (item: UniboxItem) => void;
  loadMoreRef: (node?: Element | null) => void;
  hasMore: boolean;
  isFetching: boolean;
  instanceById: Map<string, { title: string }>;
  showEmptyState?: boolean;
  emptyTitle?: string;
  emptyText?: string;
  searchQuery?: string;
}

const COLUMN_CONFIG: Record<UniboxTableVariant, { recipient: string; label: string; source: string }> = {
  inbox: { recipient: "Sender", label: "Label", source: "Lead From" },
  outbox: { recipient: "Recipient", label: "Steps & Status", source: "Lead From" },
  search: { recipient: "Recipient", label: "Steps & Status", source: "Play" },
};

const UniboxTable: React.FC<UniboxTableProps> = ({
  variant,
  items,
  activeItemId,
  onRowClick,
  loadMoreRef,
  hasMore,
  isFetching,
  instanceById,
  showEmptyState = true,
  emptyTitle,
  emptyText,
  searchQuery,
}) => {
  const { recipient: recipientLabel, label: labelColumn, source: sourceLabel } = COLUMN_CONFIG[variant];
  const isInbox = variant === "inbox";

  const renderChannelCell = (row: UniboxItem) => {
    if (row.channels) {
      return row.channels.map((channel, idx) => {
        if (channel === "email") return <img key={idx} src={EmailIcon} alt="Email" width={16} height={16} />;
        if (channel === "linkedin") return <img key={idx} src={LinkedinIcon} alt="LinkedIn" width={16} height={16} />;
        if (channel === "whatsapp") return <img key={idx} src={WhatsappIcon} alt="WhatsApp" width={16} height={16} />;
        if (channel === "slack") return <img key={idx} src={SlackIcon} alt="Slack" width={16} height={16} />;
        return null;
      });
    }
    return (
      <>
        {row.sourceType === "email" && <img src={EmailIcon} alt="Email" width={16} height={16} />}
        {row.sourceType === "linkedin" && <img src={LinkedinIcon} alt="LinkedIn" width={16} height={16} />}
        {row.sourceType === "whatsapp" && <img src={WhatsappIcon} alt="WhatsApp" width={16} height={16} />}
        {row.sourceType === "slack" && <img src={SlackIcon} alt="Slack" width={16} height={16} />}
      </>
    );
  };

  const renderLabelCell = (row: UniboxItem) => {
    if (isInbox && row.label !== "Unclassified") {
      return <Label label={row.label} />;
    }
    return (
      <div className={Styles.uniboxStepsStatusContainer}>
        {row.sequenceStatus ? (
          <SequenceStatus status={row.sequenceStatus} displayStatus={row.displayStatus} />
        ) : (
          <span className={Styles.uniboxSnippet}>—</span>
        )}
      </div>
    );
  };

  const renderPlayCell = (row: UniboxItem) => {
    const playName = resolvePlayDisplayName(row.playId, row.sourceStage, row.playTitle, row.sequenceStep, instanceById);
    const colorScheme = getPlayColorScheme(row.playId || playName);
    const PlayIcon = getIconForPlay(playName);
    return (
      <div className={Styles.uniboxPlayTag} title={playName}>
        <div className={Styles.uniboxPlayTagIcon} style={{ backgroundColor: colorScheme.primary }}>
          <PlayIcon size={12} strokeWidth={2.5} color="white" />
        </div>
        <span className={Styles.uniboxPlayTagText}>{playName}</span>
      </div>
    );
  };

  const renderRow = (row: UniboxItem, rowIndex: number) => {
    const shouldAddTrigger = hasMore && rowIndex === Math.max(0, items.length - 5);
    const isUnread = isInbox && isUnreadMessage(row.date);
    const rowClassName = [
      Styles.uniboxRow,
      activeItemId === row.id ? Styles.uniboxRowSelected : "",
      isUnread ? Styles.uniboxRowUnread : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div
        key={row.id}
        ref={shouldAddTrigger ? loadMoreRef : undefined}
        className={rowClassName}
        aria-selected={activeItemId === row.id}
        onClick={() => onRowClick(row)}
      >
        <div className={Styles.uniboxCellRecipient}>
          <div className={Styles.uniboxProfileInfoContainer}>
            <div className={Styles.uniboxAvatarContainer}>
              <Avatar
                src={row.recipient.avatarUrl}
                name={row.recipient.name}
                size="md"
                className={Styles.uniboxAvatarContainer}
              />
            </div>
            <div className={Styles.uniboxTextContainer}>
              <p className={Styles.uniboxRecipientName}>{row.recipient.name}</p>
              <p className={Styles.uniboxRecipientTime}>{formatRelativeDate(handleLeadTime(row.date))}</p>
            </div>
          </div>
          <div className={Styles.uniboxHoverToggleWrapper}>
            <HoverToggle />
          </div>
        </div>
        <div className={Styles.uniboxCellCompany}>
          <div className={Styles.uniboxCompanyInfo}>
            {row.country && countryCodeMap(row.country) && (
              <Tooltip content={<div>{row.country}</div>} placement="top">
                <ReactCountryFlag
                  countryCode={countryCodeMap(row.country) || ""}
                  svg
                  className={Styles.uniboxCountryFlag}
                />
              </Tooltip>
            )}
            <div className={Styles.uniboxCompanyText}>
              <div className={Styles.uniboxCompanyName}>{row.company || "—"}</div>
              {row.designation && <div className={Styles.uniboxDesignation}>{row.designation}</div>}
            </div>
          </div>
        </div>
        <div className={Styles.uniboxCellChannel}>{renderChannelCell(row)}</div>
        <div className={Styles.uniboxCellContent}>
          <MessageSnippet subject={row.subject} content={row.content} fallbackSnippet={row.snippet} />
        </div>
        <div className={Styles.uniboxCellLabel}>{renderLabelCell(row)}</div>
        <div className={Styles.uniboxCellSource}>{renderPlayCell(row)}</div>
      </div>
    );
  };

  const emptyContent =
    emptyTitle || emptyText ? (
      <EmptyState title={emptyTitle} text={emptyText} />
    ) : searchQuery ? (
      <EmptyState title="No results found" text={`We couldn't find any prospects matching "${searchQuery}".`} />
    ) : (
      <EmptyState />
    );

  return (
    <div className={Styles.uniboxTable}>
      <div className={Styles.uniboxTableInner}>
        <div className={Styles.uniboxHeaderRow}>
          <div className={Styles.uniboxCellRecipient}>{recipientLabel}</div>
          <div className={Styles.uniboxCellCompany}>Company</div>
          <div className={Styles.uniboxCellChannel} />
          <div className={Styles.uniboxCellContent}>Content</div>
          <div className={Styles.uniboxCellLabel}>{labelColumn}</div>
          <div className={Styles.uniboxCellSource}>{sourceLabel}</div>
        </div>
        <div className={Styles.uniboxTableBody}>
          {items.map(renderRow)}
          {showEmptyState && items.length === 0 && !isFetching && emptyContent}
          {hasMore && isFetching && (
            <>
              <LoadingRow />
              <LoadingRow />
              <LoadingRow />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default UniboxTable;
