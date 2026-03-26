import { useState, useMemo, useEffect } from "react";
import Styles from "./index.module.scss";
import CloseIcon from "@assets/icons/leadsidebar/close.svg";
import TaskPersonCard from "./TaskPersonCard";
import { ChevronUp, ChevronDown, Check } from "lucide-react";
import { getPlayColorScheme } from "@utils/color-scheme";
import { useGetTaskProspectsQuery, useUpdateTaskProspectStatusMutation } from "@services/api/backend/campaign";
import { formatRelativeDate } from "@utils/date";

// Task type icons mapping
import LinkedInIcon from "@app/assets/icons/tasks/icons8-linkedin-48.png";
import MessageIcon from "@app/assets/icons/tasks/icons8-chat-message-48.png";
import MessageSentIcon from "@app/assets/icons/tasks/icons8-chat-message-sent-48.png";
import EmailIcon from "@app/assets/icons/tasks/icons8-gmail-48.png";
import PhoneIcon from "@app/assets/icons/tasks/icons8-man-on-phone-48.png";
import TelegramIcon from "@app/assets/icons/tasks/icons8-telegram-app-48.png";
import HelpingHandIcon from "@app/assets/icons/tasks/icons8-helping-hand-48.png";
import { generateRandomAlphanumeric } from "@utils/data-utils/random";

interface TaskPerson {
  id: string;
  taskId: string;
  index: string;
  name: string;
  designation: string;
  company: string;
  photoUrl?: string;
  leadShortCode: string;
  prospectId: string; // Added to identify the specific prospect/persona
  emails?: string[];
  phones_numbers?: string[];
  linkedin: string;
  linkedins?: string[];
  sequenceStep: string;
  isCompleted: boolean;
  dueDate: string;
}

export type TaskPriority = "low" | "medium" | "high";
export type TaskChannel = "linkedin" | "email" | "call" | "generic" | "phone" | "sms";

interface TasksSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  taskId: string;
  taskType: string;
  channel: TaskChannel;
  playName: string;
  playId?: string;
  sequenceTemplate: string;
  onMarkAsDone: (personId: string, taskId: string) => void;
  priority: TaskPriority;
  ownerInitials: string;
  onPrev?: () => void;
  onNext?: () => void;
  canPrev?: boolean;
  canNext?: boolean;
}

