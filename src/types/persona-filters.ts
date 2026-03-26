export interface SearchableSelectOption {
  id: string;
  label: string;
  value: string;
}

export interface FilterFieldParameter {
  key: string;
  type: "int" | "float" | "string" | "list" | "boolean" | "str" | "bool" | "list[str]" | "date";
  hint: string;
  is_required: boolean | null;
  options?: Array<{
    label: string;
    value: string;
    options?: Array<{ label: string; value: string }>; // For grouped options
  }>;
}

export interface FilterField {
  id: string;
  title: string;
  description: string;
  widget_type: string;
  // NOTE: Backend provides a `key` that uniquely identifies the filter in queries
  // For watchlist profiles we temporarily rely on this (e.g. "person.contacts.url")
  // TODO: When backend exposes a dedicated `mode` field for personas, prefer that over `key`.
  key?: string;
  group: "organization_filter" | "person_filter" | "basic_info";
  widget_parameters: {
    options?: string[] | SearchableSelectOption[];
    min?: number;
    max?: number;
    [key: string]: unknown;
  };
  parameters_type: FilterFieldParameter[];
}

export interface PersonaCreationPayload {
  name: string;
  description?: string;
  avatar_seed: string; // NEW: Single seed string instead of full avatar config
  filters: Array<{
    id: string;
    parameters: Array<{
      key: string;
      value: unknown;
    }>;
  }>;
}

export interface PersonaCreationResponse {
  message: string;
  data: unknown;
  metadata: null | unknown;
}

export interface PersonaTemplate {
  id: string;
  name: string;
  description: string;
  tags: string[];
  selected: boolean;
}

export interface Persona {
  id: string;
  name: string;
  description: string;
  tags: string[];
  peopleFilters: unknown;
  companyFilters: unknown;
  createdAt: string;
  updatedAt: string;
  isTemplate: boolean;
}
