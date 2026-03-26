import { useMemo, useState, useRef, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
import Styles from "./index.module.scss";
import { TabOption } from "@components/TabToggle";
import TasksSidebar from "./TasksSidebar";
import TasksTableShimmer from "./TasksTableShimmer";
import LeadsPopulationPending from "@components/LeadsPopulationPending";
import { useFetchUserQuery } from "@services/api";
import { getPlayColorScheme } from "@utils/color-scheme";
import { useGetManualTasksQuery, ManualTaskApiResponse } from "@services/api/backend/campaign";
import { formatRelativeDate } from "@utils/date";
import { useAppSelector } from "@store/index";
import { selectActiveCompany } from "@store/slices/superadmin";

// Task type icons mapping
import LinkedInIcon from "@app/assets/icons/tasks/icons8-linkedin-48.png";
import MessageIcon from "@app/assets/icons/tasks/icons8-chat-message-48.png";
import MessageSentIcon from "@app/assets/icons/tasks/icons8-chat-message-sent-48.png";
import EmailIcon from "@app/assets/icons/tasks/icons8-gmail-48.png";
import PhoneIcon from "@app/assets/icons/tasks/icons8-man-on-phone-48.png";
import TelegramIcon from "@app/assets/icons/tasks/icons8-telegram-app-48.png";
import HelpingHandIcon from "@app/assets/icons/tasks/icons8-helping-hand-48.png";

export type TaskChannel = "call" | "linkedin" | "email" | "generic" | "phone" | "sms";
export type TaskStatus = "due" | "upcoming" | "completed" | "skipped";
export type TaskPriority = "low" | "medium" | "high";

interface ManualTask {
  id: string;
  task: string;
  priority: TaskPriority;
  totalLeads: number;
  completedLeads: number;
  play?: string;
  playId?: string;
  dueSince: string;
  sequence?: string;
  ownerInitials: string;
  channel: TaskChannel;
  status: TaskStatus;
}

// Helper function to format future dates
const formatFutureDate = (date: Date): string => {
  const now = new Date();
  const diffInMs = date.getTime() - now.getTime();
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMinutes / 60);
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInHours < 1) {
    return `In ${diffInMinutes} minute${diffInMinutes !== 1 ? "s" : ""}`;
  } else if (diffInHours < 24) {
    return `In ${diffInHours} hour${diffInHours !== 1 ? "s" : ""}`;
  } else if (diffInDays === 1) {
    return "Tomorrow";
  } else {
    return `In ${diffInDays} day${diffInDays !== 1 ? "s" : ""}`;
  }
};

// Transform API response to component format
const transformApiTaskToManualTask = (apiTask: ManualTaskApiResponse): ManualTask => {
  const dueDate = new Date(apiTask.due_since);
  const now = new Date();

  // Determine status based on due date
  const isPastDue = dueDate.getTime() < now.getTime();
  const status: TaskStatus = isPastDue ? "due" : "upcoming";

  // Format due since as relative time
  const dueSince = isPastDue ? formatRelativeDate(dueDate) : formatFutureDate(dueDate);

  // Map channel types
  let channel: TaskChannel = apiTask.channel as TaskChannel;
  if (apiTask.channel === "phone") {
    channel = "call";
  }

  // Build play string with stage
  const playString = `Stage ${apiTask.sequence} of ${apiTask.play.company}`;

  return {
    id: apiTask.id,
    task: apiTask.task,
    priority: apiTask.priority,
    totalLeads: apiTask.total_leads,
    completedLeads: apiTask.completed_leads,
    play: playString,
    playId: apiTask.play?.id ?? undefined,
    dueSince: dueSince,
    sequence: `Sequence Step ${apiTask.sequence}`, // Generic sequence name
    ownerInitials: "NA", // TODO: Get from API
    channel: channel,
    status: status,
  };
};

const channelTabs: TabOption<"total" | TaskChannel>[] = [
  { value: "total", label: "All Channels" },
  { value: "call", label: "Call" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "email", label: "Email" },
];

