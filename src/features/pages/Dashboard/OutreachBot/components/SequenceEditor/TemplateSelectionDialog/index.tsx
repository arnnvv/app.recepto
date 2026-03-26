import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Mail,
  MessageSquare,
  Phone,
  Send,
  Plus,
  X,
  Sparkles,
  ArrowRight,
  MousePointerClick,
  Edit2,
  Search,
  Settings,
} from "lucide-react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Styles from "./index.module.scss";
import {
  DripTemplate,
  DripTemplateVariable,
  useFetchDripTemplateQuery,
  usePreviewDripNodeQuery,
  PreviewDripNodeRequest,
  PreviewNodeVariableOverride,
} from "@app/services/api/backend/outreach";
import { isStaticTemplate, substituteStaticTemplate, getVariablePositions } from "@utils/get-node-variable";
import { useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { showToast } from "@app/components/CustomToast";
import { Check } from "lucide-react";
import { getVariableColorStyle } from "@utils/data-utils";
import { VariableOverride } from "@store/slices/template-node";
import { useFetchUserQuery } from "@app/services/api/backend/auth";
import Avatar from "@app/components/Avatar";
import CreateStaticTemplateModal from "../CreateStaticTemplateModal";
import Tooltip from "@app/components/Tooltip";

interface TemplateSelectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  action?: string;
  channel?: string;
  onSelectTemplate?: (
    template: DripTemplate,
    variableValues?: Record<string, string>,
    variableOverrides?: VariableOverride[] | null
  ) => void;
  templates?: DripTemplate[];
  title?: string;
  confirmButtonText?: string;
  playId?: string;
}

const getStepTypeForChannel = (ch: string | undefined): string => {
  if (!ch) return "Email";
  const u = ch.toUpperCase();
  if (u === "EMAIL") return "Email";
  if (u === "CALL") return "Call Task";
  if (u === "LINKEDIN") return "LinkedIn Message";
  if (u === "WHATSAPP") return "WhatsApp";
  return ch;
};

const mapChannelToBackend = (channelValue: string | undefined | null): string => {
  if (!channelValue) return "EMAIL";
  const channelMap: Record<string, string> = {
    Email: "EMAIL",
    Call: "CALL",
    LinkedIn: "LINKEDIN",
    WhatsApp: "WHATSAPP",
    NONE: "NONE",
  };
  if (channelValue === channelValue.toUpperCase()) return channelValue;
  return channelMap[channelValue] || channelValue.toUpperCase();
};

