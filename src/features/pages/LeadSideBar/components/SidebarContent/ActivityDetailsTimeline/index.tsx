import { useState } from "react";
import { Send, ChevronDown, ChevronUp, GitBranch } from "lucide-react";
import Styles from "./index.module.scss";
import { sanitizeMessageBodyHtml } from "@utils/sanitize-message-html";
import { formatDurationMinutes, formatExactLocalDateTime, formatOutreachTimelineTime } from "@utils/date";
import { useGetOutreachActivityQuery, getFlattenedThreadItems } from "@services/api/backend/lead-activity-timeline";
import type {
  OutreachActivityThreadItemActivity,
  OutreachActivityThreadItemScheduled,
  OutreachActivityThreadItemScheduledCondition,
  OutreachActivitySenderReceiver,
  ConditionPath,
} from "@app/types/model/outreach-activity";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import ActivityIcon from "@assets/icons/leadsidebar/activity.svg";

type DisplayTag = "sent" | "manually_sent" | "scheduled" | "opened" | "replied" | "bounced";

const TAG_LABELS: Record<DisplayTag, string> = {
  sent: "Sent",
  manually_sent: "Manually sent",
  scheduled: "Scheduled",
  opened: "Opened",
  replied: "Replied",
  bounced: "Bounced",
};

function getDisplayTag(
  item: OutreachActivityThreadItemActivity | OutreachActivityThreadItemScheduled
): DisplayTag | null {
  if (item.execution_mode === "manual") return "manually_sent";
  const state = item.delivery_state?.toLowerCase();
  if (state === "sent") return "sent";
  if (state === "scheduled") return "scheduled";
  if (state === "opened") return "opened";
  if (state === "replied") return "replied";
  if (state === "bounced") return "bounced";
  return item.delivery_state ? "sent" : null;
}

function getSenderOrReceiverDisplay(obj: OutreachActivitySenderReceiver | null): string {
  if (!obj) return "—";
  return obj.email ?? obj.linkedin_url ?? "—";
}

function getInitials(obj: OutreachActivitySenderReceiver | null): string {
  if (!obj) return "—";
  const email = obj.email;
  if (email) {
    const local = email.split("@")[0] ?? "";
    if (local.length >= 2) return local.slice(0, 2).toUpperCase();
    return local.length === 1 ? local.toUpperCase() : "—";
  }
  return "—";
}

type ActivityDetailsTimelineProps = {
  leadId: string;
};

type ActivityStateVariant = "loading" | "error" | "empty";

type ActivityStateProps = {
  variant: ActivityStateVariant;
};

const ACTIVITY_STATE_CONTENT: Record<ActivityStateVariant, { title: string; text: string }> = {
  loading: {
    title: "Loading activity",
    text: "Fetching outreach timeline details for this lead.",
  },
  error: {
    title: "Could not load activity",
    text: "We couldn't load outreach activity right now. Please try again shortly.",
  },
  empty: {
    title: "No activity yet",
    text: "Outreach activities will appear here once this lead enters a sequence.",
  },
};

const ActivityState = ({ variant }: ActivityStateProps) => {
  const stateContent = ACTIVITY_STATE_CONTENT[variant];
  const rootClassName = Styles.activityDetailsTimelineState;
  const illustrationClassName = Styles.activityDetailsTimelineStateIllustration;
  const iconClassName = Styles.activityDetailsTimelineStateIllustrationIcon;
  const titleClassName = Styles.activityDetailsTimelineStateTitle;
  const textClassName = Styles.activityDetailsTimelineStateText;

  return (
    <div className={rootClassName}>
      <div className={illustrationClassName}>
        <img src={ActivityIcon} alt="" className={iconClassName} aria-hidden />
      </div>
      <h2 className={titleClassName}>{stateContent.title}</h2>
      <p className={textClassName}>{stateContent.text}</p>
    </div>
  );
};

