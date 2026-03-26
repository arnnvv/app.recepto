import type { TemplateDrip, DripTemplate, DripPreviewGeneratedTemplate } from "@services/api/backend/outreach";

const LINKEDIN_MESSAGE_SAMPLES = [
  "Hi, I noticed your company is expanding. Would you be open to a quick chat about how we can help?",
  "I saw your recent post about growth. We help companies like yours reach new audiences—happy to share a few ideas.",
  "Hello, we specialize in helping teams like yours scale outreach. Would 15 minutes this week work for a short call?",
];

const EMAIL_BODY_SAMPLES = [
  "I wanted to reach out because I think there's a strong fit between what you're building and how we help similar teams.",
  "We've seen great results with companies in your space. I'd love to share a short case study if that would be useful.",
  "Quick note: we help teams like yours improve response rates. Would you be open to a brief conversation this week?",
];

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function dummyValueForVariable(variableName: string, nodeIndex: number, channel: string): string {
  const seed = nodeIndex * 31 + variableName.length + (channel === "LINKEDIN" ? 1 : 2);
  return channel === "LINKEDIN" ? pick(LINKEDIN_MESSAGE_SAMPLES, seed) : pick(EMAIL_BODY_SAMPLES, seed);
}

/**
 * Builds a body/message template string with {{varName}} for each variable.
 */
function buildTemplateStringWithVariables(variables: { variable_name: string }[]): string {
  if (variables.length === 0) return "Your message here.";
  return variables.map((v) => `{{${v.variable_name}}}`).join(" ");
}

/**
 * Returns the content key for template_structure (message for LinkedIn, full_email or body for email).
 */
function getContentKey(_channel: string, template: DripTemplate): string {
  const platform = (template.template_platform || "").toLowerCase();
  if (platform === "email") return "full_email";
  return "message";
}

/**
 * Builds dummy generated_templates for the drip preview step.
 * One entry per action node that has a template_id; content is random-ish per channel.
 */
export function buildDummyGeneratedTemplates(
  drip: TemplateDrip | null,
  messageTemplates: DripTemplate[]
): DripPreviewGeneratedTemplate[] {
  if (!drip?.nodes?.length || !messageTemplates.length) return [];

  const templateMap = new Map(messageTemplates.map((t) => [t.id, t]));
  const result: DripPreviewGeneratedTemplate[] = [];
  let nodeIndex = 0;

  for (const node of drip.nodes) {
    if (node.node_type !== "ACTION") continue;
    const templateId = node.template_config?.template_id;
    if (!templateId) continue;

    const template = templateMap.get(templateId);
    if (!template) continue;

    const variables = template.variables_used ?? [];
    const contentKey = getContentKey(node.channel, template);
    const templateStr = buildTemplateStringWithVariables(variables);
    const variableValues = variables.map((v) => ({
      name: v.variable_name,
      output: dummyValueForVariable(v.variable_name, nodeIndex, node.channel),
    }));
    const valueMap = new Map(variableValues.map((x) => [x.name, x.output]));
    const fullMessage = templateStr.replace(/\{\{([^}]+)\}\}/g, (_, name: string) => valueMap.get(name.trim()) ?? "");

    const template_structure = [{ key: contentKey, template: templateStr, comments: "" }];
    const template_response_mapping = variableValues.map((x) => ({
      variable_name: x.name,
      value: x.output,
    }));
    const template_response = [{ key: contentKey, template: fullMessage }];

    result.push({
      node_id: node.id,
      node_label: node.label || "Send message",
      channel: node.channel,
      step_type: node.step_type,
      template_id: templateId,
      template_response,
      variable_values: variableValues,
      template_structure,
      template_response_mapping,
    });
    nodeIndex += 1;
  }

  return result;
}
