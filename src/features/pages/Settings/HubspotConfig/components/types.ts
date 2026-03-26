export interface Condition {
  property: string;
  operator: string;
  values: string[];
}

export interface ConditionGroup {
  id: string;
  logic: "AND" | "OR";
  conditions: Condition[];
}

export interface Segment {
  id: number;
  name: string;
  groups: ConditionGroup[];
  hs_list_size?: string;
}
