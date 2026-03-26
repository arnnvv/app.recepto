import { useMemo, useEffect, useRef } from "react";
import { useGetTaskProspectsQuery } from "@services/api";
import StepTable from "../StepTable";
import StepTableShimmer from "../StepTable/StepTableShimmer";
import { TableData } from "@features/pages/Dashboard/ManualTask/components/Steps";
import { ManualTask } from "@app/types";

type StepTableWithDataProps = {
  task: ManualTask;
  isExpanded: boolean;
  setIsExpanded: (isExpanded: string | null) => void;
  onToggle: () => void;
  onRowClick: (row: TableData) => void;
  selectedTaskId: string | null;
  selectedRowId: string | null;
  isFirstTask?: boolean;
  onInitialDataLoaded?: (taskId: string, row: TableData) => void;
};

const StepTableWithData = ({
  task,
  isExpanded,
  setIsExpanded,
  onToggle,
  onRowClick,
  selectedTaskId,
  selectedRowId,
  isFirstTask = false,
  onInitialDataLoaded,
}: StepTableWithDataProps) => {
  const hasCalledInitialRef = useRef(false);
  const { data: taskProspects, isLoading: isLoadingProspects } = useGetTaskProspectsQuery(
    { taskId: task.id },
    { skip: !task.id }
  );

  const tableData = useMemo<TableData[]>(() => {
    if (!taskProspects?.data) return [];
    return taskProspects.data.map((prospect) => ({
      id: prospect.id,
      name: prospect.name,
      companyName: prospect.company,
      task: task.task || "",
      channel: task.channel,
      count: task.counts,
      due: prospect.due_date || task.due_since || "",
      sequence: task.sequence || 0,
      emails: prospect.emails,
      linkedins: prospect.linkedins,
      phone_numbers: prospect.phone_numbers,
      notes: prospect.notes,
      task_status: prospect.task_status,
      due_date: prospect.due_date,
      lead_short_code: prospect.lead_short_code,
      completed_by: prospect.completed_by,
    }));
  }, [taskProspects, task]);

  const selectedRowIndex =
    selectedTaskId === task.id && selectedRowId != null ? tableData.findIndex((r) => r.id === selectedRowId) : -1;
  const effectiveSelectedRowIndex = selectedRowIndex >= 0 ? selectedRowIndex : undefined;

  useEffect(() => {
    if (task.id) hasCalledInitialRef.current = false;
  }, [task.id]);

  useEffect(() => {
    if (
      isFirstTask &&
      tableData.length > 0 &&
      selectedTaskId === null &&
      !hasCalledInitialRef.current &&
      onInitialDataLoaded
    ) {
      hasCalledInitialRef.current = true;
      onInitialDataLoaded(task.id, tableData[0]);
    }
  }, [isFirstTask, tableData, selectedTaskId, onInitialDataLoaded, task.id]);

  if (isLoadingProspects) {
    return <StepTableShimmer rows={5} />;
  }

  return (
    <StepTable
      data={tableData}
      onRowClick={onRowClick}
      selectedRowIndex={effectiveSelectedRowIndex}
      task={task}
      isExpanded={isExpanded}
      setIsExpanded={setIsExpanded}
      onToggle={onToggle}
    />
  );
};

export default StepTableWithData;
