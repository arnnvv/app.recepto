import Styles from "./index.module.scss";
import StepTable from "./components/StepTable";
import StepTableWithData from "./components/StepTableWithData";
import { ManualTask } from "@app/types";
import { useGetTaskProspectsQuery } from "@services/api";
import ProspectsDetails from "../ProspectsDetails";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { personType } from "../ProspectsDetails";
import StepTableShimmer from "./components/StepTable/StepTableShimmer";
import ProspectsDetailsShimmer from "../ProspectsDetails/ProspectsDetailsShimmer";

export type TableData = {
  id: string;
  name: string;
  companyName: string;
  sequence: number;
  task: string;
  channel: "linkedin" | "phone" | "email" | "sms";
  count: {
    due: number;
    completed: number;
    skipped: number;
  } | null;
  due: string;
  emails?: string[];
  linkedins?: string[];
  phone_numbers?: string[];
  notes?: string;
  task_status: string;
  due_date?: string;
  lead_short_code?: string;
  completed_by: { id: string; name: string; photo_url: string | null };
};

type StepsProps = {
  selectedTasks: ManualTask[] | undefined;
  selectedPlayId: string | null;
  isLoadingManualTasks?: boolean;
  isEmptyState?: boolean;
  dummyTableData?: TableData[];
  dummySelectedTasks?: ManualTask[];
};

function tableRowToPerson(row: TableData): personType {
  return {
    name: row.name,
    company: row.companyName,
    phone_numbers: row.phone_numbers || [],
    linkedins: row.linkedins || [],
    emails: row.emails || [],
    notes: row.notes || "",
    status: row.task_status,
    lead_short_code: row.lead_short_code,
  };
}

