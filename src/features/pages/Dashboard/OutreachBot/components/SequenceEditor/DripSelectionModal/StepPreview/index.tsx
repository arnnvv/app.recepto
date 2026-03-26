import React from "react";
import { ExternalLink } from "lucide-react";
import Styles from "./index.module.scss";
// import LinkedInIcon from "@app/assets/icons/linkedin-large.svg";
// import EmailIcon from "@app/assets/icons/new/gmail.svg";
// import PhoneIcon from "@app/assets/icons/new/phone-blue.svg";
// import WhatsAppIcon from "@app/assets/icons/whatsapp.svg";

interface StepPreviewProps {
  steps: Array<{
    id: number;
    type: string;
    channel: string;
    status: string;
    isAutomated: boolean;
    timing: {
      delay: number;
    };
    template: {
      name: string;
      subject?: string;
    };
    variables: Array<{
      name: string;
      description: string;
      example: string;
      source: string;
    }>;
    example: {
      intentSignal: {
        type: string;
        description: string;
        example: string;
        urgency: string;
      };
      messageExample: string;
      actionDetails: string;
    };
    motivation: string;
    icon: string;
  }>;
}

// const getChannelIcon = (channel: string): JSX.Element => {
//   switch (channel.toLowerCase()) {
//     case "linkedin":
//       return <img src={LinkedInIcon} alt="LinkedIn" className={Styles.channelIconSvg} />;
//     case "email":
//       return <img src={EmailIcon} alt="Email" className={Styles.channelIconSvg} />;
//     case "phone":
//     case "call":
//       return <img src={PhoneIcon} alt="Phone" className={Styles.channelIconSvg} />;
//     case "whatsapp":
//       return <img src={WhatsAppIcon} alt="WhatsApp" className={Styles.channelIconSvg} />;
//     default:
//       return <img src={EmailIcon} alt="Email" className={Styles.channelIconSvg} />;
//   }
// };

