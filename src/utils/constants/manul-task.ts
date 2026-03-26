import { GroupedManualTask, ManualTask } from "@app/types";
import { TableData } from "@features/pages/Dashboard/ManualTask/components/Steps";

const DUMMY_PLAY_ID_1 = "dummy-play-1";
const DUMMY_PLAY_ID_2 = "dummy-play-2";
const DUMMY_TASK_ID_1 = "dummy-task-1";

export const DUMMY_MANUAL_PLAYS: GroupedManualTask[] = [
  {
    id: DUMMY_PLAY_ID_1,
    name: "ICP Watchlist Tracking",
    template_type: "manual",
    tasks: [
      {
        id: "dummy-task-1a",
        task: "LinkedIn",
        channel: "linkedin",
        total_leads: 0,
        completed_leads: 0,
        counts: null,
        due_since: null,
        sequence: 1,
        skip_rate_days: null,
        skip_due_at: null,
      },
      {
        id: "dummy-task-1b",
        task: "Call",
        channel: "phone",
        total_leads: 0,
        completed_leads: 0,
        counts: null,
        due_since: null,
        sequence: 2,
        skip_rate_days: null,
        skip_due_at: null,
      },
    ],
  },
  {
    id: DUMMY_PLAY_ID_2,
    name: "Org Network BOFU leads",
    template_type: "manual",
    tasks: [
      {
        id: "dummy-task-2a",
        task: "LinkedIn",
        channel: "linkedin",
        total_leads: 0,
        completed_leads: 0,
        counts: null,
        due_since: null,
        sequence: 1,
        skip_rate_days: null,
        skip_due_at: null,
      },
    ],
  },
];

export const DUMMY_SELECTED_TASKS: ManualTask[] = [
  {
    id: DUMMY_TASK_ID_1,
    task: "Sample LinkedIn task",
    total_leads: 3,
    completed_leads: 1,
    counts: { due: 2, completed: 1, skipped: 0 },
    due_since: null,
    sequence: 1,
    channel: "linkedin",
    skip_rate_days: null,
    skip_due_at: null,
  },
];

export const DUMMY_TABLE_DATA: TableData[] = [
  {
    id: "dummy-prospect-1",
    name: "Gillian Utesch",
    companyName: "Broken Glass Ceiling Marketing",
    sequence: 1,
    task: "gumoney",
    channel: "linkedin",
    count: { due: 2, completed: 1, skipped: 0 },
    due: "1 mon ago",
    task_status: "completed",
    completed_by: { id: "u1", name: "AS Aman Singh", photo_url: null },
  },
  {
    id: "dummy-prospect-2",
    name: "Lee-Martin Seymour",
    companyName: "Xref",
    sequence: 1,
    task: "leemartin seymour",
    channel: "linkedin",
    count: { due: 2, completed: 1, skipped: 0 },
    due: "1 mon ago",
    task_status: "pending",
    completed_by: { id: "", name: "", photo_url: null },
  },
  {
    id: "dummy-prospect-3",
    name: "Maximiliano Gonzalez",
    companyName: "Persat Logística GPS",
    sequence: 1,
    task: "mgonzalez-persat",
    channel: "linkedin",
    count: { due: 2, completed: 1, skipped: 0 },
    due: "1 mon ago",
    task_status: "pending",
    completed_by: { id: "", name: "", photo_url: null },
  },
];