const TasksPage: React.FC = () => {
  const [activeChannel, setActiveChannel] = useState<"total" | TaskChannel>("total");
  const [selectedTask, setSelectedTask] = useState<ManualTask | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showChannelFilter, setShowChannelFilter] = useState(false);
  const channelFilterRef = useRef<HTMLDivElement>(null);
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();
  const onboardingStatus = user?.company?.onboarding_status;

  // Fetch manual tasks from API
  const { data: tasksData, isLoading: isLoadingTasks } = useGetManualTasksQuery({
    page: 1,
    company_id: activeCompany?.id,
  });

  // TODO: Get user initials from API instead of computing client-side
  // const userInitials = useMemo(() => {
  //   if (!user?.name) return "NA";
  //   const nameParts = user.name.trim().split(/\s+/);
  //   if (nameParts.length === 1) {
  //     return nameParts[0].substring(0, 2).toUpperCase();
  //   }
  //   return `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase();
  // }, [user]);

  // Transform API data to component format
  const tasks = useMemo(() => {
    if (!tasksData?.data) return [];
    return tasksData.data.map((apiTask) => transformApiTaskToManualTask(apiTask));
  }, [tasksData]);

  // Map task types to icons
  const getTaskIcon = (task: string) => {
    const taskLower = task.toLowerCase();

    if (taskLower.includes("linkedin message") || taskLower.includes("linkedin")) {
      return LinkedInIcon;
    } else if (taskLower.includes("connection request") || taskLower.includes("connection")) {
      return HelpingHandIcon;
    } else if (taskLower.includes("call") || taskLower.includes("phone")) {
      return PhoneIcon;
    } else if (taskLower.includes("email") || taskLower.includes("mail")) {
      return EmailIcon;
    } else if (taskLower.includes("sms") || taskLower.includes("text")) {
      return TelegramIcon;
    } else if (taskLower.includes("comment") || taskLower.includes("engagement")) {
      return MessageSentIcon;
    } else {
      return MessageIcon; // Default icon for other tasks
    }
  };

  // Determine urgency level based on due time
  const getUrgencyClass = (dueSince: string) => {
    const dueSinceLower = dueSince.toLowerCase();

    // Overdue (high urgency)
    if (
      dueSinceLower.includes("hours ago") ||
      dueSinceLower.includes("day ago") ||
      dueSinceLower.includes("days ago")
    ) {
      const hoursMatch = dueSinceLower.match(/(\d+)\s*hours?\s*ago/);
      const daysMatch = dueSinceLower.match(/(\d+)\s*days?\s*ago/);

      if (hoursMatch && parseInt(hoursMatch[1]) >= 24) return "urgent";
      if (daysMatch && parseInt(daysMatch[1]) >= 1) return "urgent";
      if (dueSinceLower.includes("hours ago")) return "warning";
    }

    // Due soon (medium urgency)
    if (dueSinceLower.includes("hours ago") && !dueSinceLower.includes("day")) {
      const hoursMatch = dueSinceLower.match(/(\d+)\s*hours?\s*ago/);
      if (hoursMatch && parseInt(hoursMatch[1]) < 24) return "warning";
    }

    // On time (low urgency)
    if (dueSinceLower.includes("today") || dueSinceLower.includes("now")) {
      return "onTime";
    }

    // Future (very low urgency)
    if (dueSinceLower.includes("tomorrow") || dueSinceLower.includes("in") || dueSinceLower.includes("days")) {
      return "future";
    }

    // Default
    return "future";
  };

  const handleRowClick = (task: ManualTask) => {
    setSelectedTask(task);
    setSidebarOpen(true);
  };

  const handleCloseSidebar = () => {
    setSidebarOpen(false);
    setTimeout(() => setSelectedTask(null), 300);
  };

  const handleMarkAsDone = (personId: string, taskId: string) => {
    console.log("Mark as done:", personId, taskId);
    // TODO: Implement mark as done logic
  };

  // Close channel filter when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (channelFilterRef.current && !channelFilterRef.current.contains(event.target as Node)) {
        setShowChannelFilter(false);
      }
    };

    if (showChannelFilter) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showChannelFilter]);

  const counts = useMemo(() => {
    const byChannel: Record<"total" | TaskChannel, number> = {
      total: tasks.length,
      call: 0,
      linkedin: 0,
      email: 0,
      generic: 0,
      phone: 0,
      sms: 0,
    };
    tasks.forEach((t) => {
      byChannel[t.channel] += 1;
    });
    return { byChannel };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (activeChannel === "total") return tasks;
    return tasks.filter((t) => t.channel === activeChannel);
  }, [activeChannel, tasks]);

  // Show loading state
  if (isLoadingTasks) {
    return (
      <div className={Styles.tasksPage}>
        <div className={Styles.tasksPageCard}>
          <div className={Styles.tasksPageHeader}>
            <div className={Styles.tasksPageHeaderLeft}>
              <h1 className={Styles.tasksPageHeaderTitle}>Manual Tasks</h1>
              <p className={Styles.tasksPageHeaderSubtitle}>
                Execute and manage your manual outreach tasks created by plays
              </p>
            </div>
          </div>
          <div className={Styles.tasksPageTableWrapper}>
            <TasksTableShimmer rows={8} />
          </div>
        </div>
      </div>
    );
  }

  // Show LeadsPopulationPending if onboarding is in progress
  if (onboardingStatus === "lead_population_pending") {
    return (
      <div className={Styles.tasksPage}>
        <div className={Styles.tasksPageHeader}>
          <h1 className={Styles.tasksPageTitle}>ReachOuts</h1>
        </div>
        <LeadsPopulationPending
          variant="minimal"
          title="Your ReachOuts Are Getting Ready"
          description="We're preparing your tasks and reach-outs. This will be ready once your leads are populated."
        />
      </div>
    );
  }

  // const allSelectedInView = visibleTasks.length > 0 && visibleTasks.every((t) => selected[t.id]);
  // const selectedCount = Object.values(selected).filter(Boolean).length;

  // const toggleRow = (id: string) => setSelected((s) => ({ ...s, [id]: !s[id] }));
  // const toggleAll = () => {
  //   const updates: Record<string, boolean> = {};
  //   visibleTasks.forEach((t) => (updates[t.id] = !allSelectedInView));
  //   setSelected((s) => ({ ...s, ...updates }));
  // };

  return (
    <div className={Styles.tasksPage}>
      <div className={Styles.tasksPageCard}>
        <div className={Styles.tasksPageHeader}>
          <div className={Styles.tasksPageHeaderLeft}>
            <h1 className={Styles.tasksPageHeaderTitle}>Manual Tasks</h1>
            <p className={Styles.tasksPageHeaderSubtitle}>
              Execute and manage your manual outreach tasks created by plays
            </p>
          </div>

          <div className={Styles.tasksPageHeaderActions}>
            {/* <button
              className={[
                Styles.tasksPageExecuteButton,
                selectedCount === 0 ? Styles.tasksPageExecuteButtonDisabled : "",
              ].join(" ")}
              disabled={selectedCount === 0}
            >
              Execute Manual Tasks ({selectedCount})
            </button> */}

            <div className={Styles.tasksPageChannelFilterContainer} ref={channelFilterRef}>
              <button
                className={Styles.tasksPageChannelFilterButton}
                onClick={() => setShowChannelFilter(!showChannelFilter)}
              >
                {channelTabs.find((ch) => ch.value === activeChannel)?.label || "All Channels"}
                {counts.byChannel[activeChannel] > 0 && ` (${counts.byChannel[activeChannel]})`}
                <span className={Styles.tasksPageFilterChevron}>▼</span>
              </button>
              {showChannelFilter && (
                <div className={Styles.tasksPageChannelFilterDropdown}>
                  {channelTabs.map((channel) => (
                    <div
                      key={channel.value}
                      className={[
                        Styles.tasksPageChannelOption,
                        activeChannel === channel.value ? Styles.tasksPageChannelOptionActive : "",
                      ].join(" ")}
                      onClick={() => {
                        setActiveChannel(channel.value);
                        setShowChannelFilter(false);
                      }}
                    >
                      <span className={Styles.tasksPageChannelLabel}>{channel.label}</span>
                      {counts.byChannel[channel.value] > 0 && (
                        <span className={Styles.tasksPageChannelCount}>({counts.byChannel[channel.value]})</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={Styles.tasksPageTableWrapper}>
          <div className={Styles.tasksPageTable}>
            <div className={Styles.tasksPageTableHeader}>
              <div className={Styles.tasksPageHeaderRow}>
                {/* <div className={Styles.cellCheckbox}>
                <label className={Styles.checkboxLabel}>
                  <input type="checkbox" checked={allSelectedInView} onChange={toggleAll} />
                  <span />
                </label>
              </div> */}
                <div className={Styles.cellTask}>Task</div>
                <div className={Styles.cellPlay}>Play</div>
                <div className={Styles.cellPriority}>Priority</div>
                <div className={Styles.cellLeads}>Leads</div>

                <div className={Styles.cellDueSince}>Due Since</div>
                {/* <div className={Styles.cellOwner}>Owner</div> */}
              </div>
            </div>

            <div className={Styles.tasksPageTableBody}>
              {visibleTasks.map((t) => (
                <div key={t.id} className={Styles.tasksPageRow} onClick={() => handleRowClick(t)}>
                  {/* <div className={Styles.cellCheckbox} onClick={(e) => e.stopPropagation()}>
                    <label className={Styles.checkboxLabel}>
                      <input type="checkbox" checked={!!selected[t.id]} onChange={() => toggleRow(t.id)} />
                      <span />
                    </label>
                  </div> */}
                  <div className={Styles.cellTask}>
                    <div className={Styles.taskCell}>
                      <img src={getTaskIcon(t.task)} alt={t.task} className={Styles.taskIcon} />
                      <div className={Styles.taskContent}>
                        <p className={Styles.taskType}>{t.task}</p>
                        {(() => {
                          const s = t.play || "";
                          const stageMatch = s.match(/Stage\s+([\d\.]+)/i);
                          const step = stageMatch ? stageMatch[1] : undefined;
                          return (
                            <div className={`${Styles.sequenceContent} ${Styles.taskMeta}`}>
                              {step && <span className={Styles.stepBadge}>{`Step: ${step}`}</span>}
                              {t.sequence && <span className={Styles.sequenceText}>{t.sequence}</span>}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                  <div className={Styles.cellPlay}>
                    {(() => {
                      const s = t.play || "";
                      if (!s) return null;
                      const ofIdx = s.toLowerCase().indexOf(" of ");
                      let playName = s;
                      if (ofIdx > -1) {
                        playName = s
                          .slice(ofIdx + 4)
                          .replace(/^\s*-+\s*/i, "")
                          .trim();
                      }
                      if (/outside\s+/i.test(s)) {
                        playName = s.replace(/outside\s+/i, "").trim();
                      }

                      // Truncate play name if too long (max 30 characters)
                      const maxLength = 30;
                      const displayName = playName.length > maxLength ? `${playName.slice(0, maxLength)}...` : playName;

                      // Use global color scheme function (playId when from API, else fallback to playName)
                      const colorScheme = getPlayColorScheme(t.playId ?? playName);

                      return (
                        <span
                          className={Styles.playLink}
                          // onClick={(e) => {
                          //   e?.stopPropagation();
                          //   navigate("/dashboard/crm");
                          // }}
                          title={playName || "Play"}
                          style={
                            {
                              // backgroundColor: colorScheme.background,
                              // color: colorScheme.text,
                              // borderColor: colorScheme.primary,
                            }
                          }
                        >
                          <span className={Styles.playColorDot} style={{ backgroundColor: colorScheme.primary }} />
                          <span>{displayName || "Play"}</span>
                          <span className={Styles.goToIcon}>→</span>
                        </span>
                      );
                    })()}
                  </div>
                  <div className={Styles.cellPriority}>
                    <div className={Styles.priorityIndicator}>
                      <span
                        className={[
                          Styles.priorityBar,
                          Styles.priorityBar1,
                          t.priority === "low" || t.priority === "medium" || t.priority === "high"
                            ? Styles.priorityBarActive
                            : "",
                        ].join(" ")}
                      />
                      <span
                        className={[
                          Styles.priorityBar,
                          Styles.priorityBar2,
                          t.priority === "medium" || t.priority === "high" ? Styles.priorityBarActive : "",
                        ].join(" ")}
                      />
                      <span
                        className={[
                          Styles.priorityBar,
                          Styles.priorityBar3,
                          t.priority === "high" ? Styles.priorityBarActive : "",
                        ].join(" ")}
                      />
                    </div>
                  </div>
                  <div className={Styles.cellLeads}>
                    <div className={Styles.leadsProgress}>
                      <div className={Styles.leadsProgressBar}>
                        <div
                          className={Styles.leadsProgressFill}
                          style={{ width: `${(t.completedLeads / t.totalLeads) * 100}%` }}
                        />
                        <div
                          className={Styles.leadsProgressRemaining}
                          style={{ width: `${Math.max(100 - (t.completedLeads / t.totalLeads) * 100, 0)}%` }}
                        />
                      </div>
                      <span className={Styles.leadsCount}>
                        {t.completedLeads}/{t.totalLeads}
                      </span>
                    </div>
                  </div>

                  <div className={Styles.cellDueSince}>
                    <span className={`${Styles.dueSinceText} ${Styles[getUrgencyClass(t.dueSince)]}`}>
                      {t.dueSince}
                    </span>
                  </div>

                  {/* <div className={Styles.cellOwner}>
                    <span className={Styles.ownerBadge}>{t.ownerInitials}</span>
                  </div> */}
                </div>
              ))}

              {visibleTasks.length === 0 && (
                <div className={Styles.emptyState}>
                  <p>No tasks found</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={Styles.tasksPageFooter}>
          <span>
            Showing {visibleTasks.length} of {tasksData?.metadata?.total || tasks.length} tasks
          </span>
          <div className={Styles.pagination}>
            <button disabled>{"<"}</button>
            <select defaultValue={1}>
              <option value={1}>1</option>
            </select>
            <button disabled>{">"}</button>
          </div>
        </div>
      </div>

      {selectedTask && (
        <TasksSidebar
          isOpen={sidebarOpen}
          onClose={handleCloseSidebar}
          taskId={selectedTask.id}
          taskType={selectedTask.task}
          channel={selectedTask.channel}
          playName={selectedTask.play || ""}
          playId={selectedTask.playId}
          sequenceTemplate={selectedTask.sequence || ""}
          onMarkAsDone={handleMarkAsDone}
          priority={selectedTask.priority}
          ownerInitials={selectedTask.ownerInitials}
          onPrev={() => {
            const currentIndex = visibleTasks.findIndex((t) => t.id === selectedTask.id);
            if (currentIndex > 0) {
              const prevTask = visibleTasks[currentIndex - 1];
              setSelectedTask(prevTask);
            }
          }}
          onNext={() => {
            const currentIndex = visibleTasks.findIndex((t) => t.id === selectedTask.id);
            if (currentIndex < visibleTasks.length - 1) {
              const nextTask = visibleTasks[currentIndex + 1];
              setSelectedTask(nextTask);
            }
          }}
          canPrev={visibleTasks.findIndex((t) => t.id === selectedTask.id) > 0}
          canNext={visibleTasks.findIndex((t) => t.id === selectedTask.id) < visibleTasks.length - 1}
        />
      )}
    </div>
  );
};

export default TasksPage;
