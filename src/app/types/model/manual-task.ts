export type ManualTask = {
  id: string;
  task: string;
  total_leads: number;
  completed_leads: number;
  counts: {
    due: number;
    completed: number;
    skipped: number;
  } | null;
  due_since: string | null;
  sequence: number;
  channel: "linkedin" | "phone" | "email" | "sms";
  skip_rate_days: number | null;
  skip_due_at: string | null;
};

export type TemplateType = "fully_automated" | "semi_automated" | "manual";

export type GroupedManualTask = {
  id: string;
  name: string;
  template_type: TemplateType;
  tasks: ManualTask[];
};