const ActivityDetailsTimeline = ({ leadId }: ActivityDetailsTimelineProps) => {
  const { data: blocks, isLoading, isError } = useGetOutreachActivityQuery({ leadId });
  const threadItems = blocks ? getFlattenedThreadItems(blocks) : [];
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [expandedBranchIds, setExpandedBranchIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleBranchExpanded = (key: string) => {
    setExpandedBranchIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading) {
    return (
      <div className={Styles.activityDetailsTimeline}>
        <div className={Styles.activityDetailsTimelineGrid}>
          <ActivityState variant="loading" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={Styles.activityDetailsTimeline}>
        <div className={Styles.activityDetailsTimelineGrid}>
          <ActivityState variant="error" />
        </div>
      </div>
    );
  }

  if (threadItems.length === 0) {
    return (
      <div className={Styles.activityDetailsTimeline}>
        <div className={Styles.activityDetailsTimelineGrid}>
          <ActivityState variant="empty" />
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.activityDetailsTimeline} role="tabpanel">
      <div className={Styles.activityDetailsTimelineGrid}>
        {threadItems.map((item, index) => {
          const isCondition = item.item_type === "scheduled_condition" && item.condition_paths != null;
          return isCondition ? (
            <ConditionTimelineItem
              key={item.id}
              item={item}
              expandedBranchIds={expandedBranchIds}
              onToggleBranch={toggleBranchExpanded}
            />
          ) : (
            <ActivityTimelineItem
              key={item.id}
              item={item}
              isExpanded={expandedIds[item.id] ?? index === 0}
              onToggleExpand={() => toggleExpanded(item.id)}
            />
          );
        })}
      </div>
    </div>
  );
};

type ActivityTimelineItemProps = {
  item: OutreachActivityThreadItemActivity | OutreachActivityThreadItemScheduled;
  isExpanded: boolean;
  onToggleExpand: () => void;
};

const ActivityTimelineItem = ({ item, isExpanded, onToggleExpand }: ActivityTimelineItemProps) => {
  const bodyClassName = [Styles.activityDetailsTimelineEmailBody, !isExpanded && Styles.collapsed]
    .filter(Boolean)
    .join(" ");
  const buttonLabel = isExpanded ? "Show less" : "Show full message";
  const ExpandIcon = isExpanded ? ChevronUp : ChevronDown;
  const tag = getDisplayTag(item);
  const senderDisplay = getSenderOrReceiverDisplay(item.sender);
  const recipientDisplay = getSenderOrReceiverDisplay(item.receiver);
  const timelineDateLabel = formatOutreachTimelineTime(item.message_sent);
  const timelineDateTitle = formatExactLocalDateTime(item.message_sent);

  // Try to get an image from receiver or sender, falling back to null
  const fallbackImage = item.receiver?.image ?? item.sender?.image ?? null;
  // Get initials from receiver or sender
  const fallbackInitials = getInitials(item.receiver) !== "—" ? getInitials(item.receiver) : getInitials(item.sender);

  const subject = item.subject ?? "";
  const body = item.body ?? "";

  const ChannelIcon =
    item.platform === "linkedin" ? (
      <img src={IconLinkedIn} alt="LinkedIn" className={Styles.activityDetailsTimelineChannelIcon} />
    ) : item.platform === "email" ? (
      <img src={IconMail} alt="Email" className={Styles.activityDetailsTimelineChannelIcon} />
    ) : (
      <Send className={Styles.activityDetailsTimelineIcon} size={18} strokeWidth={2.5} />
    );

  return (
    <div className={Styles.activityDetailsTimelineSection}>
      <div className={Styles.activityDetailsTimelineDashedBorder} />
      <div className={Styles.activityDetailsTimelineIconCircle}>{ChannelIcon}</div>
      <div className={Styles.activityDetailsTimelineDataContainer}>
        <div className={Styles.activityDetailsTimelineHeaderRow}>
          <div className={Styles.activityDetailsTimelineHeaderTop}>
            <p className={Styles.activityDetailsTimelineHeaderText}>{item.activity_type_label}</p>
            <span className={Styles.activityDetailsTimelineDate} title={timelineDateTitle}>
              {timelineDateLabel}
            </span>
          </div>
          {tag && (
            <div className={Styles.activityDetailsTimelineTags}>
              <span
                className={[Styles.activityDetailsTimelineTag, Styles[`activityDetailsTimelineTag_${tag}`]].join(" ")}
              >
                {TAG_LABELS[tag]}
              </span>
            </div>
          )}
        </div>
        <div className={Styles.activityDetailsTimelineDetail}>
          <div className={Styles.activityDetailsTimelineEmailCard}>
            <div className={Styles.activityDetailsTimelineEmailCardHeader}>
              <div className={Styles.activityDetailsTimelineSenderAvatar}>
                {fallbackImage ? (
                  <img src={fallbackImage} alt="" className={Styles.activityDetailsTimelineSenderAvatarImg} />
                ) : (
                  fallbackInitials
                )}
              </div>
              <div className={Styles.activityDetailsTimelineSenderInfo}>
                <span className={Styles.activityDetailsTimelineSenderName}>{senderDisplay}</span>
                <span className={Styles.activityDetailsTimelineSenderTo}>To: {recipientDisplay}</span>
              </div>
            </div>
            {subject ? <div className={Styles.activityDetailsTimelineEmailSubject}>{subject}</div> : null}
            <div className={bodyClassName} dangerouslySetInnerHTML={{ __html: sanitizeMessageBodyHtml(body) }} />
            {body ? (
              <button type="button" className={Styles.activityDetailsTimelineShowMoreBtn} onClick={onToggleExpand}>
                {buttonLabel}
                <ExpandIcon size={16} strokeWidth={2} />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

type ConditionTimelineItemProps = {
  item: OutreachActivityThreadItemScheduledCondition;
  expandedBranchIds: Record<string, boolean>;
  onToggleBranch: (key: string) => void;
};

const ConditionTimelineItem = ({ item, expandedBranchIds, onToggleBranch }: ConditionTimelineItemProps) => {
  const { condition_paths } = item;
  const successPath = condition_paths.success;
  const failurePath = condition_paths.failure;
  const timelineDateLabel = formatOutreachTimelineTime(item.message_sent);
  const timelineDateTitle = formatExactLocalDateTime(item.message_sent);

  return (
    <div className={Styles.activityDetailsTimelineSection}>
      <div className={Styles.activityDetailsTimelineDashedBorder} />
      <div className={Styles.activityDetailsTimelineIconCircleCondition}>
        <GitBranch className={Styles.activityDetailsTimelineIcon} size={18} strokeWidth={2.5} />
      </div>
      <div className={Styles.activityDetailsTimelineDataContainer}>
        <div className={Styles.activityDetailsTimelineHeaderRow}>
          <div className={Styles.activityDetailsTimelineHeaderTop}>
            <p className={Styles.activityDetailsTimelineHeaderText}>{item.activity_type_label}</p>
            <span className={Styles.activityDetailsTimelineDate} title={timelineDateTitle}>
              {timelineDateLabel}
            </span>
          </div>
          <div className={Styles.activityDetailsTimelineTags}>
            <span
              className={[Styles.activityDetailsTimelineTag, Styles.activityDetailsTimelineTag_scheduled].join(" ")}
            >
              {TAG_LABELS.scheduled}
            </span>
          </div>
          {item.description ? (
            <p className={Styles.activityDetailsTimelineConditionDescription}>{item.description}</p>
          ) : null}
        </div>
        <div className={Styles.activityDetailsTimelineDetail}>
          <div className={Styles.activityDetailsTimelineConditionCard}>
            <ConditionBranch
              label="If Yes"
              path={successPath}
              isExpanded={expandedBranchIds[`${item.id}-success`] ?? false}
              onToggle={() => onToggleBranch(`${item.id}-success`)}
            />
            <ConditionBranch
              label="If No"
              path={failurePath}
              isExpanded={expandedBranchIds[`${item.id}-failure`] ?? false}
              onToggle={() => onToggleBranch(`${item.id}-failure`)}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

type ConditionBranchProps = {
  label: string;
  path: ConditionPath;
  isExpanded: boolean;
  onToggle: () => void;
};

const ConditionBranch = ({ label, path, isExpanded, onToggle }: ConditionBranchProps) => {
  const { message, node, delay_minutes } = path;
  const channelUpper = node?.channel?.toUpperCase();
  const ChannelIcon =
    channelUpper === "LINKEDIN" ? (
      <img src={IconLinkedIn} alt="LinkedIn" className={Styles.activityDetailsTimelineBranchIcon} />
    ) : channelUpper === "EMAIL" ? (
      <img src={IconMail} alt="Email" className={Styles.activityDetailsTimelineBranchIcon} />
    ) : null;
  const bodyClassName = [
    Styles.activityDetailsTimelineBranchMessage,
    !isExpanded && Styles.activityDetailsTimelineBranchMessageCollapsed,
  ]
    .filter(Boolean)
    .join(" ");
  const ExpandIcon = isExpanded ? ChevronUp : ChevronDown;
  const hasContent = message != null && ((message.subject ?? "").trim() !== "" || (message.body ?? "").trim() !== "");

  return (
    <div className={Styles.activityDetailsTimelineBranch}>
      <div className={Styles.activityDetailsTimelineBranchLabel}>{label}</div>
      <div className={Styles.activityDetailsTimelineBranchContent}>
        {ChannelIcon}
        <span className={Styles.activityDetailsTimelineBranchStepLabel}>{node.label}</span>
        {delay_minutes > 0 ? (
          <span className={Styles.activityDetailsTimelineBranchDelay}>
            (after {formatDurationMinutes(delay_minutes)})
          </span>
        ) : null}
      </div>
      {hasContent && message ? (
        <>
          <div className={bodyClassName}>
            {message.subject ? (
              <div className={Styles.activityDetailsTimelineEmailSubject}>{message.subject}</div>
            ) : null}
            <div
              className={Styles.activityDetailsTimelineEmailBody}
              dangerouslySetInnerHTML={{
                __html: sanitizeMessageBodyHtml(message.body ?? ""),
              }}
            />
          </div>
          <button
            type="button"
            className={Styles.activityDetailsTimelineShowMoreBtn}
            onClick={onToggle}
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

export default ActivityDetailsTimeline;