const Steps = ({
  selectedTasks,
  selectedPlayId,
  isLoadingManualTasks,
  isEmptyState = false,
  dummyTableData,
  dummySelectedTasks,
}: StepsProps) => {
  const usePerTaskData = !isEmptyState && (selectedTasks?.length ?? 0) > 0;
  const shouldSkipProspectsQuery = usePerTaskData || isEmptyState || !selectedTasks?.[0]?.id;
  const {
    data: taskProspects,
    isLoading: isLoadingTaskProspects,
    isFetching: isFetchingTaskProspects,
  } = useGetTaskProspectsQuery({ taskId: selectedTasks?.[0]?.id || "" }, { skip: shouldSkipProspectsQuery });

  const isLoading =
    !isEmptyState &&
    (usePerTaskData ? isLoadingManualTasks : isLoadingManualTasks || isLoadingTaskProspects || isFetchingTaskProspects);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [selectedProspectDataMulti, setSelectedProspectDataMulti] = useState<personType | undefined>(undefined);
  const initialSelectionDoneRef = useRef(false);

  const tableData = useMemo<TableData[]>(() => {
    if (isEmptyState && dummyTableData?.length) return dummyTableData;
    if (!taskProspects?.data || !selectedTasks?.[0]) return [];
    return taskProspects.data.map((prospect) => ({
      id: prospect.id,
      name: prospect.name,
      companyName: prospect.company,
      task: selectedTasks[0].task || "",
      channel: selectedTasks[0].channel,
      count: selectedTasks[0].counts,
      due: prospect.due_date || selectedTasks[0].due_since || "",
      sequence: selectedTasks[0].sequence || 0,
      emails: prospect.emails,
      linkedins: prospect.linkedins,
      phone_numbers: prospect.phone_numbers,
      notes: prospect.notes,
      task_status: prospect.task_status,
      due_date: prospect.due_date,
      lead_short_code: prospect.lead_short_code,
      completed_by: prospect.completed_by,
    }));
  }, [taskProspects, selectedTasks, selectedPlayId, isEmptyState, dummyTableData]);

  const [selectedRowIndex, setSelectedRowIndex] = useState<number>(0);
  const [expandedStepId, setExpandedStepId] = useState<string | null>(null);
  const lastPlayIdRef = useRef<string | null>(selectedPlayId);
  const hasInitializedForPlayRef = useRef<boolean>(false);
  const lastExpandedPlayIdRef = useRef<string | null>(null);

  // Reset per-task selection when play changes
  useEffect(() => {
    if (lastPlayIdRef.current !== selectedPlayId) {
      lastPlayIdRef.current = selectedPlayId;
      initialSelectionDoneRef.current = false;
      setSelectedTaskId(null);
      setSelectedRowId(null);
      setSelectedProspectDataMulti(undefined);
    }
  }, [selectedPlayId]);

  // Only select first row when play changes, not when data updates from API calls (single-task / empty state)
  useEffect(() => {
    if (!usePerTaskData) {
      if (lastPlayIdRef.current !== selectedPlayId) {
        hasInitializedForPlayRef.current = false;
        lastExpandedPlayIdRef.current = null;
        setExpandedStepId(null);
        setSelectedRowIndex(0);
      }
      if (!hasInitializedForPlayRef.current) {
        if (tableData && tableData.length > 0) {
          setSelectedRowIndex(0);
          hasInitializedForPlayRef.current = true;
        } else {
          setSelectedRowIndex(0);
        }
      }
    }
  }, [selectedPlayId, tableData, usePerTaskData]);

  // Ensure selectedRowIndex is within bounds when tableData changes (single-task only)
  useEffect(() => {
    if (!usePerTaskData && tableData) {
      if (tableData.length === 0) {
        setSelectedRowIndex(0);
      } else {
        setSelectedRowIndex((prevIndex) => (prevIndex >= tableData.length ? 0 : prevIndex));
      }
    }
  }, [tableData, usePerTaskData]);

  // Expand first step when play changes
  useEffect(() => {
    if (selectedTasks && selectedTasks.length > 0 && lastExpandedPlayIdRef.current !== selectedPlayId) {
      const sortedTasks = [...selectedTasks].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
      const firstTaskId = sortedTasks[0]?.id || null;
      setExpandedStepId(firstTaskId);
      lastExpandedPlayIdRef.current = selectedPlayId;
    }
  }, [selectedTasks, selectedPlayId]);

  const sortedTasks = useMemo(() => {
    const tasks = isEmptyState && dummySelectedTasks?.length ? dummySelectedTasks : selectedTasks;
    if (!tasks) return [];
    return [...tasks].sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
  }, [selectedTasks, isEmptyState, dummySelectedTasks]);

  const handleStepToggle = (stepId: string) => {
    setExpandedStepId((prev) => (prev === stepId ? null : stepId));
  };

  const selectedProspectDataFromTable = useMemo<personType | undefined>(() => {
    if (!tableData || tableData.length === 0 || selectedRowIndex < 0 || selectedRowIndex >= tableData.length)
      return undefined;
    const selectedRow = tableData[selectedRowIndex];
    if (!selectedRow) return undefined;
    return tableRowToPerson(selectedRow);
  }, [selectedRowIndex, tableData]);

  const selectedProspectData = usePerTaskData ? selectedProspectDataMulti : selectedProspectDataFromTable;

  const handleRowClick = (row: TableData) => {
    const index = tableData?.findIndex((r) => r.id === row.id);
    if (index !== undefined && index >= 0) {
      setSelectedRowIndex(index);
    }
  };

  const handleRowClickMulti = useCallback((row: TableData, taskId: string) => {
    setSelectedTaskId(taskId);
    setSelectedRowId(row.id);
    setSelectedProspectDataMulti(tableRowToPerson(row));
  }, []);

  const handleInitialDataLoaded = useCallback((taskId: string, row: TableData) => {
    if (!initialSelectionDoneRef.current) {
      initialSelectionDoneRef.current = true;
      setSelectedTaskId(taskId);
      setSelectedRowId(row.id);
      setSelectedProspectDataMulti(tableRowToPerson(row));
    }
  }, []);

  if (isLoading) {
    return (
      <div className={Styles.stepsContainer}>
        <div className={Styles.steps}>
          {selectedTasks && selectedTasks.length > 0 ? (
            [...selectedTasks]
              .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
              .map((task) => <StepTableShimmer key={task.id} rows={5} />)
          ) : (
            <StepTableShimmer rows={5} />
          )}
        </div>
        <ProspectsDetailsShimmer />
      </div>
    );
  }

  const hasNoTasks = !selectedTasks || selectedTasks.length === 0;
  const hasNoProspects = usePerTaskData ? !selectedProspectData : tableData && tableData.length === 0 && !isLoading;

  return (
    <div className={Styles.stepsContainer}>
      <div className={Styles.steps}>
        {hasNoTasks ? (
          <div className={Styles.stepsEmpty}>
            <div className={Styles.stepsEmptyContent}>
              <p className={Styles.stepsEmptyText}>No tasks available</p>
              <p className={Styles.stepsEmptySubtext}>Select a play to view its tasks and prospects.</p>
            </div>
          </div>
        ) : usePerTaskData ? (
          sortedTasks.map((task, index) => (
            <StepTableWithData
              key={task.id}
              task={task}
              isExpanded={expandedStepId === task.id}
              setIsExpanded={(id) => setExpandedStepId(id)}
              onToggle={() => handleStepToggle(task.id)}
              onRowClick={(row) => handleRowClickMulti(row, task.id)}
              selectedTaskId={selectedTaskId}
              selectedRowId={selectedRowId}
              isFirstTask={index === 0}
              onInitialDataLoaded={handleInitialDataLoaded}
            />
          ))
        ) : (
          sortedTasks.map((task) => (
            <StepTable
              key={task.id}
              data={tableData || []}
              onRowClick={handleRowClick}
              selectedRowIndex={selectedRowIndex}
              task={task}
              isExpanded={expandedStepId === task.id}
              setIsExpanded={(id) => setExpandedStepId(id)}
              onToggle={() => handleStepToggle(task.id)}
            />
          ))
        )}
      </div>

      {hasNoProspects && !hasNoTasks ? (
        <div className={Styles.prospectsDetailsEmpty}>
          <div className={Styles.prospectsDetailsEmptyContent}>
            <p className={Styles.prospectsDetailsEmptyText}>No prospect selected</p>
            <p className={Styles.prospectsDetailsEmptySubtext}>Select a prospect from the table to view details.</p>
          </div>
        </div>
      ) : (
        <ProspectsDetails
          prospectData={selectedProspectData}
          prospectId={usePerTaskData ? (selectedRowId ?? undefined) : tableData?.[selectedRowIndex]?.id}
          taskId={usePerTaskData ? (selectedTaskId ?? undefined) : selectedTasks?.[0]?.id}
        />
      )}
    </div>
  );
};

export default Steps;
