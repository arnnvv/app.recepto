import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";
import GmailIcon from "@assets/icons/new/gmail.svg";
import LinkedInIcon from "@assets/icons/leadsidebar/linkedin-square.svg";
import SendIcon from "@assets/icons/leadsidebar/sent.svg";
import { useGetActivityLogQuery } from "@app/services/api/backend/activity-log";
import { formatDayMonthTime } from "@utils/date";
import type { DripLog, ProspectActivityLogEntry, ProspectOutreach } from "@app/types/model/activity-log";
import ActivityIcon from "@assets/icons/leadsidebar/activity.svg";

type ActivityLogProps = {
  leadId: string;
  leadShortCode: string;
};

function getStepTypeLabel(stepType: string): string {
  switch (stepType) {
    case "Email":
      return "Lead Email Sent";
    case "Condition Check":
      return "Condition Check";
    case "LinkedIn Message":
      return "LinkedIn Message";
    case "LinkedIn Connection Request":
      return "LinkedIn Connection Request";
    case "LinkedIn View Profile":
      return "LinkedIn View Profile";
    case "LinkedIn InMail":
      return "LinkedIn InMail";
    case "Call Task":
      return "Call Task";
    default:
      return stepType || "Activity";
  }
}

function getChannelIcon(channel: string, stepType: string): string {
  const upper = channel.toUpperCase();
  if (upper === "EMAIL") return GmailIcon;
  if (upper === "LINKEDIN" || stepType.toLowerCase().includes("linkedin")) return LinkedInIcon;
  return SendIcon;
}

function getLogDescription(log: DripLog): string {
  if (log.message && log.message.trim()) return log.message;
  return `Step: ${log.step_type}`;
}

const ActivityLog = ({ leadId, leadShortCode: _leadShortCode }: ActivityLogProps) => {
  const { data: activityLogData, isLoading } = useGetActivityLogQuery({ leadId });

  const safeActivityLogData = activityLogData ?? [];
  const totalLogCount = safeActivityLogData.reduce((sum, entry) => sum + entry.logs.length, 0);
  const hasAnyLogs = safeActivityLogData.some((entry) => entry.logs.length > 0);

  const ActivityLogShimmer = () => (
    <div className={Styles.activityLogShimmer}>
      <div className={Styles.activityLogSectionTitleShimmer} />
      {[1, 2].map((blockIndex) => (
        <div key={blockIndex} className={Styles.activityLogShimmerItem}>
          <div className={Styles.activityLogShimmerHeader}>
            <div className={Styles.activityLogShimmerAvatar} />
            <div className={Styles.activityLogShimmerInfo}>
              <div className={Styles.activityLogShimmerName} />
              <div className={Styles.activityLogShimmerDesignation} />
            </div>
          </div>
          <div className={Styles.activityLogShimmerTimeline}>
            {[1, 2, 3].map((index) => (
              <div key={index} className={Styles.activityLogShimmerTimelineItem}>
                <div className={Styles.activityLogShimmerIcon} />
                <div className={Styles.activityLogShimmerContent}>
                  <div className={Styles.activityLogShimmerContentHeader}>
                    <div className={Styles.activityLogShimmerTitle} />
                    <div className={Styles.activityLogShimmerTime} />
                  </div>
                  <div className={Styles.activityLogShimmerMessage}>
                    <div className={Styles.activityLogShimmerMessageLine} />
                    <div className={Styles.activityLogShimmerMessageLineShort} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );

  const EmptyState = () => (
    <div className={Styles.activityLogEmpty}>
      <div className={Styles.activityLogEmptyIllustration}>
        <img src={ActivityIcon} alt="" className={Styles.activityLogEmptyIllustrationIcon} aria-hidden />
      </div>
      <h2 className={Styles.activityLogEmptyTitle}>No activity yet</h2>
      <p className={Styles.activityLogEmptyText}>
        Outreach activities will appear here once you start engaging with this lead.
      </p>
    </div>
  );

  if (isLoading) {
    return <ActivityLogShimmer />;
  }

  if (!activityLogData || activityLogData.length === 0 || !hasAnyLogs) {
    return <EmptyState />;
  }

  const sectionTitleClassName = Styles.activityLogSectionTitle;
  const containerClassName = Styles.activityLogContainer;

  return (
    <div className={containerClassName}>
      <h2 className={sectionTitleClassName}>Lead Activity Log ({totalLogCount})</h2>
      {activityLogData.map((entry: ProspectActivityLogEntry) => {
        const prospect: ProspectOutreach = entry.prospect;
        const logs = entry.logs;
        if (logs.length === 0) return null;

        const prospectBlockClassName = Styles.activityLogProspectBlock;
        const avatarSrc = prospect.photo_urls?.[0] ?? null;
        const metaLine = [prospect.company, prospect.position].filter(Boolean).join(" · ") || null;

        return (
          <div key={prospect.id} className={prospectBlockClassName}>
            <div className={Styles.activityLogHeader}>
              <div className={Styles.activityLogHeaderProfile}>
                <div className={Styles.activityLogHeaderProfileAvatar}>
                  <Avatar name={prospect.name} size="md" src={avatarSrc} />
                </div>
                <div className={Styles.activityLogHeaderProfileInfo}>
                  <span className={Styles.activityLogHeaderProfileInfoName}>{prospect.name}</span>
                  {metaLine && (
                    <div className={Styles.activityLogHeaderProfileInfoMeta}>
                      <span className={Styles.activityLogHeaderProfileInfoMetaTitle}>{metaLine}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={Styles.activityLogTimeline}>
              {logs.map((log: DripLog, logIndex: number) => {
                const isLastItem = logIndex === logs.length - 1;
                const iconSrc = getChannelIcon(log.channel, log.step_type);
                const title = getStepTypeLabel(log.step_type);
                const description = getLogDescription(log);
                const timeStr = formatDayMonthTime(log.executed_at);
                const itemIconClass = Styles.activityLogTimelineItemIcon;
                const contentClass = Styles.activityLogTimelineItemContent;

                return (
                  <div key={`${log.executed_at}-${logIndex}`} className={Styles.activityLogTimelineItem}>
                    {!isLastItem && <div className={Styles.activityLogTimelineItemLine} />}
                    <div className={itemIconClass}>
                      <img className={Styles.activityLogTimelineItemIconImage} src={iconSrc} alt={log.step_type} />
                    </div>
                    <div className={Styles.activityLogTimelineItemContentWrapper}>
                      <div className={contentClass}>
                        <div className={Styles.activityLogTimelineItemContentHeader}>
                          <div className={Styles.activityLogTimelineItemContentHeaderTitle}>
                            <img
                              src={iconSrc}
                              alt={log.channel}
                              className={Styles.activityLogTimelineItemContentHeaderTitleIcon}
                            />
                            <span className={Styles.activityLogTimelineItemContentHeaderTitleText}>{title}</span>
                          </div>
                          <span className={Styles.activityLogTimelineItemContentHeaderTime}>{timeStr}</span>
                        </div>
                        <div className={Styles.activityLogTimelineItemContentMessage}>
                          <p className={Styles.activityLogTimelineItemContentMessageText}>{description}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ActivityLog;
