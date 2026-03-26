export const STEP_KEYS = [
  "select_plays",
  "select_sequence",
  "message_generation",
  "required_inputs",
  "lead_timeline",
  "select_outreach_profile",
  "sequence_review",
] as const;

export type StepKey = (typeof STEP_KEYS)[number];

export const SIDEBAR_STEPS: { key: StepKey; label: string }[] = [
  { key: "select_sequence", label: "Select sequence" },
  { key: "message_generation", label: "Drip overview" },
  { key: "required_inputs", label: "Review Messaging" },
  { key: "lead_timeline", label: "Review Leads" },
  { key: "select_outreach_profile", label: "Outreach profile" },
  { key: "sequence_review", label: "Sequence review" },
];

export const SIDEBAR_STEPS_EDIT: { key: StepKey; label: string }[] = [
  { key: "select_sequence", label: "Current sequence" },
  { key: "message_generation", label: "Drip overview" },
  { key: "required_inputs", label: "Review Messaging" },
  { key: "lead_timeline", label: "Review Leads" },
  { key: "select_outreach_profile", label: "Outreach profile" },
  { key: "sequence_review", label: "Sequence review" },
];

export const SIDEBAR_STEPS_COPY_FROM_PLAY: { key: StepKey; label: string }[] = [
  { key: "select_sequence", label: "Select play to copy from" },
  { key: "message_generation", label: "Drip overview" },
  { key: "required_inputs", label: "Review Messaging" },
  { key: "lead_timeline", label: "Review Leads" },
  { key: "select_outreach_profile", label: "Outreach profile" },
  { key: "sequence_review", label: "Sequence review" },
];

export const COPILOT_TIP_BY_STEP_EDIT: Record<string, string> = {
  select_plays:
    "You are editing the sequence setup for multiple plays at once. Changes will impact all selected campaigns.",
  select_sequence: "You are editing the current sequence. Changes you make will impact the currently running campaign.",
  message_generation:
    "Watch your messages generate. Use zoom to explore the sequence flow. Click Review Messaging when ready to edit.",
  required_inputs:
    "Review and edit the generated messages. Click on any highlighted variable to edit it. Changes apply to all steps that use the same template.",
  lead_timeline:
    "Choose which leads to include: last 14 days or no leads. Review key contacts and selection below. You can also include new leads added to the play from here on.",
  select_outreach_profile:
    "Select which sender profile(s) to use for this campaign. Emails and LinkedIn messages will be sent from the connected accounts.",
  sequence_review: "Review your choices. You can go back to any step to make changes before applying.",
};

export const COPILOT_TIP_BY_STEP: Record<string, string> = {
  select_plays:
    "Choose one or more plays you want to run this sequence on. The same configuration will apply to every selected play.",
  select_sequence: "Choose a sequence template to run for this campaign. You can change variables in the next step.",
  message_generation:
    "Watch your messages generate. Use zoom to explore the sequence flow. Click Review Messaging when ready to edit.",
  required_inputs:
    "Review and edit the generated messages. Click on any highlighted variable to edit it. Changes apply to all steps that use the same template.",
  lead_timeline:
    "Choose which leads to include: last 14 days or no leads. Review key contacts and selection below. You can also include new leads added to the play from here on.",
  select_outreach_profile:
    "Select which sender profile(s) to use for this campaign. Emails and LinkedIn messages will be sent from the connected accounts.",
  sequence_review: "Review your choices before launching. You can go back to any step to make changes.",
};

export const DEFAULT_COPILOT_TIP =
  "Complete each step to set up your campaign. You can go back to edit any step before launching.";

export const DEFAULT_COPILOT_TIP_EDIT =
  "You are editing the sequence setup. Changes will impact the currently running campaign. You can go back to any step to adjust.";

export const LEAD_TABLE_PAGE_SIZE = 10;

export const MESSAGING_REVIEW_VARIABLE_COLOR_CLASSES = [
  "variableBlockOpening",
  "variableBlockBody",
  "variableBlockAction",
  "variableBlockHighlight",
  "variableBlockEnding",
] as const;

/** Category from API; null maps to "Other" */
export const CATEGORY_OTHER = "Other";

/** Iconify icon for each category (from API) */
export const CATEGORY_ICONS: Record<string, string> = {
  "Targeting or Prospecting": "fa-solid:crosshairs",
  "Competitive Replacement": "fa-solid:crown",
  "Growth Signals": "fa-solid:chart-line",
  [CATEGORY_OTHER]: "fa-solid:folder",
};