// Helper function to parse message and extract variables
const parseMessageContent = (message: string) => {
  const parts: Array<{ type: "text" | "variable"; content: string }> = [];
  let currentIndex = 0;
  const variablePattern = /\[(\w+)\]|\{(\w+)\}/g;
  let match;

  while ((match = variablePattern.exec(message)) !== null) {
    // Add text before the variable
    if (match.index > currentIndex) {
      const text = message.substring(currentIndex, match.index);
      if (text.trim()) {
        parts.push({ type: "text", content: text });
      }
    }

    // Add the variable
    const varName = match[1] || match[2];
    parts.push({ type: "variable", content: varName });

    currentIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (currentIndex < message.length) {
    const text = message.substring(currentIndex);
    if (text.trim()) {
      parts.push({ type: "text", content: text });
    }
  }

  return parts.length > 0 ? parts : [{ type: "text", content: message }];
};

// Helper function to format variable name
const formatVariableName = (name: string): string => {
  return name.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
};

// Helper component to render variable button with tooltip
const VariableButton: React.FC<{
  variable: { name: string; description?: string };
  className?: string;
}> = ({ variable, className }) => {
  const displayName = formatVariableName(variable.name);
  const tooltipText = variable.description || displayName;

  return (
    <div className={`${className || Styles.variableButton} ${Styles.tooltipWrapper}`} data-tooltip={tooltipText}>
      <span>{displayName}</span>
      <ExternalLink size={12} className={Styles.arrowIcon} />
    </div>
  );
};

const StepPreview: React.FC<StepPreviewProps> = ({ steps }) => {
  return (
    <div className={Styles.stepsPreview}>
      {steps.map((step) => {
        const messageParts = parseMessageContent(step.example.messageExample || "");
        const hasSubject = step.template.subject;

        // Track all used variables to prevent duplication
        const usedVariableNames = new Set<string>();

        return (
          <div key={step.id} className={`${Styles.stepPreview} ${Styles[`${step.channel.toLowerCase()}-step`]}`}>
            {/* Header */}
            {/* <div className={`${Styles.stepHeader} ${Styles[step.channel.toLowerCase()]}`}>
              <div className={Styles.headerLeft}>
                {getChannelIcon(step.channel)}
                <span className={Styles.stepTitle}>
                  {(() => {
                    const templateName = step.template.name.toLowerCase();
                    // Remove "manual" or "automated" prefix if already present
                    const cleanedName = templateName.replace(/^(manual|automated)\s+/i, "");
                    return `${step.isAutomated ? "Automated " : "Manual "}${cleanedName}`;
                  })()}
                </span>
              </div>
              <div className={Styles.stepNumber}>Step {index + 1}</div>
            </div> */}

            {/* Content */}
            <div className={Styles.stepContent}>
              {/* Subject Field */}
              {hasSubject &&
                (() => {
                  const variables = step.variables || [];
                  // Find subject variable from template subject or variables
                  const subjectVar =
                    variables.find(
                      (v) =>
                        step.template.subject?.toLowerCase().includes(v.name.toLowerCase()) ||
                        step.template.subject?.toLowerCase().includes(`[${v.name}]`) ||
                        step.template.subject?.toLowerCase().includes(`{${v.name}}`)
                    ) ||
                    variables.find(
                      (v) => v.name.toLowerCase().includes("subject") || v.name.toLowerCase().includes("intent")
                    );

                  if (subjectVar && !usedVariableNames.has(subjectVar.name)) {
                    usedVariableNames.add(subjectVar.name);
                    return (
                      <div className={`${Styles.fieldRow} ${Styles.subjectFieldRow}`}>
                        <span className={Styles.fieldLabel}>SUBJECT</span>
                        <VariableButton variable={subjectVar} />
                      </div>
                    );
                  } else if (variables.length > 0 && !usedVariableNames.has(variables[0].name)) {
                    usedVariableNames.add(variables[0].name);
                    return (
                      <div className={`${Styles.fieldRow} ${Styles.subjectFieldRow}`}>
                        <span className={Styles.fieldLabel}>SUBJECT</span>
                        <VariableButton variable={variables[0]} />
                      </div>
                    );
                  }
                  return null;
                })()}

              {/* Greeting Field */}
              {messageParts.length > 0 &&
                (() => {
                  const greetingVar = messageParts.find((p) => p.type === "variable");
                  if (greetingVar && !usedVariableNames.has(greetingVar.content)) {
                    const varData = step.variables?.find((v) => v.name === greetingVar.content);
                    if (varData) {
                      usedVariableNames.add(varData.name);
                      return (
                        <div className={Styles.fieldRow}>
                          <span className={Styles.greetingText}>
                            {messageParts[0].type === "text"
                              ? messageParts[0].content.trim().split("\n")[0] || "Hey there"
                              : "Hey there"}
                          </span>
                          <VariableButton variable={varData} />
                        </div>
                      );
                    } else if (!usedVariableNames.has(greetingVar.content)) {
                      usedVariableNames.add(greetingVar.content);
                      return (
                        <div className={Styles.fieldRow}>
                          <span className={Styles.greetingText}>
                            {messageParts[0].type === "text"
                              ? messageParts[0].content.trim().split("\n")[0] || "Hey there"
                              : "Hey there"}
                          </span>
                          <VariableButton variable={{ name: greetingVar.content }} />
                        </div>
                      );
                    }
                  }
                  return null;
                })()}

              {/* Message Body Sections */}
              <div className={Styles.messageBody}>
                {/* Display variables from the message content */}
                {(() => {
                  const variables = step.variables || [];
                  const messageVariables = messageParts.filter((p) => p.type === "variable");

                  // Get unique variables from message that haven't been used yet
                  const uniqueMessageVars = new Set<string>();
                  const bodyVariables: Array<{ name: string; description?: string }> = [];

                  messageVariables.forEach((p) => {
                    if (!usedVariableNames.has(p.content) && !uniqueMessageVars.has(p.content)) {
                      uniqueMessageVars.add(p.content);
                      const varData = variables.find((v) => v.name === p.content);
                      bodyVariables.push(varData || { name: p.content });
                      usedVariableNames.add(p.content);
                    }
                  });

                  // If we have variables from message, show them
                  if (bodyVariables.length > 0) {
                    return bodyVariables.map((variable, idx) => (
                      <div key={`var-${idx}`} className={Styles.messageSection}>
                        <div className={Styles.messageSectionWrapper}>
                          <div className={Styles.variableRow}>
                            <VariableButton variable={variable} />
                            <div className={Styles.horizontalLine}></div>
                          </div>
                          <div className={Styles.placeholderLines}>
                            <div className={Styles.placeholderLine}></div>{" "}
                          </div>
                        </div>
                      </div>
                    ));
                  }

                  // Fallback: show remaining variables that haven't been used (excluding CTA)
                  const remainingVars = variables.filter((v) => !usedVariableNames.has(v.name));
                  const ctaVar = remainingVars.find(
                    (v) =>
                      v.name.toLowerCase().includes("cta") ||
                      v.name.toLowerCase().includes("action") ||
                      v.name.toLowerCase().includes("call")
                  );
                  const varsToShow = ctaVar ? remainingVars.filter((v) => v.name !== ctaVar.name) : remainingVars;

                  if (varsToShow.length > 0) {
                    return varsToShow.map((variable, idx) => {
                      usedVariableNames.add(variable.name);
                      return (
                        <div key={`var-${idx}`} className={Styles.messageSection}>
                          <div className={Styles.messageSectionWrapper}>
                            <div className={Styles.variableRow}>
                              <VariableButton variable={variable} />
                              <div className={Styles.horizontalLine}></div>
                            </div>
                            <div className={Styles.placeholderLines}>
                              <div className={Styles.placeholderLine}></div>
                              <div className={Styles.placeholderLine}></div>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  }

                  // If no variables at all, show placeholder
                  return (
                    <div className={Styles.messageSection}>
                      <div className={Styles.messageSectionWrapper}>
                        <div className={Styles.placeholderLines}>
                          <div className={Styles.placeholderLine}></div>
                          <div className={Styles.placeholderLine}></div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Footer with Call to Action and Task Timing */}
              <div className={Styles.stepFooter}>
                {(() => {
                  const variables = step.variables || [];

                  // Find CTA variable that hasn't been used
                  const ctaVar = variables.find(
                    (v) =>
                      (v.name.toLowerCase().includes("cta") ||
                        v.name.toLowerCase().includes("action") ||
                        v.name.toLowerCase().includes("call")) &&
                      !usedVariableNames.has(v.name)
                  );

                  // If no CTA variable, check if there's a variable in actionDetails
                  if (!ctaVar && step.example.actionDetails) {
                    const actionVar = variables.find(
                      (v) =>
                        step.example.actionDetails.toLowerCase().includes(v.name.toLowerCase()) &&
                        !usedVariableNames.has(v.name)
                    );
                    if (actionVar) {
                      usedVariableNames.add(actionVar.name);
                      return <VariableButton variable={actionVar} />;
                    }
                  }

                  // Show CTA variable if found
                  if (ctaVar) {
                    usedVariableNames.add(ctaVar.name);
                    return <VariableButton variable={ctaVar} />;
                  }

                  // Fallback: show last unused variable if available
                  const remainingVars = variables.filter((v) => !usedVariableNames.has(v.name));
                  if (remainingVars.length > 0) {
                    const lastVar = remainingVars[remainingVars.length - 1];
                    usedVariableNames.add(lastVar.name);
                    return <VariableButton variable={lastVar} />;
                  }

                  return null;
                })()}
                {/* <div className={Styles.timingButton}>
                  Creates task in {step.timing.delay} {step.timing.delay === 1 ? "day" : "days"}
                </div> */}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StepPreview;
