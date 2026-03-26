/**
 * Types for GET /v1/lead/:leadId/outreach-activity response.
 */

export type OutreachActivityProspect = {
  id: string;
  name: string;
  designation: string;
  photo_url: string;
  photo_urls: string[];
  emails: string[];
  linkedins: string[];
  phones: string[];
};

export type OutreachActivitySenderReceiver = {
  image: string | null;
  email: string | null;
  linkedin_url: string | null;
  phone: string | null;
  platform_account_id: string | null;
};

export type ConditionPathMessage = {
  subject: string | null;
  body: string | null;
  from_email?: string;
  to_email?: string;
  from_linkedin_account_id?: string;
  to_linkedin_url?: string;
};

export type ConditionPathNode = {
  node_id: string;
  node_type: string;
  step_type: string;
  channel: string;
  label: string;
};

export type ConditionPath = {
  edge_id: string;
  edge_type: string;
  delay_minutes: number;
  estimated_execution_at: string;
  message: ConditionPathMessage | null;
  node: ConditionPathNode;
};

export type ConditionPaths = {
  success: ConditionPath;
  failure: ConditionPath;
};

export type OutreachActivityMetadata = {
  drip_id?: string;
  node_id?: string;
  step_type?: string;
  platform?: string;
  [key: string]: unknown;
};

/** Thread item: executed activity (email/LinkedIn step) */
export type OutreachActivityThreadItemActivity = {
  id: string;
  thread_id: string;
  user_id: string;
  item_type: "activity";
  created_at: string;
  activity_type: string;
  activity_type_label: string;
  sequence_label: string;
  execution_mode: string;
  delivery_state: string;
  message_sent: string;
  sender: OutreachActivitySenderReceiver | null;
  receiver: OutreachActivitySenderReceiver | null;
  subject: string | null;
  body: string | null;
  description: string | null;
  condition_paths: null;
  metadata: OutreachActivityMetadata;
  platform: string;
};

/** Thread item: scheduled next step (e.g. email to be sent) — same shape as activity */
export type OutreachActivityThreadItemScheduled = {
  id: string;
  thread_id: string;
  user_id: string;
  item_type: "scheduled";
  created_at: string;
  activity_type: string;
  activity_type_label: string;
  sequence_label: string;
  execution_mode: string;
  delivery_state: string;
  message_sent: string;
  sender: OutreachActivitySenderReceiver | null;
  receiver: OutreachActivitySenderReceiver | null;
  subject: string | null;
  body: string | null;
  description: string | null;
  condition_paths: null;
  metadata: OutreachActivityMetadata;
  platform: string;
};

/** Thread item: scheduled condition check with success/failure branches */
export type OutreachActivityThreadItemScheduledCondition = {
  id: string;
  thread_id: string;
  user_id: string;
  item_type: "scheduled_condition";
  created_at: string;
  activity_type: string;
  activity_type_label: string;
  sequence_label: string;
  execution_mode: string;
  delivery_state: string;
  message_sent: string;
  sender: null;
  receiver: null;
  subject: null;
  body: null;
  description: string;
  condition_paths: ConditionPaths;
  metadata: OutreachActivityMetadata & {
    condition_paths?: ConditionPaths;
    label?: string;
    scheduled_at?: string;
    is_overdue?: boolean;
    message?: unknown;
  };
  platform: string;
};

export type OutreachActivityThreadItem =
  | OutreachActivityThreadItemActivity
  | OutreachActivityThreadItemScheduled
  | OutreachActivityThreadItemScheduledCondition;

export type OutreachActivityProspectBlock = {
  prospect: OutreachActivityProspect;
  thread_items: OutreachActivityThreadItem[];
  created_at: string;
  updated_at: string;
};

export type OutreachActivityResponse = {
  message: string;
  data: OutreachActivityProspectBlock[];
  metadata: unknown;
};
