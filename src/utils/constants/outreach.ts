/** Actions that do not require a template (no template selection modal). */
export const ACTIONS_WITHOUT_TEMPLATES = [
  "Call",
  "Send connection request",
  "End",
  "View profile",
  "Completed",
] as const;

export function isActionWithoutTemplate(action: string | undefined | null): boolean {
  if (!action || typeof action !== "string") return false;
  return ACTIONS_WITHOUT_TEMPLATES.some((a) => a.toLowerCase() === action.trim().toLowerCase());
}

export function requiresTemplate(action: string | undefined | null): boolean {
  return !isActionWithoutTemplate(action);
}

/** Company with optional beta_features_enabled from API. */
type CompanyWithBeta = { beta_features_enabled?: boolean } | undefined | null;

/** Returns true when the company has Outreach beta features enabled (from API). */
export function isBetaCompany(company: CompanyWithBeta): boolean {
  return Boolean(company?.beta_features_enabled);
}