const TasksSidebar: React.FC<TasksSidebarProps> = ({
  isOpen,
  onClose,
  taskId,
  taskType,
  playName,
  playId,
  sequenceTemplate,
  onMarkAsDone,
  priority,
  ownerInitials,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
}) => {
  // Fetch prospects data from API
  const { data: prospectsData, refetch } = useGetTaskProspectsQuery({ taskId }, { skip: !taskId });
  const [updateProspectStatus] = useUpdateTaskProspectStatusMutation();

  // Transform API data to TaskPerson format
  const people: TaskPerson[] = useMemo(() => {
    if (!prospectsData?.data) return [];
    return prospectsData.data.map((prospect, idx) => ({
      id: prospect.id,
      taskId: taskId,
      index: prospect.id + generateRandomAlphanumeric(idx),
      name: prospect.name,
      designation: prospect.title,
      company: prospect.company,
      photoUrl: prospect.photo_url || undefined,
      leadShortCode: prospect.lead_short_code,
      emails: prospect.emails,
      phone_numbers: prospect.phone_numbers,
      linkedins: prospect.linkedins,
      linkedin: prospect.linkedin_url,
      prospectId: prospect.id, // Added prospect ID for filtering specific persona
      sequenceStep: sequenceTemplate, // Use parent task's sequence
      isCompleted: prospect.task_status === "completed",
      dueDate: formatRelativeDate(new Date(prospect.latest_activity_at)),
    }));
  }, [prospectsData, sequenceTemplate]);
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
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  useEffect(() => {
    setSelectedPersonId(people.length > 0 ? people[0].index : null);
  }, [people]);

  const completedCount = people.filter((p) => p.isCompleted).length;
  const totalCount = people.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  const selectedPerson = people.find((p) => p.index === selectedPersonId);

  // Extract step number from playName (e.g., "Stage 2 of ..." -> "Step 2")
  const stepMatch = playName.match(/Stage\s+([\d.]+)/i);
  const stepNumber = stepMatch ? stepMatch[1] : null;

  // Process play name - remove "Stage X of" part
  const processedPlayName = (() => {
    const s = playName || "";
    if (!s) return "";
    const ofIdx = s.toLowerCase().indexOf(" of ");
    let name = s;
    if (ofIdx > -1) {
      name = s
        .slice(ofIdx + 4)
        .replace(/^\s*-+\s*/i, "")
        .trim();
    }
    if (/outside\s+/i.test(s)) {
      name = s.replace(/outside\s+/i, "").trim();
    }
    return name;
  })();

  // Use global color scheme function (playId when from API, else fallback to playName)
  const colorScheme = getPlayColorScheme(playId ?? processedPlayName);

  const toggleProspectStatus = async (prospectId: string, taskId: string) => {
    const person = people.find((p) => p.id === prospectId);
    const nextStatus = person?.isCompleted ? "pending" : "completed";
    try {
      await updateProspectStatus({ prospectId, status: nextStatus, taskId }).unwrap();
      refetch();
    } catch (e) {
      console.error("Failed to update prospect status", e);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={Styles.tasksSidebar}>
      <div className={Styles.tasksSidebarHeader}>
        {/* Row 1: Task Icon, Title, Badge, Play, Sequence, Navigation, Close */}
        <div className={Styles.tasksSidebarHeaderTop}>
          <div className={Styles.tasksSidebarHeaderLeft}>
            {/* Task Icon */}
            <img src={getTaskIcon(taskType)} alt={taskType} className={Styles.taskIcon} />

            {/* Task Title & Sequence Group */}
            <div className={Styles.taskInfoGroup}>
              <h3 className={Styles.tasksSidebarTitle}>{taskType}</h3>
              <div className={Styles.tasksSidebarSequenceGroup}>
                {stepNumber && <span className={Styles.tasksSidebarStepBadge}>{stepNumber}</span>}
                <span className={Styles.tasksSidebarSequence}>{sequenceTemplate}</span>
              </div>
            </div>

            {/* Play Tag */}
            <span
              className={Styles.tasksSidebarPlayTag}
              style={{
                backgroundColor: colorScheme.background,
                color: colorScheme.text,
                borderColor: colorScheme.primary,
              }}
            >
              <span className={Styles.tasksSidebarPlayColorDot} style={{ backgroundColor: colorScheme.primary }} />
              <span>{processedPlayName || "Play"}</span>
            </span>
          </div>

          <div className={Styles.tasksSidebarHeaderRight}>
            {/* Navigation Controls */}
            <div className={Styles.tasksSidebarNavGroup}>
              <button
                className={`${Styles.tasksSidebarNavBtn} ${Styles.tasksSidebarNavBtnLeft}`}
                aria-label="Previous task"
                onClick={onPrev}
                disabled={!canPrev}
              >
                <ChevronUp size={16} />
              </button>
              <button
                className={`${Styles.tasksSidebarNavBtn} ${Styles.tasksSidebarNavBtnRight}`}
                aria-label="Next task"
                onClick={onNext}
                disabled={!canNext}
              >
                <ChevronDown size={16} />
              </button>
            </div>

            <div className={Styles.tasksSidebarDivider} />

            <button className={Styles.tasksSidebarCloseBtn} onClick={onClose}>
              <img src={CloseIcon} alt="close" />
            </button>
          </div>
        </div>

        {/* Row 2: Priority, Owner, Progress Bar, Mark All Button */}
        <div className={Styles.tasksSidebarHeaderBottom}>
          {/* Priority Indicator */}
          <div className={Styles.tasksSidebarPriority}>
            <span className={Styles.tasksSidebarLabel}>Priority:</span>
            <div className={Styles.priorityIndicator}>
              <span
                className={`${Styles.priorityBar} ${Styles.priorityBar1} ${
                  priority === "low" || priority === "medium" || priority === "high" ? Styles.priorityBarActive : ""
                }`}
              />
              <span
                className={`${Styles.priorityBar} ${Styles.priorityBar2} ${
                  priority === "medium" || priority === "high" ? Styles.priorityBarActive : ""
                }`}
              />
              <span
                className={`${Styles.priorityBar} ${Styles.priorityBar3} ${
                  priority === "high" ? Styles.priorityBarActive : ""
                }`}
              />
            </div>
          </div>

          {/* Owner Badge */}
          <div className={Styles.tasksSidebarOwner}>
            <span className={Styles.tasksSidebarLabel}>Owner:</span>
            <span className={Styles.ownerBadge}>{ownerInitials}</span>
          </div>

          {/* Progress Bar */}
          <div className={Styles.tasksSidebarProgress}>
            <div className={Styles.progressBarWrapper}>
              <div className={Styles.progressBar}>
                <div className={Styles.progressBarFill} style={{ width: `${progressPercentage}%` }} />
              </div>
            </div>
            <span className={Styles.progressText}>
              {completedCount}/{totalCount}
            </span>
          </div>

          {/* Mark All Button */}
          {/* <button
            className={Styles.markAllButton}
            onClick={handleMarkAllAsDone}
            disabled={completedCount === totalCount}
          >
            <Check size={16} />
            <span>Mark All</span>
          </button> */}
        </div>
      </div>

      <div className={Styles.tasksSidebarBody}>
        {/* Left: People List */}
        <div className={Styles.peopleList}>
          {people.map((person) => (
            <button
              key={person.id}
              className={`${Styles.personListItem} ${
                selectedPersonId === person.index ? Styles.personListItemActive : ""
              } ${person.isCompleted ? Styles.personListItemCompleted : ""}`}
              onClick={() => setSelectedPersonId(person.index)}
            >
              <div className={Styles.personListItemInfo}>
                <span className={Styles.personListItemName}>{person.name}</span>
                <span className={Styles.personListItemMeta}>
                  {person.designation} • {person.company}
                </span>
                <span className={`${Styles.personDueDate} ${Styles[getUrgencyClass(person.dueDate)]}`}>
                  {person.dueDate}
                </span>
              </div>
              {person.isCompleted && (
                <div className={Styles.completedBadge}>
                  <Check size={12} />
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Right: Detail Panel */}
        {selectedPerson && (
          <div className={Styles.detailPanel}>
            <TaskPersonCard
              person={selectedPerson}
              onMarkAsDone={(id) => {
                toggleProspectStatus(id, taskId);
                onMarkAsDone(id, taskId);
              }}
              isPermanentView={true}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TasksSidebar;
