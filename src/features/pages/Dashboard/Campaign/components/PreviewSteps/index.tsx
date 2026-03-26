import React, { useState } from "react";
import styles from "./index.module.scss";

// Import channel icons
import LinkedInIcon from "@app/assets/icons/linkedin-large.svg";
import EmailIcon from "@app/assets/icons/new/gmail.svg";
import PhoneIcon from "@app/assets/icons/new/phone-blue.svg";
import WhatsAppIcon from "@app/assets/icons/whatsapp.svg";

// Import Lucide icons
import { TrendingUp, Clock, ClipboardList, Mail } from "lucide-react";

// Import API hook
import { useGetOutreachTemplatesQuery, OutreachTemplate, TemplateStep } from "@app/services/api/backend";
import {
  useAssignCampaignTemplateMutation,
  useGetCampaignListQuery,
  useGetCampaignConfigQuery,
} from "@app/services/api/backend/campaign";
import ContentShimmer from "@app/components/ContentShimmer";
import { showToast } from "@app/components/CustomToast";
import { getErrorMessage } from "@utils/error";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";

// Shared helper function to get channel icon
import { capitalizeFirstLetter } from "@utils/pretty-functions";

// Helper function to get channel icon
const getChannelIcon = (channel: string): React.ReactElement => {
  switch (channel.toLowerCase()) {
    case "linkedin":
      return <img src={LinkedInIcon} alt="LinkedIn" className={styles.channelIconSvg} />;
    case "email":
      return <img src={EmailIcon} alt="Email" className={styles.channelIconSvg} />;
    case "phone":
    case "call":
      return <img src={PhoneIcon} alt="Phone" className={styles.channelIconSvg} />;
    case "whatsapp":
      return <img src={WhatsAppIcon} alt="WhatsApp" className={styles.channelIconSvg} />;
    default:
      return <Mail size={16} className={styles.channelIconSvg} />; // fallback lucide icon
  }
};

