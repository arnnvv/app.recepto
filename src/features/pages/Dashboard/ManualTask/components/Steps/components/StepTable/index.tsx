import { useMemo, useState, useCallback } from "react";
import Styles from "./index.module.scss";

export type StatusFilter = "pending" | "completed" | "skipped" | null;
import { ColumnDef } from "@tanstack/react-table";
import IndividualStep from "../IndividualStep";
import Avatar from "@app/components/Avatar";
import { TableData } from "@features/pages/Dashboard/ManualTask/components/Steps";
import { ManualTask } from "@app/types";
import GmailIcon from "@assets/icons/new/gmail.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import PhoneIcon from "@assets/icons/new/phone-blue.svg";
import AlertIcon from "@assets/icons/manual-task/alert.svg";
import CheckIcon from "@assets/icons/manual-task/checkbox.svg";
import skipIcon from "@assets/icons/manual-task/skip.svg";
import { formatRelativeDate, formatFutureDate } from "@utils/date";
import { extractLinkedInUsername } from "@utils/data-utils/leads";
import Button from "@app/components/Button";
import { ChevronDown, ChevronUp } from "lucide-react";
import HoverToggle from "@app/components/HoverToggle";

const StepTable = ({
  data,
  onRowClick,
  selectedRowIndex,
  task,
  isExpanded,
  setIsExpanded,
  onToggle,
}: {
  data: TableData[];
  onRowClick?: (row: TableData) => void;
  selectedRowIndex?: number;
  task: ManualTask;
  isExpanded?: boolean;
  setIsExpanded?: (isExpanded: string | null) => void;
  onToggle?: () => void;
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(null);

  const statusCounts = useMemo(
    () => ({
      due: data.filter((row) => row.task_status === "pending").length,
      completed: data.filter((row) => row.task_status === "completed").length,
      skipped: data.filter((row) => row.task_status === "skipped").length,
    }),
    [data]
  );

  const filteredData = useMemo(() => {
    if (!statusFilter) return data;
    return data.filter((row) => row.task_status === statusFilter);
  }, [data, statusFilter]);

  const selectedRowId = selectedRowIndex != null && data[selectedRowIndex] ? data[selectedRowIndex].id : undefined;
  const selectedRowIndexInFiltered = selectedRowId != null ? filteredData.findIndex((r) => r.id === selectedRowId) : -1;

  const handleStatusFilterClick = useCallback(
    (filter: StatusFilter) => {
      if (!isExpanded) setIsExpanded?.(task.id);
      setStatusFilter((prev) => (prev === filter ? null : filter));
    },
    [isExpanded, setIsExpanded, task.id]
  );

  const getTaskIcon = (channel: "linkedin" | "phone" | "email" | "sms") => {
    switch (channel) {
      case "linkedin":
        return LinkedInIcon;
      case "phone":
        return PhoneIcon;
      case "email":
        return GmailIcon;
    }
  };

  const getPriorityFromDueDate = (dueDate: string): "low" | "medium" | "high" => {
    const date = new Date(dueDate);
    const now = new Date();
    const diffInMs = date.getTime() - now.getTime();
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMs < 0) {
      const overdueDays = Math.abs(diffInDays);
      if (overdueDays < 1) {
        return "high";
      }
      if (overdueDays <= 3) {
        return "medium";
      }
      return "low";
    }

    if (diffInHours < 24 && diffInHours >= 0) {
      return "high";
    }

    if (diffInDays <= 2) {
      return "medium";
    }

    return "low";
  };

  const formatDueDateRelative = (dueDate: string): string => {
    const date = new Date(dueDate);
    const now = new Date();
    const isPastDue = date.getTime() < now.getTime();

    return isPastDue ? formatRelativeDate(date) : formatFutureDate(date);
  };

  const columns = useMemo<ColumnDef<TableData>[]>(() => {
    return [
      {
        accessorKey: "name",
        header: "Prospect",
        size: 300,
        cell: ({ row }) => (
          <div className={Styles.stepTableBodyCellProspect}>
            <div className={Styles.stepTableBodyCellProspectLeft}>
              <Avatar name={row.original.name} size="md" />
              <div className={Styles.stepTableBodyCellProspectInfo}>
                <span className={Styles.stepTableBodyCellProspectInfoName}>{row.original.name}</span>
                <span className={Styles.stepTableBodyCellProspectInfoCompany}>{row.original.companyName}</span>
              </div>
            </div>
            <HoverToggle className={Styles.stepTableBodyCellProspectToggle} />
          </div>
        ),
      },
      {
        accessorKey: "task",
        header: "Task",
        cell: ({ row }) => {
          const { channel, phone_numbers, linkedins, emails } = row.original;
          let displayValue = row.original.task;

          if (channel === "phone" && phone_numbers && phone_numbers.length > 0) {
            displayValue = phone_numbers[0];
          } else if (channel === "linkedin" && linkedins && linkedins.length > 0) {
            const linkedinUrl = linkedins[0];
            const username = extractLinkedInUsername(linkedinUrl);
            displayValue = username || linkedinUrl;
          } else if (channel === "email" && emails && emails.length > 0) {
            displayValue = emails[0];
          }

          return (
            <div className={Styles.stepTableBodyCellTask}>
              <img className={Styles.stepTableBodyCellTaskIcon} src={getTaskIcon(channel)} alt={channel} />
              <span className={Styles.stepTableBodyCellTaskText}>{displayValue}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "due",
        header: "Due",
        cell: ({ row }) => {
          if (row.original.task_status === "completed") {
            return <span className={[Styles.stepTableBodyCellDueBadge, Styles.done].join(" ")}>Done</span>;
          }
          const dueDate = row.original.due_date || row.original.due;
          if (!dueDate) {
            return <span className={Styles.stepTableBodyCellDueBadge}>—</span>;
          }

          const priority = getPriorityFromDueDate(dueDate);
          const formattedDate = formatDueDateRelative(dueDate);

          const priorityClass =
            priority === "high"
              ? Styles.priorityBarHigh
              : priority === "medium"
                ? Styles.priorityBarMedium
                : Styles.priorityBarLow;

          return (
            <div className={Styles.stepTableBodyCellDue}>
              <div className={Styles.stepTableBodyCellDuePriority}>
                <div className={Styles.priorityIndicator}>
                  <span
                    className={[
                      Styles.priorityBar,
                      Styles.priorityBar1,
                      priority === "low" || priority === "medium" || priority === "high" ? priorityClass : "",
                    ].join(" ")}
                  />
                  <span
                    className={[
                      Styles.priorityBar,
                      Styles.priorityBar2,
                      priority === "medium" || priority === "high" ? priorityClass : "",
                    ].join(" ")}
                  />
                  <span
                    className={[Styles.priorityBar, Styles.priorityBar3, priority === "high" ? priorityClass : ""].join(
                      " "
                    )}
                  />
                </div>
              </div>
              <span className={Styles.stepTableBodyCellDueBadge}>{formattedDate}</span>
            </div>
          );
        },
      },
      {
        accessorKey: "completed_by",
        header: "Completed by",
        size: 180,
        cell: ({ row }) => {
          const { task_status, completed_by } = row.original;
          if (task_status !== "completed" && task_status !== "skipped") {
            return <span className={Styles.stepTableBodyCellDoneByEmpty}>—</span>;
          }
          if (!completed_by?.name) {
            return <span className={Styles.stepTableBodyCellDoneByEmpty}>—</span>;
          }
          const content = (
            <div className={Styles.stepTableBodyCellDoneBy}>
              <Avatar name={completed_by.name} size="sm" />
              <span className={Styles.stepTableBodyCellDoneByText}>{completed_by.name}</span>
            </div>
          );
          return content;
        },
      },
    ];
  }, []);

  return (
    <div className={Styles.stepTable}>
      <div className={Styles.stepTableHeader} onClick={onToggle}>
        <div className={Styles.stepTableHeaderLeftRight}>
          <div className={Styles.stepTableHeaderLeft}>
            <h2 className={Styles.stepTableHeaderLeftTitle}>Step {task.sequence} :</h2>
            <div className={Styles.stepTableHeaderLeftTask}>
              <img className={Styles.stepTableHeaderLeftTaskIcon} src={getTaskIcon(task.channel)} alt={task.channel} />
              <h2 className={Styles.stepTableHeaderLeftTaskTitle}>{task.task}</h2>
            </div>
            <div className={Styles.stepTableHeaderLeftStats} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className={[
                  Styles.stepTableHeaderLeftStatsBadge,
                  Styles.due,
                  statusFilter === "pending" ? Styles.stepTableHeaderLeftStatsBadgeSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => handleStatusFilterClick("pending")}
              >
                <img src={AlertIcon} alt="" />
                <span> {statusCounts.due} due</span>
              </button>
              <button
                type="button"
                className={[
                  Styles.stepTableHeaderLeftStatsBadge,
                  Styles.done,
                  statusFilter === "completed" ? Styles.stepTableHeaderLeftStatsBadgeSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => handleStatusFilterClick("completed")}
              >
                <img src={CheckIcon} alt="" />
                <span> {statusCounts.completed} done</span>
              </button>
              <button
                type="button"
                className={[
                  Styles.stepTableHeaderLeftStatsBadge,
                  Styles.skipped,
                  statusFilter === "skipped" ? Styles.stepTableHeaderLeftStatsBadgeSelected : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => handleStatusFilterClick("skipped")}
              >
                <img src={skipIcon} alt="" />
                <span> {statusCounts.skipped} Skipped</span>
              </button>
            </div>
          </div>
          <Button variant="whiteOutline" size="small" className={Styles.stepTableHeaderButtonDesktop}>
            {isExpanded ? "Collapse" : "Expand"}
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>
        </div>

        <div className={Styles.stepTableHeaderRight} onClick={(e) => e.stopPropagation()}>
          <div className={Styles.stepTableHeaderRightStats}>
            <button
              type="button"
              className={[
                Styles.stepTableHeaderRightStatsBadge,
                Styles.due,
                statusFilter === "pending" ? Styles.stepTableHeaderRightStatsBadgeSelected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => handleStatusFilterClick("pending")}
            >
              <img src={AlertIcon} alt="" />
              <span> {statusCounts.due} due</span>
            </button>
            <button
              type="button"
              className={[
                Styles.stepTableHeaderRightStatsBadge,
                Styles.done,
                statusFilter === "completed" ? Styles.stepTableHeaderRightStatsBadgeSelected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => handleStatusFilterClick("completed")}
            >
              <img src={CheckIcon} alt="" />
              <span> {statusCounts.completed} done</span>
            </button>
            <button
              type="button"
              className={[
                Styles.stepTableHeaderRightStatsBadge,
                Styles.skipped,
                statusFilter === "skipped" ? Styles.stepTableHeaderRightStatsBadgeSelected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => handleStatusFilterClick("skipped")}
            >
              <img src={skipIcon} alt="" />
              <span> {statusCounts.skipped} Skipped</span>
            </button>
          </div>
          <Button
            variant="whiteOutline"
            size="small"
            className={Styles.stepTableHeaderRightButton}
            onClick={(e) => {
              e.stopPropagation();
              onToggle?.();
            }}
          >
            {isExpanded ? "Collapse" : "Expand"}
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>
        </div>
      </div>

      {isExpanded && (
        <>
          {filteredData.length === 0 ? (
            <div className={Styles.stepTableEmpty}>
              <div className={Styles.stepTableEmptyContent}>
                <p className={Styles.stepTableEmptyText}>
                  {statusFilter
                    ? `No ${statusFilter === "pending" ? "due" : statusFilter === "completed" ? "done" : "skipped"} prospects`
                    : "No prospects found for this step"}
                </p>
                <p className={Styles.stepTableEmptySubtext}>
                  {statusFilter
                    ? "Try selecting a different filter or clear the filter."
                    : "All prospects have been processed or there are no prospects assigned to this task."}
                </p>
              </div>
            </div>
          ) : (
            <IndividualStep
              data={filteredData}
              columns={columns}
              onRowClick={onRowClick}
              selectedRowIndex={selectedRowIndexInFiltered >= 0 ? selectedRowIndexInFiltered : undefined}
            />
          )}
        </>
      )}
    </div>
  );
};

export default StepTable;
