import type { DripTemplate } from "@app/services/api/backend/outreach";

export const isStaticTemplate = (template: DripTemplate | null | undefined): boolean =>
  template?.template_type === "static";

/** Body key for email: full_email if present, else body or message */
export const getBodyKeyForPlatform = (platform: string): string => {
  const p = (platform || "").toLowerCase();
  if (p === "email") return "full_email";
  return "body";
};

/** Hardcoded variable library for static templates (creation flow / quick-insert) */
export const STATIC_TEMPLATE_VARIABLE_LIBRARY: Array<{ id: string; label: string }> = [
  { id: "first_name", label: "First name" },
  { id: "last_name", label: "Last name" },
  { id: "company_name", label: "Company name" },
  { id: "lead_email", label: "Lead email" },
  { id: "job_title", label: "Job title" },
  { id: "linkedin_url", label: "LinkedIn URL" },
  { id: "custom_message", label: "Custom message" },
];

const DOUBLE_BRACKET_REGEX = /\[\[([^\]]+)\]\]/g;
const DOUBLE_BRACE_REGEX = /\{\{([^}]+)\}\}/g;

/** Extract variable names from template string (both [[var]] and {{var}}). Returns unique names in order of first occurrence. */
export const parseStaticTemplateVariables = (template: string): string[] => {
  const seen = new Set<string>();
  const order: string[] = [];
  const add = (name: string) => {
    const n = name.trim().toLowerCase();
    if (n && !seen.has(n)) {
      seen.add(n);
      order.push(n);
    }
  };
  let m: RegExpExecArray | null;
  while ((m = DOUBLE_BRACKET_REGEX.exec(template)) !== null) add(m[1]);
  DOUBLE_BRACKET_REGEX.lastIndex = 0;
  while ((m = DOUBLE_BRACE_REGEX.exec(template)) !== null) add(m[1]);
  return order;
};

/** Replace [[var]] and {{var}} in template with values from map (case-insensitive key lookup). Missing vars become "". */
export const substituteStaticTemplate = (template: string, variableValues: Record<string, string>): string => {
  const map = new Map<string, string>();
  Object.entries(variableValues).forEach(([k, v]) => map.set(k.trim().toLowerCase(), v ?? ""));
  return template
    .replace(DOUBLE_BRACKET_REGEX, (_, name) => map.get(name.trim().toLowerCase()) ?? "")
    .replace(DOUBLE_BRACE_REGEX, (_, name) => map.get(name.trim().toLowerCase()) ?? "");
};

export interface VariablePosition {
  start: number;
  end: number;
  variableName: string;
}

/** Get all variable positions in content for both [[var]] and {{var}}, sorted by start index. */
export const getVariablePositions = (content: string): VariablePosition[] => {
  const positions: VariablePosition[] = [];
  let m: RegExpExecArray | null;
  const re1 = /\[\[([^\]]+)\]\]/g;
  while ((m = re1.exec(content)) !== null) {
    positions.push({
      start: m.index,
      end: m.index + m[0].length,
      variableName: m[1].trim(),
    });
  }
  const re2 = /\{\{([^}]+)\}\}/g;
  while ((m = re2.exec(content)) !== null) {
    positions.push({
      start: m.index,
      end: m.index + m[0].length,
      variableName: m[1].trim(),
    });
  }
  positions.sort((a, b) => a.start - b.start);
  return positions;
};