interface SequenceStep {
  id: number;
  type: string;
  channel: string;
  status: string;
  isAutomated: boolean;
  timing: {
    delay: number;
    scheduledTime?: string;
    executedTime?: string;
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
}

interface SequenceStepPreviewProps {
  steps: SequenceStep[];
  mode: string;
}

// New component for the detailed step preview
export const SequenceStepPreview: React.FC<SequenceStepPreviewProps> = ({ steps }) => {
  return (
    <div className={styles.stepsPreview}>
      {steps.map((step, index) => (
        <div key={step.id} className={`${styles.stepPreview} ${styles[`${step.channel.toLowerCase()}-step`]}`}>
          <div className={`${styles.stepHeader} ${styles[step.channel.toLowerCase()]}`}>
            <div className={styles.stepNumber}>Step {index + 1}</div>
            <div className={styles.stepType}>
              {getChannelIcon(step.channel)}
              <span className={styles.stepLabel}>
                {step.isAutomated ? "Automated " : "Manual "}
                {step.type.toLowerCase()}
              </span>
            </div>
          </div>

          <div className={styles.stepContent}>
            <div className={styles.stepDetails}>
              <div className={styles.templateInfo}>
                <span className={styles.templateLabel}>Template:</span>
                <span className={styles.templateName}>{step.template.name}</span>
              </div>
              {step.template.subject && (
                <div className={styles.subjectInfo}>
                  <span className={styles.subjectLabel}>Subject:</span>
                  <span className={styles.subjectText}>{step.template.subject}</span>
                </div>
              )}
              {step.variables && step.variables.length > 0 && (
                <div className={styles.variablesInfo}>
                  <span className={styles.variablesLabel}>Variables:</span>
                  <div className={styles.variablesTags}>
                    {step.variables.map((variable, index) => (
                      <span key={index} className={styles.variableTag}>
                        {variable.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={styles.messagePreview}>
              <pre className={styles.messageContent}>{step.example.messageExample}</pre>
            </div>

            <div className={styles.taskDetails}>
              <span className={styles.taskLabel}>
                <ClipboardList size={14} className={styles.taskIcon} />
                Action:
              </span>
              <span className={styles.taskDescription}>{step.example.actionDetails}</span>
            </div>

            <div className={styles.stepTiming}>
              <div className={styles.timingInfo}>
                <span className={styles.timingLabel}>Create task in</span>
                <span className={styles.timingValue}>{step.timing.delay} days</span>
              </div>
              {!step.isAutomated && (
                <div className={styles.continueOption}>
                  <input type="checkbox" id={`continue-${step.id}`} defaultChecked />
                  <label htmlFor={`continue-${step.id}`}>Continue without completing task</label>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

interface SequenceTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  steps: number;
  duration: string;
  responseRate: number;
  signalTypes: string[];
  isActive: boolean;
}

interface StepPreview {
  stepNumber: number;
  type: string;
  channel: string;
  template: string;
  subject?: string;
  content: string;
  delay: string;
  isAutomated: boolean;
  taskDetails?: string;
  variables?: Array<{
    name: string;
    description: string;
    example: string;
    source: string;
  }>;
}

interface SequenceBuilderUIProps {
  campaignId?: string;
}

const SequenceBuilderUI: React.FC<SequenceBuilderUIProps> = ({ campaignId }) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id || "";

  // Fetch outreach templates from API
  const {
    data: apiTemplates,
    isLoading,
    error,
  } = useGetOutreachTemplatesQuery({ companyId: companyId || undefined }, { skip: !companyId });

  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [isAssigningTemplate, setIsAssigningTemplate] = useState<string | null>(null);

  // Assign template mutation
  const [assignCampaignTemplate] = useAssignCampaignTemplateMutation();

  // Get campaign list query for cache updates
  const { refetch: refetchCampaignList } = useGetCampaignListQuery({ companyId }, { skip: !companyId });

  // Get campaign config query for cache updates
  const { refetch: refetchCampaignConfig } = useGetCampaignConfigQuery(
    { campaignId: campaignId || "", companyId },
    { skip: !campaignId || !companyId }
  );

  // Selected template's full data (from the same list as apiTemplates)
  const selectedTemplateDetails = apiTemplates?.find((t) => t.template_id === selectedTemplate) ?? null;

  // Update selectedTemplate when API data loads for the first time
  React.useEffect(() => {
    if (apiTemplates && apiTemplates.length > 0 && !selectedTemplate) {
      setSelectedTemplate(apiTemplates[0].template_id);
    }
  }, [apiTemplates, selectedTemplate]);

  // Transform API data to match existing interface
  const templates: SequenceTemplate[] = !apiTemplates
    ? []
    : apiTemplates.map((template: OutreachTemplate) => ({
        id: template.template_id,
        name: template.name,
        description: template.description,
        category: template.category,
        steps: template.stats.channels_used.length,
        duration: `${template.stats.total_time_days} business days`,
        responseRate: template.stats.reply_rate,
        signalTypes: template.stats.channels_used.map(capitalizeFirstLetter),
        isActive: template.is_active,
      }));

  // Helper function to get channels used in a template
  const getTemplateChannels = (templateId: string): string[] => {
    // Only use API data for channels
    const apiTemplate = apiTemplates?.find((t) => t.template_id === templateId);
    if (apiTemplate) {
      return apiTemplate.stats.channels_used;
    }

    // Return empty array if no API data available
    return [];
  };

  // Handle template selection and assignment
  const handleTemplateSelect = async (templateId: string) => {
    // Update selected template immediately for UI feedback
    setSelectedTemplate(templateId);

    // If no campaign ID, just select the template for preview
    if (!campaignId) {
      return;
    }

    setIsAssigningTemplate(templateId);

    try {
      // Assign template to campaign
      await assignCampaignTemplate({
        templateId,
        campaignId,
      }).unwrap();

      // Update cache by refetching campaign data
      if (companyId) {
        refetchCampaignList();
        refetchCampaignConfig();
      }

      // Show success toast
      const templateName = apiTemplates?.find((t) => t.template_id === templateId)?.name || "Template";
      showToast.success(`"${templateName}" has been assigned to your campaign`, "Template Assigned", {
        duration: 4000,
      });
    } catch (error: unknown) {
      console.error("Error assigning template:", error);

      // Show error toast
      const templateName = apiTemplates?.find((t) => t.template_id === templateId)?.name || "Template";
      showToast.error(
        `Failed to assign "${templateName}". ${getErrorMessage(error) ?? "Please try again."}`,
        "Assignment Failed",
        {
          duration: 5000,
        }
      );

      // Revert selection on error
      setSelectedTemplate("");
    } finally {
      setIsAssigningTemplate(null);
    }
  };

  // Function to transform API template steps to StepPreview format
  const transformApiStepsToStepPreviews = (apiSteps: TemplateStep[]): StepPreview[] => {
    return apiSteps.map((step) => ({
      stepNumber: step.step_number,
      type: step.step_name,
      channel: capitalizeFirstLetter(step.channel), // Capitalize first letter
      template: step.template_name,
      subject: step.subject || undefined,
      content: step.template_content,
      delay:
        step.delay_days > 0
          ? `${step.delay_days} business days`
          : step.delay_hours > 0
            ? `${step.delay_hours} hours`
            : "",
      isAutomated: step.is_automated,
      taskDetails: !step.is_automated ? `Manual task: ${step.step_name}` : undefined,
      variables: step.variables
        ? Object.keys(step.variables).map((name) => ({
            name,
            description: step.variables[name] || "",
            example: step.variables[name] || "",
            source: "api",
          }))
        : undefined,
    }));
  };

  // Get selected steps - use API data if available, otherwise fall back to empty array
  const selectedSteps = selectedTemplateDetails?.steps
    ? transformApiStepsToStepPreviews(selectedTemplateDetails.steps)
    : [];

  // Handle loading state
  if (isLoading) {
    return (
      <div className={styles.sequenceBuilder}>
        <ContentShimmer variant="list" rows={4} ariaLabel="Loading templates" />
      </div>
    );
  }

  // Handle error state
  if (error) {
    return (
      <div className={styles.sequenceBuilder}>
        <div className={styles.errorState}>
          <p>Failed to load templates. Using default templates.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.sequenceBuilder}>
      <div className={styles.mainContent}>
        <div className={styles.sidebar}>
          <div className={styles.templatesSection}>
            <h3>Start with a pre-made sequence</h3>
            <div className={styles.templatesList}>
              {templates.map((template) => {
                const channels = getTemplateChannels(template.id);
                const isMulti = template.category === "Multi-Channel";
                const badgeText = template.category;
                return (
                  <div
                    key={template.id}
                    className={`${styles.templateCard} ${selectedTemplate === template.id ? styles.selected : ""} ${
                      isAssigningTemplate === template.id ? styles.assigning : ""
                    }`}
                    onClick={() => handleTemplateSelect(template.id)}
                  >
                    {/* Row 1: Badge + Metrics */}
                    <div className={styles.templateMetricsRow}>
                      <div className={styles.badgeGroup}>
                        <div className={`${styles.templateBadge} ${isMulti ? styles.badgeMulti : styles.badgeEmail}`}>
                          <span className={styles.badgeDot}></span>
                          {badgeText}
                        </div>
                      </div>
                      <div className={styles.metricsGroup}>
                        <div className={styles.metric} title="Reply Rate">
                          <TrendingUp className={styles.metricIcon} size={14} />
                          <span className={styles.metricValue}>{template.responseRate}%</span>
                        </div>
                        <div className={styles.metric} title="Total Duration">
                          <Clock className={styles.metricIcon} size={14} />
                          <span className={styles.metricValue}>{template.duration.replace(" business days", "d")}</span>
                        </div>
                      </div>
                    </div>

                    {/* Row 2: Template Name */}
                    <div className={styles.templateName}>{template.name}</div>

                    {/* Row 3: Channel Flow */}
                    <div className={styles.channelFlow}>
                      <div className={styles.channelFlowSteps}>
                        {channels.map((channel, index) => (
                          <div key={index} className={styles.flowStep}>
                            <div className={styles.channelIcon}>{getChannelIcon(channel)}</div>
                            {index < channels.length - 1 && <span className={styles.flowArrow}>→</span>}
                          </div>
                        ))}
                      </div>
                      {template.isActive && (
                        <div className={styles.activeStatusBadge}>
                          <span className={styles.activeDot}></span>
                          Active
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className={styles.preview}>
          <div className={styles.stepsPreview}>
            {selectedSteps.length > 0 ? (
              selectedSteps.map((step, index) => (
                <div key={index} className={`${styles.stepPreview} ${styles[`${step.channel.toLowerCase()}-step`]}`}>
                  <div className={`${styles.stepHeader} ${styles[step.channel.toLowerCase()]}`}>
                    <div className={styles.stepNumber}>Step {step.stepNumber}</div>
                    <div className={styles.stepType}>
                      {getChannelIcon(step.channel)}
                      <span className={styles.stepLabel}>
                        {step.isAutomated ? "Automated " : "Manual "}
                        {step.type.toLowerCase()}
                      </span>
                    </div>
                  </div>

                  <div className={styles.stepContent}>
                    <div className={styles.stepDetails}>
                      <div className={styles.templateInfo}>
                        <span className={styles.templateLabel}>Template:</span>
                        <span className={styles.templateName}>{step.template}</span>
                      </div>
                      {step.subject && (
                        <div className={styles.subjectInfo}>
                          <span className={styles.subjectLabel}>Subject:</span>
                          <span className={styles.subjectText}>{step.subject}</span>
                        </div>
                      )}
                      {step.variables && step.variables.length > 0 && (
                        <div className={styles.variablesInfo}>
                          <span className={styles.variablesLabel}>Variables:</span>
                          <div className={styles.variablesTags}>
                            {step.variables.map((variable, index) => (
                              <span key={index} className={styles.variableTag}>
                                {variable.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className={styles.messagePreview}>
                      <pre className={styles.messageContent}>{step.content}</pre>
                    </div>

                    {step.taskDetails && (
                      <div className={styles.taskDetails}>
                        <span className={styles.taskLabel}>
                          <ClipboardList size={14} className={styles.taskIcon} />
                          Task:
                        </span>
                        <span className={styles.taskDescription}>{step.taskDetails}</span>
                      </div>
                    )}

                    {step.delay && (
                      <div className={styles.stepTiming}>
                        <div className={styles.timingInfo}>
                          <span className={styles.timingLabel}>Create task in</span>
                          <span className={styles.timingValue}>{step.delay}</span>
                        </div>
                        {!step.isAutomated && (
                          <div className={styles.continueOption}>
                            <input type="checkbox" id={`continue-${step.stepNumber}`} defaultChecked />
                            <label htmlFor={`continue-${step.stepNumber}`}>Continue without completing task</label>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : selectedTemplate ? (
              <div className={styles.errorState}>
                <p>No steps available for this template.</p>
              </div>
            ) : (
              <div className={styles.loadingState}>
                <p>Select a template to view steps</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SequenceBuilderUI;
