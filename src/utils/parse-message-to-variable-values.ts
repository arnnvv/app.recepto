/**
 * Parses a user-edited full message against a template string containing {{varName}} placeholders.
 * Extracts one value per variable by matching static segments and taking the text between them.
 * Used to derive variable_overrides.examples from the messaging review step.
 */

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Splits a template string into alternating static and variable segments.
 * Example: "Hello {{name}}, {{body}}" -> [ { type: 'static', content: 'Hello ' }, { type: 'variable', name: 'name' }, { type: 'static', content: ', ' }, { type: 'variable', name: 'body' } ]
 */
function splitTemplateByVariables(
  template: string
): Array<{ type: "static"; content: string } | { type: "variable"; name: string }> {
  const segments: Array<{ type: "static"; content: string } | { type: "variable"; name: string }> = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(template)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ type: "static", content: template.slice(lastIndex, m.index) });
    }
    segments.push({ type: "variable", name: m[1].trim() });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < template.length) {
    segments.push({ type: "static", content: template.slice(lastIndex) });
  }
  return segments;
}

/**
 * Given a template string with {{varName}} placeholders and the user's edited full message,
 * returns a record of variable_name -> extracted value.
 * Static parts of the template are used to locate variable boundaries in the edited message.
 */
export function parseMessageToVariableValues(templateString: string, editedMessage: string): Record<string, string> {
  const segments = splitTemplateByVariables(templateString);
  const result: Record<string, string> = {};
  if (segments.length === 0) return result;

  let remaining = editedMessage;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.type === "static") {
      const escaped = escapeRegex(seg.content);
      const re = new RegExp(`^${escaped}`, "s");
      const match = remaining.match(re);
      if (match) {
        remaining = remaining.slice(match[0].length);
      } else {
        remaining = remaining.trimStart();
      }
      continue;
    }
    if (seg.type === "variable") {
      const nextStatic = segments
        .slice(i + 1)
        .find((s): s is { type: "static"; content: string } => s.type === "static");
      if (nextStatic) {
        const escaped = escapeRegex(nextStatic.content);
        const re = new RegExp(`^([\\s\\S]*?)${escaped}`, "s");
        const match = remaining.match(re);
        if (match) {
          result[seg.name] = match[1].trim();
          remaining = remaining.slice(match[1].length);
        } else {
          result[seg.name] = remaining.trim();
          remaining = "";
        }
      } else {
        result[seg.name] = remaining.trim();
        remaining = "";
      }
    }
  }
  return result;
}
