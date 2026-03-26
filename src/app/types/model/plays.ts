/** ID of a PlayInstance – the activated play variant. Used in leads filter, PlayFilter. */
export type PlayInstanceId = string;

/** ID of a CompanyPlay (PlayConfiguration). Used in config modal, API. */
export type CompanyPlayId = string;

/**
 * A company-specific play instance (activated variant).
 * Use {@link PlayInstance.id} (PlayInstanceId) for filtering leads, PlayFilter, QualifiedLead.
 * Do not confuse with CompanyPlay.id (PlayConfiguration.id / CompanyPlayId).
 */
export type PlayInstance = {
  id: PlayInstanceId;
  attached_persona_ids: string[];
  is_active: boolean;
  title: string;
  template_mapped: boolean;
  description: string;
  volume: string;
  hypothesis: string;
  order: number;
  qualifications_enabled: boolean;
  auto_enrich_phone: boolean;
  photo_url: string | null;
  daily_unlock_count?: number;
  recommended?: boolean;
  type?: "custom" | "generic";
  updated_at?: string;
  updated_by_users?: Array<{ user_id: string; name: string; updated_at?: string }>;
};

/**
 * Play catalog/template entry.
 * Its `id` is a template/catalog identifier, not a CompanyPlayId or PlayInstanceId.
 */
export type Plays = {
  id: string;
  title: string;
  description: string;
  super_category: string;
  hypothesis: string;
  photo_url: string | null;
  instances: PlayInstance[];
};

// Types for Intent Engine-based play configuration
export type PlayWidgetParameter = {
  key: string;
  value: unknown;
  type: string;
  hint: string;
  options: unknown[];
  limit: unknown | null;
  is_required: boolean;
  is_readonly: boolean;
  is_visible: boolean;
};

export type PlayWidget = {
  key: string;
  title: string;
  description: string;
  widget_type: string;
  widget_parameters: Record<string, unknown>;
  parameters: PlayWidgetParameter[];
};

export type IntentEngine = {
  intent_id: string;
  title: string;
  description: string;
  widgets: PlayWidget[];
};

export type DetailedPlayConfiguration = {
  id: CompanyPlayId;
  hypothesis: string;
  is_active: boolean;
  title: string;
  description: string;
  super_category: string;
  daily_unlock_count: number;
  attached_persona_ids: string[];
  steps: IntentEngine[]; // "steps" are Intent Engines
  updated_by_users?: Array<{
    user_id: string;
    name: string;
    updated_at?: string;
  }>;
  updated_at?: string;
  created_at?: string;
};

// Legacy types for play configuration API (kept for backward compatibility)
export type PlayConfigParameter = {
  key: string;
  type: string;
  hint: string;
  value: unknown;
};

export type PlayConfigItem = {
  id: string;
  label: string;
  widget_type:
    | "multi_select"
    | "range"
    | "text"
    | "checkbox"
    | "select"
    | "tag_input"
    | "single_select"
    | "check"
    | "multi_group";
  widget_parameters: {
    options?: string[];
    min?: number | null;
    max?: number | null;
    placeholder?: string;
    groups?: unknown[];
    [key: string]: unknown;
  };
  parameters: PlayConfigParameter[];
  required: boolean;
  readonly: boolean;
  description: string | null;
};

/**
 * Company play configuration (parent of instances).
 * Use {@link PlayConfiguration.id} (CompanyPlayId) for config modal, API calls.
 * Use {@link PlayInstance.id} (PlayInstanceId) for leads filter, PlayFilter – not this id.
 */
export type PlayConfiguration = {
  id: CompanyPlayId;
  instances: PlayInstance[];
  title: string;
  description: string;
  volume_last_week: number[];
  configuration: PlayConfigItem[];
  icp_filters: PlayConfigItem[];
  distribution_rules: string;
};

export type PlayConfigurationResponse = {
  message: string;
  data: PlayConfiguration;
  metadata: null;
};

export type CompanyPlaysResponse = {
  message: string;
  data: PlayConfiguration[];
  metadata: null;
};

export type CompanyPlayVolumeOut = {
  company_play_id: string;
  start_date: string;
  end_date: string;
  count: number;
};
