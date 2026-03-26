export type DailyMetrics = {
  leads_unlocked: number;
  replies_received: number;
  manual_tasks_done: number;
  new_leads_found?: number;
  since_date: Date;
};

export type Notification = {
  id: string;
  message: string;
  timestamp: Date;
  path: string;
};