const StepCreationTemplateDialog: React.FC<TemplateSelectionDialogProps> = ({
  isOpen,
  onClose,
  action: actionProp,
  channel,
  onSelectTemplate,
  templates: templatesProp,
  title: titleProp,
  confirmButtonText: confirmButtonTextProp,
  playId,
}) => {
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id;
  const { data: currentUser } = useFetchUserQuery();
  const { data: templatesFetched, isLoading: isTemplatesLoading } = useFetchDripTemplateQuery(
    { companyId: companyId ?? "" },
    { skip: !companyId }
  );

  const templates = templatesProp || templatesFetched || [];
  const isLoading = isTemplatesLoading;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<DripTemplate | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [variableGenerationPrompts, setVariableGenerationPrompts] = useState<Record<string, string>>({});
  const [variableExamples, setVariableExamples] = useState<Record<string, string[]>>({});
  const [variableFeedbacks, setVariableFeedbacks] = useState<Record<string, string[]>>({});
  const [selectedVariableForEdit, setSelectedVariableForEdit] = useState<string | null>(null);
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [selectedVariableForComment, setSelectedVariableForComment] = useState<string | null>(null);
  const [currentViewStep, setCurrentViewStep] = useState<"select" | "configure" | "review">("select");
  const [commentInputText, setCommentInputText] = useState<Record<string, string>>({});
  const [previewRequested, setPreviewRequested] = useState(false);
  const [isCreateStaticModalOpen, setIsCreateStaticModalOpen] = useState(false);

  const committedVariableRef = useRef({
    variableValues: {} as Record<string, string>,
    variableGenerationPrompts: {} as Record<string, string>,
    variableExamples: {} as Record<string, string[]>,
    variableFeedbacks: {} as Record<string, string[]>,
  });
  const [committedVariableVersion, setCommittedVariableVersion] = useState(0);

  useEffect(() => {
    committedVariableRef.current = {
      variableValues,
      variableGenerationPrompts,
      variableExamples,
      variableFeedbacks,
    };
  }, [variableValues, variableGenerationPrompts, variableExamples, variableFeedbacks]);

  const effectiveChannel = channel;

  const variableColorStyles = [
    Styles.variableBlockOpening,
    Styles.variableBlockBody,
    Styles.variableBlockAction,
    Styles.variableBlockHighlight,
    Styles.variableBlockEnding,
  ];

  const shimmerVariableStyles = [
    Styles.emailShimmerVariableOpening,
    Styles.emailShimmerVariableBody,
    Styles.emailShimmerVariableAction,
    Styles.emailShimmerVariableHighlight,
    Styles.emailShimmerVariableEnding,
  ];
  const getShimmerVariableStyle = (variableName: string): string => {
    let hash = 0;
    for (let i = 0; i < variableName.length; i++) {
      hash = (hash << 5) - hash + variableName.charCodeAt(i);
      hash = hash & hash;
    }
    const index = Math.abs(hash) % shimmerVariableStyles.length;
    return shimmerVariableStyles[index];
  };

  const previewRequest = useMemo(() => {
    if (!selectedTemplate || !playId) return null;
    const {
      variableValues: vV,
      variableGenerationPrompts: vGP,
      variableExamples: vE,
      variableFeedbacks: vF,
    } = committedVariableRef.current;
    const overrides: PreviewNodeVariableOverride[] = [];

    selectedTemplate.variables_used.forEach((variable) => {
      const userValue = vV[variable.variable_name]?.trim() || "";
      const generationPrompt = vGP[variable.variable_name] || variable.generation_prompt || "";
      const currentExamples = vE[variable.variable_name] || variable.examples || [];
      let finalExamples = [...currentExamples];
      if (userValue && !finalExamples.includes(userValue)) finalExamples = [userValue, ...finalExamples];
      finalExamples = finalExamples.filter((ex) => ex && ex.trim().length > 0);
      const currentFeedbacks = vF[variable.variable_name] || [];
      const finalFeedbacks = currentFeedbacks.filter((fb) => fb && fb.trim().length > 0);

      overrides.push({
        variable_name: variable.variable_name,
        display_name: variable.display_name,
        variable_definition: variable.variable_definition || "",
        source: variable.source,
        generation_prompt: generationPrompt,
        examples: finalExamples,
        feedbacks: finalFeedbacks,
      });
    });

    const backendChannel = mapChannelToBackend(effectiveChannel);
    const stepType = getStepTypeForChannel(channel || effectiveChannel);
    const label = actionProp || "Auto email";

    return {
      node_data: {
        id: "new-node-preview",
        node_type: "ACTION" as const,
        drip_node_id: null,
        channel: backendChannel,
        step_type: stepType,
        automation_mode: "AUTOMATED" as const,
        template_config: { template_id: selectedTemplate.id, variable_overrides: overrides },
        conditions: [],
        position: { x: 0, y: 0 },
        label,
        data: null,
      },
      play_id: playId,
      companyId: companyId,
    };
  }, [selectedTemplate, effectiveChannel, playId, companyId, committedVariableVersion, actionProp, channel]);

  const { data: previewData, isFetching: isPreviewFetching } = usePreviewDripNodeQuery(
    previewRequest as PreviewDripNodeRequest,
    { skip: !previewRequest || !previewRequested }
  );

  const filteredTemplates = useMemo(() => {
    if (!templates?.length) return [];
    let filtered = templates;
    if (effectiveChannel) {
      const ch = effectiveChannel.toUpperCase();
      if (ch === "EMAIL") filtered = filtered.filter((t) => t.template_platform === "email");
      else if (ch === "CALL") filtered = filtered.filter((t) => t.template_platform === "call_script");
      else if (ch === "LINKEDIN")
        filtered = filtered.filter(
          (t) =>
            t.template_platform === "linkedin_connection" ||
            t.template_platform === "linkedin_message" ||
            t.template_platform === "linkedin_inmail"
        );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          (t.title?.toLowerCase() || "").includes(q) ||
          (t.description?.toLowerCase() || "").includes(q) ||
          (t.category?.toLowerCase() || "").includes(q) ||
          (t.tags || []).some((tag) => (tag?.toLowerCase() || "").includes(q))
      );
    }
    return filtered;
  }, [templates, effectiveChannel, searchQuery]);

  const requiredVariables = useMemo(() => {
    if (!selectedTemplate) return [];
    return selectedTemplate.variables_used.filter((v) => v.source === "drip_variable" && !v.default_value);
  }, [selectedTemplate]);

  React.useLayoutEffect(() => {
    if (!isOpen || templates.length === 0) return;
    setCurrentViewStep("select");
    setSelectedTemplate(null);
    setShowRightPanel(false);
    setVariableValues({});
  }, [isOpen, templates]);

  React.useEffect(() => {
    setPreviewRequested(false);
  }, [selectedTemplate?.id]);

  React.useEffect(() => {
    if (selectedTemplate) {
      const initialValues: Record<string, string> = {};
      const initialGP: Record<string, string> = {};
      const initialEx: Record<string, string[]> = {};
      const initialFb: Record<string, string[]> = {};
      selectedTemplate.variables_used.forEach((v) => {
        if (v.default_value) initialValues[v.variable_name] = v.default_value;
        if (v.generation_prompt) initialGP[v.variable_name] = v.generation_prompt;
        initialEx[v.variable_name] = v.examples?.length ? [...v.examples] : [];
        initialFb[v.variable_name] = v.feedbacks?.length ? [...v.feedbacks] : [];
      });
      setVariableValues(initialValues);
      setVariableGenerationPrompts(initialGP);
      setVariableExamples(initialEx);
      setVariableFeedbacks(initialFb);
    }
  }, [selectedTemplate]);

  React.useEffect(() => {
    if (!isOpen) {
      setSearchQuery("");
      setSelectedVariableForEdit(null);
      setShowRightPanel(false);
      setEditingPrompt(false);
      setSelectedVariableForComment(null);
      setCommentInputText({});
      setPreviewRequested(false);
    }
  }, [isOpen]);

  const handleSelectTemplate = (template: DripTemplate) => setSelectedTemplate(template);

  const areAllRequiredVariablesFilled = useMemo(() => {
    if (requiredVariables.length === 0) return true;
    return requiredVariables.every((v) => (variableValues[v.variable_name] ?? "").trim().length > 0);
  }, [requiredVariables, variableValues]);

  const handleVariableChange = (variableName: string, value: string) => {
    setVariableValues((prev) => ({ ...prev, [variableName]: value }));
  };

  const handleGenerationPromptChange = (variableName: string, value: string) => {
    setVariableGenerationPrompts((prev) => ({ ...prev, [variableName]: value }));
  };

  const handleExampleChange = (variableName: string, index: number, value: string) => {
    setVariableExamples((prev) => {
      const cur = prev[variableName] || [];
      const next = [...cur];
      next[index] = value;
      return { ...prev, [variableName]: next };
    });
  };

  const handleAddExample = (variableName: string) => {
    setVariableExamples((prev) => ({
      ...prev,
      [variableName]: [...(prev[variableName] || []), ""],
    }));
  };

  const handleRemoveExample = (variableName: string, index: number) => {
    setVariableExamples((prev) => ({
      ...prev,
      [variableName]: (prev[variableName] || []).filter((_, i) => i !== index),
    }));
  };

  const isPromptModified = useMemo(() => {
    if (!selectedTemplate) return false;
    return false;
  }, [selectedTemplate]);

  const handleConfirm = () => {
    if (!selectedTemplate || !areAllRequiredVariablesFilled || !onSelectTemplate) return;
    const variableOverrides: VariableOverride[] = [];

    selectedTemplate.variables_used.forEach((variable) => {
      const userValue = variableValues[variable.variable_name]?.trim() || "";
      const hasValue = userValue.length > 0;
      const hasModifiedGP =
        variableGenerationPrompts[variable.variable_name] &&
        variableGenerationPrompts[variable.variable_name] !== (variable.generation_prompt || "");
      const currentExamples = variableExamples[variable.variable_name] || variable.examples || [];
      const currentFeedbacks = variableFeedbacks[variable.variable_name] || variable.feedbacks || [];
      const finalFeedbacks = currentFeedbacks.filter((fb) => fb?.trim().length > 0);
      const hasExamples = currentExamples.length > 0;
      const hasFeedbacks = finalFeedbacks.length > 0;

      if (hasValue || hasModifiedGP || hasExamples || hasFeedbacks) {
        let finalExamples = [...currentExamples];
        if (hasValue && !finalExamples.includes(userValue)) finalExamples = [userValue, ...finalExamples];
        finalExamples = finalExamples.filter((ex) => ex?.trim().length > 0);

        variableOverrides.push({
          variable_name: variable.variable_name,
          display_name: variable.display_name,
          variable_definition: variable.variable_definition || "",
          source: variable.source,
          generation_prompt: variableGenerationPrompts[variable.variable_name] || variable.generation_prompt || "",
          examples: finalExamples,
          feedbacks: finalFeedbacks,
        });
      }
    });

    const finalVariableOverrides = variableOverrides.length > 0 ? variableOverrides : null;
    onSelectTemplate(selectedTemplate, undefined, finalVariableOverrides);
    onClose();
  };

  const getPlatformIcon = (platform: string, size = 16) => {
    switch (platform.toLowerCase()) {
      case "email":
        return <Mail size={size} />;
      case "linkedin_connection":
      case "linkedin_message":
      case "linkedin_inmail":
        return <MessageSquare size={size} />;
      case "whatsapp":
        return <Send size={size} />;
      case "call_script":
        return <Phone size={size} />;
      default:
        return <Mail size={size} />;
    }
  };

  const getPreviewTitle = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "email":
        return "Email Preview";
      case "linkedin_connection":
        return "LinkedIn Connection Preview";
      case "linkedin_message":
        return "LinkedIn Message Preview";
      case "linkedin_inmail":
        return "LinkedIn InMail Preview";
      case "whatsapp":
        return "WhatsApp Preview";
      case "call_script":
        return "Call Script Preview";
      default:
        return "Message Preview";
    }
  };

  const handleVariableClick = (variableName: string) => {
    setCurrentViewStep("configure");
    setSelectedVariableForEdit(variableName);
    setShowRightPanel(true);
    setEditingPrompt(false);
  };

  const handleVariableCommentClick = (variableName: string) => {
    if (selectedVariableForComment === variableName) setSelectedVariableForComment(null);
    else {
      setSelectedVariableForComment(variableName);
      if (!commentInputText[variableName]) setCommentInputText((prev) => ({ ...prev, [variableName]: "" }));
    }
  };

  const handleCommentSave = (variableName: string) => {
    const text = commentInputText[variableName]?.trim() || "";
    if (text) {
      setVariableFeedbacks((prev) => {
        const cur = prev[variableName] || [];
        if (cur.includes(text)) return prev;
        return { ...prev, [variableName]: [...cur, text] };
      });
      setCommentInputText((prev) => {
        const next = { ...prev };
        delete next[variableName];
        return next;
      });
    }
    setSelectedVariableForComment(null);
  };

  const handleCommentCancel = (variableName: string) => {
    setSelectedVariableForComment(null);
    setCommentInputText((prev) => {
      const next = { ...prev };
      delete next[variableName];
      return next;
    });
  };

  const handlePromptClick = () => {
    setEditingPrompt(true);
    setShowRightPanel(true);
    setSelectedVariableForEdit(null);
  };

  const renderEmailDraftPreview = (template: DripTemplate | null) => {
    if (template && isStaticTemplate(template)) {
      const outputFormat = template.output_format || [];
      const platformLower = template.template_platform?.toLowerCase() || "email";
      const bodyKey = platformLower === "email" ? "full_email" : "body";
      const subjectItem = outputFormat.find((i) => i.key === "subject");
      const bodyItem =
        outputFormat.find((i) => i.key === bodyKey) ||
        outputFormat.find((i) => ["full_email", "body", "message"].includes(i.key));
      const subjectStr = subjectItem?.template ?? "";
      const bodyStr = bodyItem?.template ?? "";
      const subjectDisplay = substituteStaticTemplate(subjectStr, variableValues);
      const bodyDisplay = substituteStaticTemplate(bodyStr, variableValues);
      const showSubject = platformLower === "email" || platformLower === "linkedin_inmail";
      return (
        <div className={Styles.emailDraftPreview}>
          <div className={Styles.emailHeader}>
            <div className={Styles.emailHeaderTop}>
              <div className={Styles.previewBadge}>
                {getPlatformIcon(template.template_platform, 14)}
                <span>{getPreviewTitle(template.template_platform)}</span>
              </div>
            </div>
            {showSubject && (
              <div className={Styles.emailSubjectRow}>
                <span className={Styles.emailSubjectLabel}>Subject:</span>
                <span className={Styles.emailSubject}>{subjectDisplay || "—"}</span>
              </div>
            )}
          </div>
          <div className={Styles.emailBody}>
            <p className={Styles.emailBodyPreWrap}>{bodyDisplay || "—"}</p>
          </div>
          <div className={Styles.emailFooter}>
            <div className={Styles.footerLeft}>
              <span className={Styles.previewHint}>Preview (static template — values from variables)</span>
            </div>
          </div>
        </div>
      );
    }
    const showPlaceholder = !previewRequested || isPreviewFetching || !previewData;
    const showGenerateButton = !previewRequested || (!isPreviewFetching && !previewData);
    if (showPlaceholder) {
      return renderPreviewPlaceholder(template, showGenerateButton);
    }
    const generatedTemplate = previewData;
    if (!template || !generatedTemplate) return renderDefaultEmailPreview();

    const structure = generatedTemplate.template_structure;
    const mapping = generatedTemplate.template_response_mapping;
    let effectiveTemplateResponse: { key: string; template: string }[] | undefined;
    let variableValueMap = new Map<string, string>();
    let bodySegments: Array<
      { type: "static"; content: string } | { type: "variable"; variableName: string; value: string }
    > | null = null;

    if (structure?.length && mapping?.length) {
      variableValueMap = new Map(mapping.map((m) => [m.variable_name.toLowerCase().trim(), m.value]));
      const replaceVars = (tpl: string): string =>
        tpl.replace(/\{\{([^}]+)\}\}/g, (_, varName) => variableValueMap.get(varName.trim().toLowerCase()) ?? "");
      effectiveTemplateResponse = structure.map((item) => ({ key: item.key, template: replaceVars(item.template) }));

      const platformLower = template.template_platform.toLowerCase();
      const isEmail = platformLower === "email";
      const bodyKey = isEmail ? "full_email" : "body";
      const bodyItem =
        structure.find((i) => i.key === bodyKey) ||
        structure.find((i) => ["full_email", "body", "message"].includes(i.key));
      const rawBody = bodyItem?.template ?? "";
      if (rawBody) {
        const segments: Array<
          { type: "static"; content: string } | { type: "variable"; variableName: string; value: string }
        > = [];
        const regex = /\{\{([^}]+)\}\}/g;
        let last = 0;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(rawBody)) !== null) {
          if (m.index > last) segments.push({ type: "static", content: rawBody.slice(last, m.index) });
          const vn = m[1].trim().toLowerCase();
          segments.push({ type: "variable", variableName: vn, value: variableValueMap.get(vn) ?? "" });
          last = regex.lastIndex;
        }
        if (last < rawBody.length) segments.push({ type: "static", content: rawBody.slice(last) });
        bodySegments = segments.length ? segments : null;
      }
    } else if (generatedTemplate.template_response?.length) {
      effectiveTemplateResponse = generatedTemplate.template_response;
    }

    if (!effectiveTemplateResponse?.length) return renderDefaultEmailPreview();

    const platformLower = template.template_platform.toLowerCase();
    const isEmail = platformLower === "email";
    const bodyKey = isEmail ? "full_email" : "body";
    let contentItem = effectiveTemplateResponse.find((i) => i.key === bodyKey);
    if (!contentItem)
      contentItem = effectiveTemplateResponse.find((i) => ["full_email", "body", "message"].includes(i.key));
    const generatedBody = contentItem?.template || "";

    const VariableBlock = ({ text, variable }: { text: string; variable: DripTemplateVariable | undefined }) => {
      const [showTooltip, setShowTooltip] = useState(false);
      if (!variable) return <span>{text}</span>;
      const feedbacks = variableFeedbacks[variable.variable_name] || [];
      const isCommentOpen = selectedVariableForComment === variable.variable_name;
      const hasFeedbacks = feedbacks.length > 0;
      const colorStyle = getVariableColorStyle(variable.variable_name, variableColorStyles);

      return (
        <span
          className={Styles.variableBlockWrapper}
          onMouseEnter={() => !isCommentOpen && setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
        >
          <span
            className={[Styles.variableBlock, colorStyle].join(" ")}
            onClick={(e) => {
              e.stopPropagation();
              handleVariableCommentClick(variable.variable_name);
            }}
          >
            {text}
          </span>
          {hasFeedbacks && (
            <div
              className={Styles.commentPinContainer}
              onClick={(e) => {
                e.stopPropagation();
                handleVariableCommentClick(variable.variable_name);
              }}
            >
              <div className={Styles.commentPinAvatar}>
                {currentUser ? (
                  <Avatar name={currentUser.name ?? ""} size="sm" />
                ) : (
                  <span className={Styles.commentPinAvatarFallback}>{feedbacks.length}</span>
                )}
              </div>
              <span className={Styles.commentPinReplyCount}>{feedbacks.length}</span>
            </div>
          )}
          <AnimatePresence>
            {showTooltip && !isCommentOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.95 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className={Styles.variableTooltip}
              >
                <div className={Styles.tooltipVariableName}>{variable.display_name}</div>
                {hasFeedbacks && (
                  <div className={Styles.tooltipComments}>
                    <div className={Styles.tooltipCommentsTitle}>Feedbacks ({feedbacks.length}):</div>
                    {feedbacks.map((fb, i) => (
                      <div key={i} className={Styles.tooltipCommentItem}>
                        • {fb}
                      </div>
                    ))}
                  </div>
                )}
                <button
                  className={Styles.tooltipAction}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleVariableCommentClick(variable.variable_name);
                  }}
                >
                  + Add feedback
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          {isCommentOpen && (
            <div className={Styles.commentInputTooltip} onClick={(e) => e.stopPropagation()}>
              <div className={Styles.commentInputHeader}>
                <span className={Styles.commentInputTitle}>Add feedback to: {variable.display_name}</span>
              </div>
              <input
                type="text"
                value={commentInputText[variable.variable_name] || ""}
                onChange={(e) => setCommentInputText((prev) => ({ ...prev, [variable.variable_name]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCommentSave(variable.variable_name);
                  else if (e.key === "Escape") handleCommentCancel(variable.variable_name);
                }}
                placeholder="Type your feedback..."
                className={Styles.commentInputField}
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
              <div className={Styles.commentInputActions}>
                <button onClick={() => handleCommentSave(variable.variable_name)} className={Styles.commentInputSave}>
                  Save
                </button>
                <button
                  onClick={() => handleCommentCancel(variable.variable_name)}
                  className={Styles.commentInputCancel}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </span>
      );
    };

    const subjectItem = effectiveTemplateResponse.find((i) => i.key === "subject");
    const subject = subjectItem?.template || "";
    const variableMap = new Map(selectedTemplate?.variables_used.map((v) => [v.variable_name.toLowerCase(), v]) || []);
    const templateSubjectItem = selectedTemplate?.output_format?.find((i) => i.key === "subject");
    const templateSubject = templateSubjectItem?.template || "";
    const subjectVarName =
      templateSubject.startsWith("{{") && templateSubject.endsWith("}}")
        ? templateSubject.slice(2, -2).toLowerCase()
        : null;
    const subjectVariable = subjectVarName ? variableMap.get(subjectVarName) : undefined;
    const hasSubject = isEmail || platformLower === "linkedin_inmail";

    return (
      <div className={Styles.emailDraftPreview} onClick={() => setSelectedVariableForComment(null)}>
        <div className={Styles.emailHeader}>
          <div className={Styles.emailHeaderTop}>
            <div className={Styles.previewBadge}>
              {getPlatformIcon(template.template_platform, 14)}
              <span>{getPreviewTitle(template.template_platform)}</span>
            </div>
          </div>
          {hasSubject && (
            <div className={Styles.emailSubjectRow}>
              <span className={Styles.emailSubjectLabel}>Subject:</span>
              <span className={Styles.emailSubject}>
                <VariableBlock text={subject} variable={subjectVariable} />
              </span>
            </div>
          )}
        </div>
        <div className={Styles.emailBody}>
          {bodySegments ? (
            <p>
              {bodySegments.map((seg, idx) =>
                seg.type === "static" ? (
                  <span key={idx}>{seg.content}</span>
                ) : (
                  <VariableBlock key={idx} text={seg.value} variable={variableMap.get(seg.variableName)} />
                )
              )}
            </p>
          ) : (
            <p className={Styles.emailBodyPreWrap}>{generatedBody}</p>
          )}
        </div>
        <div className={Styles.emailFooter}>
          <div className={Styles.footerLeft}>
            <span className={Styles.previewHint}>Click on text to add comments</span>
          </div>
        </div>
      </div>
    );
  };

  const renderPreviewPlaceholder = (template: DripTemplate | null, showGenerateButton: boolean) => {
    const platform = template?.template_platform || "email";
    const platformLower = platform.toLowerCase();
    const showSubject = platformLower === "email" || platformLower === "linkedin_inmail";
    const outputFormat = template?.output_format || [];
    const isEmail = platformLower === "email";
    const bodyKey = isEmail ? "full_email" : "body";
    const bodyItem =
      outputFormat.find((i) => i.key === bodyKey) ||
      outputFormat.find((i) => ["full_email", "body", "message"].includes(i.key));
    const bodyTemplate = bodyItem?.template || "";
    const paragraphs = bodyTemplate.split("\n").filter((p) => p.trim().length > 0);

    const parseSegments = (line: string) => {
      const segments: { type: "static" | "variable"; content?: string; variableName?: string }[] = [];
      const regex = /\{\{([^}]+)\}\}/g;
      let m: RegExpExecArray | null;
      let last = 0;
      while ((m = regex.exec(line)) !== null) {
        if (m.index > last) segments.push({ type: "static", content: line.slice(last, m.index) });
        segments.push({ type: "variable", variableName: m[1].trim().toLowerCase() });
        last = regex.lastIndex;
      }
      if (last < line.length) segments.push({ type: "static", content: line.slice(last) });
      return segments;
    };

    const isCta = (vn: string) => {
      const l = vn.toLowerCase();
      return l.includes("action") || l.includes("cta") || l.includes("call_to_action");
    };

    const variableMap = new Map(template?.variables_used?.map((v) => [v.variable_name.toLowerCase(), v]) || []);
    const getVariablePlaceholder = (vn: string) => {
      const variable = variableMap.get(vn);
      return variable?.display_name || vn;
    };

    const getSubjectVariableName = () => {
      if (!template) return "subject";
      const subjItem = template.output_format?.find((i) => i.key === "subject");
      const subjTpl = subjItem?.template || "";
      const match = subjTpl.match(/\{\{([^}]+)\}\}/);
      return match ? match[1].trim().toLowerCase() : "subject";
    };

    const renderClickableVariableBlock = (variableName: string, displayName: string) => (
      <span className={Styles.clickableVariableWrapper}>
        <span
          className={[Styles.clickableVariable, getVariableColorStyle(variableName, variableColorStyles)].join(" ")}
          onClick={(e) => {
            e.stopPropagation();
            handleVariableClick(variableName);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleVariableClick(variableName);
            }
          }}
        >
          <Sparkles size={12} className={Styles.clickableVariableIcon} />[{displayName}]
          <span className={Styles.clickableVariableNudge}>
            <Settings size={10} className={Styles.clickableVariableNudgeIcon} />
            Configure
          </span>
        </span>
      </span>
    );

    const renderBody = () => {
      if (!template || paragraphs.length === 0) {
        return (
          <div className={Styles.emailShimmerBody}>
            <p>
              <span>Hey </span>
              {showGenerateButton ? (
                renderClickableVariableBlock("person_name", getVariablePlaceholder("person_name"))
              ) : (
                <span className={[Styles.emailShimmerInlineVariable, Styles.emailShimmerVariableOpening].join(" ")} />
              )}
              <span>,</span>
            </p>
            <p>
              {showGenerateButton ? (
                renderClickableVariableBlock("body_var", getVariablePlaceholder("body_var"))
              ) : (
                <span className={[Styles.emailShimmerVariableBlock, Styles.emailShimmerVariableBody].join(" ")} />
              )}
            </p>
            <p>
              <span>Your message content will appear here.</span>
            </p>
            <p>
              {showGenerateButton ? (
                renderClickableVariableBlock("ending_var", getVariablePlaceholder("ending_var"))
              ) : (
                <span className={[Styles.emailShimmerVariableBlock, Styles.emailShimmerVariableEnding].join(" ")} />
              )}
            </p>
            <p>
              {showGenerateButton ? (
                renderClickableVariableBlock("cta_var", "CTA")
              ) : (
                <span className={[Styles.emailShimmerCtaBlock, Styles.emailShimmerVariableBody].join(" ")} />
              )}
            </p>
          </div>
        );
      }

      return (
        <div className={Styles.emailShimmerBody}>
          {paragraphs.map((line, pi) => {
            const segs = parseSegments(line);
            const mixed = segs.length > 1;
            return (
              <p key={pi}>
                {segs.map((seg, si) => {
                  if (seg.type === "static") return <span key={si}>{seg.content}</span>;
                  const vn = seg.variableName || "";
                  const shimmerStyle = getShimmerVariableStyle(vn);
                  const cta = isCta(vn);
                  if (showGenerateButton) {
                    return <span key={si}>{renderClickableVariableBlock(vn, getVariablePlaceholder(vn))}</span>;
                  }
                  if (mixed)
                    return <span key={si} className={[Styles.emailShimmerInlineVariable, shimmerStyle].join(" ")} />;
                  if (cta) return <span key={si} className={[Styles.emailShimmerCtaBlock, shimmerStyle].join(" ")} />;
                  return <span key={si} className={[Styles.emailShimmerVariableBlock, shimmerStyle].join(" ")} />;
                })}
              </p>
            );
          })}
        </div>
      );
    };

    const headerAction = showGenerateButton ? (
      <button type="button" className={Styles.generatePreviewButton} onClick={() => setPreviewRequested(true)}>
        <span className={Styles.generatePreviewButtonIcon}>
          <Sparkles size={14} />
        </span>
        Generate Preview
      </button>
    ) : (
      <span className={Styles.previewHint}>Generating AI-powered preview...</span>
    );

    const footerHint = showGenerateButton
      ? "Configure variables in Advanced Settings for better AI generation"
      : "Generating AI-powered preview...";

    return (
      <div className={Styles.emailDraftPreview}>
        <div className={Styles.emailHeader}>
          <div className={Styles.emailHeaderTop}>
            <div className={Styles.previewBadge}>
              {getPlatformIcon(platform, 14)}
              <span>{getPreviewTitle(platform)}</span>
            </div>
            <div className={Styles.emailHeaderActions}>{headerAction}</div>
          </div>
          {showSubject && (
            <div className={Styles.emailSubjectRow}>
              <span className={Styles.emailSubjectLabel}>Subject:</span>
              <span className={Styles.emailSubject}>
                {showGenerateButton ? (
                  renderClickableVariableBlock(
                    getSubjectVariableName(),
                    getVariablePlaceholder(getSubjectVariableName())
                  )
                ) : (
                  <span className={Styles.emailShimmerSubject} />
                )}
              </span>
            </div>
          )}
        </div>
        <div className={Styles.emailBody}>{renderBody()}</div>
        <div className={Styles.emailFooter}>
          <div className={Styles.footerLeft}>
            <span className={Styles.previewHint}>{footerHint}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderDefaultEmailPreview = () => {
    const platform = selectedTemplate?.template_platform || "email";
    const platformLower = platform.toLowerCase();
    const showSubject = platformLower === "email" || platformLower === "linkedin_inmail";
    const placeholder =
      platformLower === "linkedin_connection"
        ? "Select a template and configure variables to preview the generated connection request."
        : platformLower === "linkedin_message"
          ? "Select a template and configure variables to preview the generated LinkedIn message."
          : platformLower === "linkedin_inmail"
            ? "Select a template and configure variables to preview the generated InMail."
            : platformLower === "call_script"
              ? "Select a template and configure variables to preview the generated call script."
              : "Select a template and configure variables to preview the generated message.";

    return (
      <div className={Styles.emailDraftPreview}>
        <div className={Styles.emailHeader}>
          <div className={Styles.emailHeaderTop}>
            <div className={Styles.previewBadge}>
              {getPlatformIcon(platform, 14)}
              <span>{getPreviewTitle(platform)}</span>
            </div>
          </div>
          {showSubject && (
            <div className={Styles.emailSubjectRow}>
              <span className={Styles.emailSubjectLabel}>Subject:</span>
              <span className={Styles.emailSubject}>—</span>
            </div>
          )}
        </div>
        <div className={Styles.emailBody}>
          <div className={Styles.emailBodyPlaceholder}>
            <Sparkles size={32} strokeWidth={1.5} />
            <p>{placeholder}</p>
          </div>
        </div>
        <div className={Styles.emailFooter}>
          <div className={Styles.footerLeft}>
            <span className={Styles.previewHint}>No preview available</span>
          </div>
        </div>
      </div>
    );
  };

  const formatTemplatePreview = (template: DripTemplate) => {
    if (!template.output_format?.length) return "No preview available";
    const variableMap = new Map(template.variables_used.map((v) => [v.variable_name.toLowerCase(), v]));
    const useStaticParsing = isStaticTemplate(template);

    return template.output_format.map((format, index) => {
      const content = format.template || "";
      const variablePositions: Array<{ start: number; end: number; variableName: string; displayName: string }> =
        useStaticParsing
          ? getVariablePositions(content).map((pos) => {
              const normalizedVarName = pos.variableName.trim().toLowerCase();
              const variable = variableMap.get(normalizedVarName);
              return {
                start: pos.start,
                end: pos.end,
                variableName: variable?.variable_name || pos.variableName,
                displayName: variable?.display_name || pos.variableName,
              };
            })
          : (() => {
              const out: Array<{ start: number; end: number; variableName: string; displayName: string }> = [];
              const variableRegex = /\{\{([^}]+)\}\}/g;
              let m: RegExpExecArray | null;
              while ((m = variableRegex.exec(content)) !== null) {
                const normalizedVarName = m[1].trim().toLowerCase();
                const variable = variableMap.get(normalizedVarName);
                out.push({
                  start: m.index,
                  end: m.index + m[0].length,
                  variableName: variable?.variable_name || m[1],
                  displayName: variable?.display_name || m[1],
                });
              }
              return out;
            })();

      const parts: (string | JSX.Element)[] = [];
      let currentPos = 0;
      variablePositions.forEach(({ start, end, variableName, displayName }) => {
        if (start > currentPos) parts.push(content.substring(currentPos, start));
        parts.push(
          <span key={`var-${index}-${start}`} className={Styles.clickableVariableWrapper}>
            <span
              className={[Styles.clickableVariable, getVariableColorStyle(variableName, variableColorStyles)].join(" ")}
              data-variable-name={variableName}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleVariableClick(variableName);
              }}
            >
              <Sparkles className={Styles.clickableVariableIcon} size={12} />[{displayName}]
              <span className={Styles.clickableVariableNudge}>
                <Settings className={Styles.clickableVariableNudgeIcon} size={10} />
                Configure
              </span>
            </span>
          </span>
        );
        currentPos = end;
      });
      if (currentPos < content.length) parts.push(content.substring(currentPos));
      if (parts.length === 0) parts.push(content || "No content");

      return (
        <div key={index} className={Styles.previewSection}>
          <div className={Styles.previewSectionHeader}>
            <span className={Styles.previewSectionKey}>{format.key}</span>
            {format.max_length && <span className={Styles.previewSectionLength}>Max: {format.max_length} chars</span>}
          </div>
          <div className={Styles.previewSectionContent}>{parts}</div>
          {format.comments && (
            <div className={Styles.previewSectionComments}>
              <div className={Styles.commentsInfoWrapper}>{format.comments}</div>
            </div>
          )}
        </div>
      );
    });
  };

  const getStepTitle = () => {
    if (titleProp) return titleProp;
    switch (currentViewStep) {
      case "select":
        return "Select Template";
      case "configure":
        return "Configure Template";
      case "review":
        return "Review & Save";
      default:
        return "Template Selection";
    }
  };

  const getStepButtonText = () => {
    if (confirmButtonTextProp) return confirmButtonTextProp;
    switch (currentViewStep) {
      case "select":
        return "Change Template";
      case "configure":
        return "Preview Template";
      case "review":
        return "Save Changes";
      default:
        return "Continue";
    }
  };

  const title = getStepTitle();
  const confirmButtonText = getStepButtonText();
  const selectedVariable = useMemo(() => {
    if (!selectedVariableForEdit || !selectedTemplate) return null;
    return selectedTemplate.variables_used.find((v) => v.variable_name === selectedVariableForEdit) ?? null;
  }, [selectedVariableForEdit, selectedTemplate]);

  const steps = [
    { id: "select_template", label: "Select Template" },
    { id: "configure_variables", label: "Advanced Settings" },
    { id: "review_template", label: "Review Template" },
  ];

  const currentStep = useMemo(() => {
    if (!selectedTemplate) return "select_template";
    if (currentViewStep === "review") return "review_template";
    if (currentViewStep === "configure") return "configure_variables";
    return "select_template";
  }, [selectedTemplate, currentViewStep]);

  if (!isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return createPortal(
    <div className={Styles.modalOverlay} onClick={handleOverlayClick}>
      <div className={Styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={Styles.leftSidebar}>
          <div className={Styles.sidebarContent}>
            <div className={Styles.getStartedSection}>
              <div className={Styles.getStartedLabel}>CONFIG</div>
              <h2 className={Styles.getStartedTitle}>Template Selection</h2>
            </div>
            <div className={Styles.stepsContainer}>
              {steps.map((step) => (
                <div
                  key={step.id}
                  className={`${Styles.sidebarStep} ${currentStep === step.id ? Styles.sidebarStepActive : ""}`}
                  onClick={() => {
                    if (step.id === "select_template") {
                      setCurrentViewStep("select");
                      setShowRightPanel(false);
                      setSelectedVariableForEdit(null);
                      setSelectedVariableForComment(null);
                      setEditingPrompt(false);
                    } else if (!selectedTemplate) return;
                    else if (step.id === "configure_variables") {
                      setCurrentViewStep("configure");
                      setShowRightPanel(true);
                      setSelectedVariableForComment(null);
                    } else if (step.id === "review_template") {
                      setCurrentViewStep("review");
                      setShowRightPanel(false);
                      setSelectedVariableForEdit(null);
                      setSelectedVariableForComment(null);
                      setEditingPrompt(false);
                    }
                  }}
                >
                  <span className={Styles.stepIndicator}>
                    <span className={Styles.stepCircle} />
                  </span>
                  <span className={Styles.stepLabel}>{step.label}</span>
                </div>
              ))}
              <div className={Styles.sidebarPlaycard}>
                <div className={Styles.playcardIcon}>
                  <Sparkles size={16} />
                </div>
                <div className={Styles.playcardContent}>
                  <span className={Styles.playcardTitle}>Improve Messaging</span>
                  <span className={Styles.playcardDescription}>
                    In the Review step, add feedback to improve template generation.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={Styles.rightPanel}>
          <div className={Styles.panelHeader}>
            <div className={Styles.panelHeaderLeft}>
              <span className={Styles.panelTitle}>{title}</span>
            </div>
            <div className={Styles.panelHeaderRight}>
              <button type="button" className={Styles.closeButton} onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>
          </div>

          <div className={Styles.panelContent}>
            {currentViewStep === "review" && (
              <div className={Styles.reviewContent}>
                <div className={Styles.previewInfoSection}>
                  <div className={Styles.previewInfoContent}>
                    <p className={Styles.previewInfoText}>
                      <strong>Note:</strong> Adding comments to variables changes the variable generation. This is an
                      example only. The generation is applicable only for the same sequence and same template.
                    </p>
                  </div>
                </div>
                {renderEmailDraftPreview(selectedTemplate)}
              </div>
            )}

            {currentViewStep === "select" && (
              <div className={Styles.contentWrapper}>
                <div className={Styles.introSection}>
                  <h3 className={Styles.introHeading}>Choose your template</h3>
                  <p className={Styles.introDescription}>
                    {selectedTemplate
                      ? "Select a different template or continue with the current selection."
                      : "Select a template to use for your campaign. You can customize it after selection."}
                  </p>
                </div>
                <div className={Styles.searchContainer} onClick={(e) => e.stopPropagation()}>
                  <div className={Styles.searchInputWrapper}>
                    <Search size={18} className={Styles.searchIcon} />
                    <input
                      type="text"
                      className={Styles.searchInput}
                      placeholder="Search templates by name, description, category, or tags..."
                      aria-label="Search templates"
                      value={searchQuery}
                      onChange={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSearchQuery(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Enter") e.preventDefault();
                      }}
                      onClick={(e) => e.stopPropagation()}
                      autoComplete="off"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className={Styles.searchClearButton}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSearchQuery("");
                        }}
                        aria-label="Clear search"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>
                <div className={Styles.templatesListContainer}>
                  {isLoading ? (
                    <div className={Styles.templatesList}>
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className={Styles.loadingSkeletonTemplateCard}>
                          <div className={Styles.loadingSkeletonBase} />
                          <div className={Styles.loadingSkeletonTemplateContent}>
                            <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonTemplateTitle}`} />
                            <div className={`${Styles.loadingSkeletonBase} ${Styles.loadingSkeletonTemplateDesc}`} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredTemplates.length === 0 ? (
                    <div className={Styles.emptyState}>
                      <p>No templates found{effectiveChannel ? ` for ${effectiveChannel}` : ""}</p>
                    </div>
                  ) : (
                    <div className={Styles.templatesList}>
                      <button
                        type="button"
                        className={Styles.createStaticTemplateCard}
                        onClick={() => setIsCreateStaticModalOpen(true)}
                      >
                        <div className={Styles.createStaticTemplateCardIcon}>
                          <Plus size={20} />
                        </div>
                        <div className={Styles.createStaticTemplateCardContent}>
                          <span className={Styles.createStaticTemplateCardTitle}>Create static template</span>
                          <span className={Styles.createStaticTemplateCardDescription}>
                            Build a custom email or LinkedIn template with variables
                          </span>
                        </div>
                      </button>
                      {filteredTemplates.map((template) => {
                        const isSelected = selectedTemplate?.id === template.id;
                        const showStaticBadge = isStaticTemplate(template);
                        return (
                          <div
                            key={template.id}
                            className={`${Styles.templateOption} ${isSelected ? Styles.templateOptionSelected : ""}`}
                            onClick={() => {
                              handleSelectTemplate(template);
                              setCurrentViewStep("configure");
                              setShowRightPanel(true);
                            }}
                          >
                            <div className={Styles.templateOptionIcon}>
                              {getPlatformIcon(template.template_platform)}
                            </div>
                            <div className={Styles.templateOptionContent}>
                              <span className={Styles.templateOptionTitle}>{template.title}</span>
                              {showStaticBadge && <span className={Styles.templateOptionStaticBadge}>Static</span>}
                            </div>
                            <div className={Styles.templateOptionRadio}>
                              <label>
                                <input
                                  type="radio"
                                  name="template-selection"
                                  value={template.id}
                                  checked={isSelected}
                                  onChange={() => {
                                    handleSelectTemplate(template);
                                    setCurrentViewStep("configure");
                                    setShowRightPanel(true);
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {showRightPanel && currentViewStep === "configure" && selectedTemplate && (
              <div className={Styles.templateDetails}>
                <div className={Styles.templateDocument}>
                  <div className={Styles.documentHeader}>
                    <div className={Styles.documentHeaderLeft}>
                      <div className={Styles.documentIcon}>
                        <Sparkles size={20} />
                      </div>
                      <div className={Styles.documentTitleSection}>
                        <div className={Styles.documentTitle}>{selectedTemplate.title}</div>
                        <div className={Styles.documentMeta}>
                          {isStaticTemplate(selectedTemplate) && (
                            <span className={`${Styles.documentTag} ${Styles.tagStatic}`}>Static</span>
                          )}
                          <span className={`${Styles.documentTag} ${Styles.tagPlatform}`}>
                            <Mail size={12} />
                            {selectedTemplate.template_platform.replace(/_/g, " ")}
                          </span>
                          <span className={`${Styles.documentTag} ${Styles.tagCategory}`}>
                            {selectedTemplate.category}
                          </span>
                          {selectedTemplate.platform_constraints?.max_body_length && (
                            <span className={`${Styles.documentTag} ${Styles.tagConstraint}`}>
                              {selectedTemplate.platform_constraints.max_body_length} chars max
                            </span>
                          )}
                          {selectedTemplate.tags?.map((tag, i) => (
                            <span key={i} className={Styles.documentTag}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={Styles.editTemplateButton}
                      onClick={() => {
                        setCurrentViewStep("select");
                        setShowRightPanel(false);
                        setSelectedVariableForEdit(null);
                        setEditingPrompt(false);
                      }}
                      title="Change Template"
                    >
                      <Edit2 size={16} />
                      Change Template
                    </button>
                  </div>
                  <div className={Styles.documentContent}>
                    <div className={Styles.templateSections}>{formatTemplatePreview(selectedTemplate)}</div>
                    {selectedTemplate.prompt && (
                      <div className={Styles.promptSection} onClick={handlePromptClick}>
                        <div className={Styles.promptSectionHeader}>
                          <Sparkles size={16} className={Styles.promptIcon} />
                          <span className={Styles.promptSectionTitle}>Strategy Guide</span>
                          {isPromptModified && <span className={Styles.modifiedBadge}>(modified)</span>}
                        </div>
                        <div className={Styles.promptSectionContent}>
                          <span className={Styles.promptSectionContentText}>{selectedTemplate.prompt}</span>
                          {selectedTemplate.prompt.length > 200 && (
                            <span className={Styles.promptSectionSeeMore}>See more</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className={Styles.editPanel}>
                  <div className={Styles.editPanelHeader}>
                    <h3 className={Styles.editPanelTitle}>
                      {selectedVariableForComment
                        ? "Add Comment"
                        : editingPrompt
                          ? "View Strategy"
                          : selectedVariable
                            ? "Configure Variable"
                            : "Advanced Settings"}
                    </h3>
                    {(selectedVariable || editingPrompt || selectedVariableForComment) && (
                      <button
                        type="button"
                        className={Styles.closePanelButton}
                        onClick={() => {
                          setSelectedVariableForEdit(null);
                          setSelectedVariableForComment(null);
                          setEditingPrompt(false);
                        }}
                        aria-label="Close"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>
                  <div className={Styles.editPanelContent}>
                    {selectedVariableForComment ? (
                      <div className={Styles.commentSection}>
                        <label className={Styles.editLabel}>Add Feedback for Variable</label>
                        <p className={Styles.editDescription}>
                          Add feedback for this variable that will help guide the AI generation.
                        </p>
                        {variableFeedbacks[selectedVariableForComment]?.length > 0 && (
                          <div className={Styles.existingFeedbacks}>
                            <label className={Styles.editFieldLabel}>Existing Feedbacks:</label>
                            <ul className={Styles.feedbackList}>
                              {variableFeedbacks[selectedVariableForComment].map((fb, idx) => (
                                <li key={idx}>• {fb}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <textarea
                          className={Styles.editTextarea}
                          value={commentInputText[selectedVariableForComment] || ""}
                          onChange={(e) =>
                            setCommentInputText((prev) => ({
                              ...prev,
                              [selectedVariableForComment]: e.target.value,
                            }))
                          }
                          placeholder="Enter your feedback here..."
                          rows={4}
                        />
                        <div className={Styles.commentHint}>
                          <p className={Styles.editHint}>
                            Feedbacks help provide context for how this variable should be used in the template.
                          </p>
                        </div>
                      </div>
                    ) : editingPrompt ? (
                      <div className={Styles.editPromptSection}>
                        <label className={Styles.editLabel}>
                          <Sparkles size={14} />
                          AI Prompt
                          <span className={Styles.readOnlyBadge}>Read Only</span>
                        </label>
                        <p className={Styles.editDescription}>
                          This prompt guides the AI in generating personalized content for this template.
                        </p>
                        <div className={Styles.readOnlyPrompt}>{selectedTemplate.prompt || "No prompt available"}</div>
                      </div>
                    ) : selectedVariable ? (
                      <div className={Styles.editVariableSection}>
                        <div className={Styles.editVariableHeader}>
                          <span className={Styles.variableBlockWrapper}>
                            <span
                              className={[
                                Styles.variableBlock,
                                Styles.variableBlockWithIcon,
                                getVariableColorStyle(selectedVariable.variable_name, variableColorStyles),
                              ].join(" ")}
                            >
                              <Sparkles size={12} className={Styles.variableBlockIcon} />
                              {selectedVariable.display_name || selectedVariable.variable_name}
                              {requiredVariables.some((rv) => rv.variable_name === selectedVariable.variable_name) && (
                                <span className={Styles.requiredStar}>*</span>
                              )}
                            </span>
                          </span>
                          <div className={Styles.editVariableTags}>
                            <span className={Styles.editVariableSource}>
                              {selectedVariable.source === "llm_generated" && <Sparkles size={10} />}
                              {selectedVariable.source.replace(/_/g, " ")}
                            </span>
                          </div>
                        </div>
                        {selectedVariable.variable_definition && (
                          <p className={Styles.editDescription}>{selectedVariable.variable_definition}</p>
                        )}
                        {selectedVariable.source !== "llm_generated" && selectedVariable.source !== "campaign" && (
                          <div className={Styles.editField}>
                            <label className={Styles.editFieldLabel}>Value</label>
                            <input
                              type="text"
                              className={Styles.editInput}
                              value={variableValues[selectedVariable.variable_name] || ""}
                              onChange={(e) => handleVariableChange(selectedVariable.variable_name, e.target.value)}
                              placeholder={
                                selectedVariable.default_value
                                  ? `Default: ${selectedVariable.default_value}`
                                  : `Enter ${selectedVariable.display_name || selectedVariable.variable_name}`
                              }
                            />
                            {selectedVariable.default_value && (
                              <span className={Styles.editHint}>Default: {selectedVariable.default_value}</span>
                            )}
                          </div>
                        )}
                        {selectedVariable.generation_prompt && (
                          <div className={Styles.editField}>
                            <label className={Styles.editFieldLabel}>Generation Prompt</label>
                            <textarea
                              className={Styles.editTextarea}
                              value={variableGenerationPrompts[selectedVariable.variable_name] || ""}
                              onChange={(e) =>
                                handleGenerationPromptChange(selectedVariable.variable_name, e.target.value)
                              }
                              placeholder="Enter the generation prompt for this variable..."
                              rows={6}
                            />
                          </div>
                        )}
                        {selectedVariable.generation_prompt && (
                          <div className={Styles.editField}>
                            <div className={Styles.editFieldHeader}>
                              <label className={Styles.editFieldLabel}>Examples</label>
                            </div>
                            <div className={Styles.editExamplesList}>
                              {(
                                variableExamples[selectedVariable.variable_name] ||
                                selectedVariable.examples ||
                                []
                              ).map((example, exampleIndex) => (
                                <div key={exampleIndex} className={Styles.editExampleItem}>
                                  <input
                                    type="text"
                                    className={Styles.editExampleInput}
                                    value={example}
                                    onChange={(e) =>
                                      handleExampleChange(selectedVariable.variable_name, exampleIndex, e.target.value)
                                    }
                                    placeholder={`Example ${exampleIndex + 1}...`}
                                  />
                                  <button
                                    type="button"
                                    className={Styles.removeExampleButton}
                                    onClick={() => handleRemoveExample(selectedVariable.variable_name, exampleIndex)}
                                    aria-label="Remove example"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <button
                              type="button"
                              className={Styles.addExampleButton}
                              onClick={() => handleAddExample(selectedVariable.variable_name)}
                            >
                              <Plus size={16} />
                              Add Example
                            </button>
                          </div>
                        )}
                        <div className={Styles.variableSaveSection}>
                          <button
                            type="button"
                            className={Styles.cancelVariableButton}
                            onClick={() => setSelectedVariableForEdit(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className={Styles.saveVariableButton}
                            onClick={() => {
                              committedVariableRef.current = {
                                variableValues,
                                variableGenerationPrompts,
                                variableExamples,
                                variableFeedbacks,
                              };
                              setCommittedVariableVersion((v) => v + 1);
                              showToast.success(
                                `"${selectedVariable.display_name || selectedVariable.variable_name}" saved successfully`,
                                "Variable Saved"
                              );
                              setSelectedVariableForEdit(null);
                            }}
                          >
                            <Check size={16} />
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className={Styles.editPanelEmptyState}>
                        <MousePointerClick size={56} strokeWidth={1.5} />
                        <h4 className={Styles.emptyStateTitle}>Select a variable to edit</h4>
                        <p className={Styles.emptyStateDescription}>
                          Click on any highlighted variable in the Template Content preview to customize its value,
                          generation prompt, and examples.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {currentViewStep !== "review" && currentViewStep !== "select" && currentViewStep !== "configure" && (
              <div className={Styles.contentWrapper}>
                <div className={Styles.emptyState}>
                  <p>Please select a template first</p>
                  <button
                    type="button"
                    className={Styles.browseTemplatesButton}
                    onClick={() => setCurrentViewStep("select")}
                  >
                    Browse Templates
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className={Styles.panelFooter}>
            <div className={Styles.panelFooterLeft} />
            <div className={Styles.panelFooterRight}>
              <button
                type="button"
                className={Styles.backButton}
                onClick={() => {
                  if (currentViewStep === "review") {
                    setCurrentViewStep("configure");
                    setShowRightPanel(true);
                  } else if (currentViewStep === "configure") {
                    setCurrentViewStep("select");
                    setShowRightPanel(false);
                  } else {
                    onClose();
                  }
                }}
              >
                {currentViewStep === "select" ? "Cancel" : "Back"}
              </button>
              {(() => {
                const isConfirmDisabled =
                  !selectedTemplate || isLoading || (currentViewStep === "review" && !areAllRequiredVariablesFilled);
                const confirmReason = isConfirmDisabled
                  ? !selectedTemplate
                    ? "Select a template."
                    : isLoading
                      ? "Loading…"
                      : currentViewStep === "review" && !areAllRequiredVariablesFilled
                        ? "Fill all required variables before continuing."
                        : null
                  : null;
                const confirmBtn = (
                  <button
                    type="button"
                    className={Styles.continueButton}
                    onClick={() => {
                      if (currentViewStep === "select" && selectedTemplate) {
                        showToast.success(`Template changed to "${selectedTemplate.title}"`, "Template Updated");
                        setCurrentViewStep("configure");
                        setShowRightPanel(true);
                      } else if (currentViewStep === "configure") {
                        setCurrentViewStep("review");
                        setShowRightPanel(false);
                      } else if (currentViewStep === "review") {
                        handleConfirm();
                      }
                    }}
                    disabled={isConfirmDisabled}
                  >
                    {confirmButtonText}
                    <ArrowRight size={14} />
                  </button>
                );
                return isConfirmDisabled && confirmReason ? (
                  <Tooltip content={confirmReason}>
                    <span className={Styles.disabledButtonWrapper}>{confirmBtn}</span>
                  </Tooltip>
                ) : (
                  confirmBtn
                );
              })()}
            </div>
          </div>
        </div>
      </div>
      <CreateStaticTemplateModal
        isOpen={isCreateStaticModalOpen}
        onClose={() => setIsCreateStaticModalOpen(false)}
        onCreated={(newTemplate) => {
          handleSelectTemplate(newTemplate);
          setCurrentViewStep("configure");
          setShowRightPanel(true);
          setIsCreateStaticModalOpen(false);
        }}
        defaultPlatform={effectiveChannel?.toLowerCase().includes("linkedin") ? "linkedin_message" : "email"}
      />
    </div>,
    document.body
  );
};

export default StepCreationTemplateDialog;
