import React, { useState, useMemo, useRef, useEffect } from "react";
import DOMPurify from "dompurify";
import {
  Mail,
  MessageSquare,
  Phone,
  Send,
  X,
  FileText,
  Settings,
  Sparkles,
  Plus,
  Info,
  MousePointerClick,
  Eye,
  RefreshCw,
} from "lucide-react";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import Styles from "./index.module.scss";
import StepCreationTemplateDialog from "../TemplateSelectionDialog";
import {
  DripTemplate,
  DripTemplateVariable,
  useFetchDripTemplateQuery,
  usePreviewDripNodeQuery,
  PreviewDripNodeRequest,
  PreviewNodeVariableOverride,
  OutreachChannel,
  OutreachStepType,
  outreachApi,
} from "@app/services/api/backend/outreach";
import { useAppDispatch, useAppSelector } from "@store";
import { setOpenTemplateSelectionModal, updateNodeTemplateConfig, VariableOverride } from "@store/slices/template-node";
import { selectActiveCompany } from "@store/slices/superadmin";
import { getVariableColorStyle } from "@utils/data-utils";
import { isActionWithoutTemplate } from "@utils/constants";
import { isStaticTemplate, getVariablePositions } from "@utils/get-node-variable";
import { showToast } from "@app/components/CustomToast";
import { useFetchUserQuery } from "@app/services/api/backend/auth";
import Avatar from "@app/components/Avatar";
import Tooltip from "@app/components/Tooltip";

interface TemplateSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  action?: string;
  channel?: string;
  templateName?: string;
  onSelectTemplate?: (
    template: DripTemplate,
    variableValues?: Record<string, string>,
    variableOverrides?: VariableOverride[] | null
  ) => void;
  templates?: DripTemplate[];
  currentTemplateId?: string | null;
  title?: string;
  confirmButtonText?: string;
  mode?: "select" | "change";
  playId?: string;
  /** When provided, drawer renders inside this container (e.g. react-flow pane or drawer slot) instead of full viewport */
  containerRef?: React.RefObject<HTMLElement | null>;
  /** When true, drawer renders beside the graph (no backdrop, panel fills containerRef); used for edit flow */
  inlineLayout?: boolean;
  /** When provided, called after saving a variable (mode="change") to persist the drip to the API */
  onPersistDrip?: () => void | Promise<void>;
}

interface CommentInputFormProps {
  variableName: string;
  displayName: string;
  initialValue: string;
  onSave: (variableName: string, text: string) => void;
  onCancel: (variableName: string) => void;
  inputClassName: string;
  tooltipClassName: string;
  headerClassName: string;
  titleClassName: string;
  actionsClassName: string;
  saveButtonClassName: string;
  cancelButtonClassName: string;
}

interface VariableBlockProps {
  text: string;
  variable: DripTemplateVariable | undefined;
  variableFeedbacks: Record<string, string[]>;
  selectedVariableForComment: string | null;
  variableColorStyles: string[];
  onVariableCommentClick: (variableName: string) => void;
  currentUser: { name?: string } | undefined;
  commentInputText: Record<string, string>;
  onCommentSave: (variableName: string, text: string) => void;
  onCommentCancel: (variableName: string) => void;
}

const VariableBlock: React.FC<VariableBlockProps> = ({
  text,
  variable,
  variableFeedbacks,
  selectedVariableForComment,
  variableColorStyles,
  onVariableCommentClick,
  currentUser,
  commentInputText,
  onCommentSave,
  onCommentCancel,
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    },
    []
  );
  const sanitizedHtml = DOMPurify.sanitize(text);
  if (!variable) {
    return <span dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />;
  }

  const feedbacks = variableFeedbacks[variable.variable_name] || [];
  const isOpen = selectedVariableForComment === variable.variable_name;
  const hasFeedbacks = feedbacks.length > 0;
  const colorStyle = getVariableColorStyle(variable.variable_name, variableColorStyles);

  const handleMouseLeave = () => {
    hideTimeoutRef.current = setTimeout(() => setShowTooltip(false), 120);
  };
  const handleTooltipMouseEnter = () => {
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
    setShowTooltip(true);
  };
  const handleTooltipMouseLeave = () => {
    setShowTooltip(false);
  };

  return (
    <span
      className={[Styles.variableBlock, colorStyle].join(" ")}
      onMouseEnter={() => !isOpen && setShowTooltip(true)}
      onMouseLeave={handleMouseLeave}
      onClick={(e) => {
        e.stopPropagation();
        onVariableCommentClick(variable.variable_name);
      }}
    >
      <span dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
      {hasFeedbacks && (
        <div
          className={Styles.commentPinContainer}
          onClick={(e) => {
            e.stopPropagation();
            onVariableCommentClick(variable.variable_name);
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
        {showTooltip && !isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className={Styles.variableTooltip}
            onMouseEnter={handleTooltipMouseEnter}
            onMouseLeave={handleTooltipMouseLeave}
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
            <div
              className={Styles.tooltipClickHint}
              onClick={(e) => {
                e.stopPropagation();
                onVariableCommentClick(variable.variable_name);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onVariableCommentClick(variable.variable_name);
                }
              }}
              role="button"
              tabIndex={0}
            >
              <MousePointerClick size={14} className={Styles.tooltipClickHintIcon} />
              <span>Click to add feedback</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {isOpen && (
        <CommentInputForm
          key={variable.variable_name}
          variableName={variable.variable_name}
          displayName={variable.display_name}
          initialValue={commentInputText[variable.variable_name] || ""}
          onSave={onCommentSave}
          onCancel={onCommentCancel}
          inputClassName={Styles.commentInputField}
          tooltipClassName={Styles.commentInputTooltip}
          headerClassName={Styles.commentInputHeader}
          titleClassName={Styles.commentInputTitle}
          actionsClassName={Styles.commentInputActions}
          saveButtonClassName={Styles.commentInputSave}
          cancelButtonClassName={Styles.commentInputCancel}
        />
      )}
    </span>
  );
};

const CommentInputForm: React.FC<CommentInputFormProps> = ({
  variableName,
  displayName,
  initialValue,
  onSave,
  onCancel,
  inputClassName,
  tooltipClassName,
  headerClassName,
  titleClassName,
  actionsClassName,
  saveButtonClassName,
  cancelButtonClassName,
}) => {
  const [value, setValue] = useState(initialValue);

  const handleSave = () => {
    const trimmed = value.trim();
    if (trimmed) onSave(variableName, trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      onCancel(variableName);
    }
  };

  return (
    <div className={tooltipClassName} onClick={(e) => e.stopPropagation()}>
      <div className={headerClassName}>
        <span className={titleClassName}>Add feedback to: {displayName}</span>
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type your feedback..."
        className={inputClassName}
        autoFocus
        onClick={(e) => e.stopPropagation()}
        rows={3}
      />
      <div className={actionsClassName}>
        <button type="button" onClick={handleSave} className={saveButtonClassName}>
          Save
        </button>
        <button type="button" onClick={() => onCancel(variableName)} className={cancelButtonClassName}>
          Cancel
        </button>
      </div>
    </div>
  );
};

const TemplateSelectEditModal: React.FC<TemplateSelectionModalProps> = ({
  isOpen,
  onClose,
  action: actionProp,
  channel,
  onSelectTemplate,
  templates: templatesProp,
  currentTemplateId,
  mode = "select",
  playId,
  containerRef,
  inlineLayout = false,
  onPersistDrip,
}) => {
  // When mode is "select" (create flow), render the 3-step dialog; when "change" (edit flow), render the drawer
  if (mode === "select") {
    return (
      <StepCreationTemplateDialog
        isOpen={isOpen}
        onClose={onClose}
        action={actionProp}
        channel={channel}
        onSelectTemplate={onSelectTemplate}
        templates={templatesProp}
        playId={playId}
        title={undefined}
        confirmButtonText={undefined}
      />
    );
  }

  const dispatch = useAppDispatch();
  const selectedNode = useAppSelector((state) => state.templateNode.selectedNode);
  const activeCompany = useAppSelector(selectActiveCompany);

  const selectedNodeActionName = useMemo(() => {
    if (!selectedNode) return undefined;
    const data = selectedNode.data as { actionName?: string; label?: string } | null | undefined;
    return data?.actionName ?? data?.label ?? selectedNode.label ?? undefined;
  }, [selectedNode]);

  const selectedActionDoesNotRequireTemplate = Boolean(
    selectedNode && selectedNodeActionName && isActionWithoutTemplate(selectedNodeActionName)
  );

  React.useEffect(() => {
    if (isOpen && selectedActionDoesNotRequireTemplate) {
      dispatch(setOpenTemplateSelectionModal(false));
      onClose();
    }
  }, [isOpen, selectedActionDoesNotRequireTemplate, dispatch, onClose]);
  const companyId = activeCompany?.id;
  const { data: currentUser } = useFetchUserQuery();
  const { data: templatesFetched } = useFetchDripTemplateQuery({ companyId: companyId ?? "" }, { skip: !companyId });

  const templates = templatesProp || templatesFetched || [];

  const [selectedTemplate, setSelectedTemplate] = useState<DripTemplate | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [variableGenerationPrompts, setVariableGenerationPrompts] = useState<Record<string, string>>({});
  const [variableExamples, setVariableExamples] = useState<Record<string, string[]>>({});
  const [variableFeedbacks, setVariableFeedbacks] = useState<Record<string, string[]>>({});
  const [selectedVariableForComment, setSelectedVariableForComment] = useState<string | null>(null);
  const [commentInputText, setCommentInputText] = useState<Record<string, string>>({});
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [selectedVariableForAdvanced, setSelectedVariableForAdvanced] = useState<string | null>(null);
  const [promptSectionExpanded, setPromptSectionExpanded] = useState(false);
  const [previewRequested, setPreviewRequested] = useState(false);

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

  useEffect(() => {
    setPromptSectionExpanded(false);
  }, [selectedTemplate?.id]);

  const nodeCurrentTemplateId = useMemo(() => {
    if (selectedNode) {
      return selectedNode.template_config?.template_id ?? null;
    }
    return currentTemplateId ?? null;
  }, [selectedNode, currentTemplateId]);

  const effectiveChannel = useMemo(() => selectedNode?.data?.channel as string | undefined, [selectedNode]);

  const mapChannelToBackend = (ch: string | undefined | null): OutreachChannel => {
    if (!ch) return "EMAIL";
    const map: Record<string, OutreachChannel> = {
      Email: "EMAIL",
      Call: "CALL",
      LinkedIn: "LINKEDIN",
      NONE: "NONE",
    };
    if (ch === ch.toUpperCase()) return ch as OutreachChannel;
    return map[ch] ?? "EMAIL";
  };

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
    return shimmerVariableStyles[Math.abs(hash) % shimmerVariableStyles.length];
  };

  const previewRequest = useMemo(() => {
    if (!selectedTemplate || !playId || !selectedNode) return null;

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
      let finalExamples = [...(vE[variable.variable_name] || variable.examples || [])];
      if (userValue && !finalExamples.includes(userValue)) finalExamples = [userValue, ...finalExamples];
      finalExamples = finalExamples.filter((ex) => ex?.trim().length > 0);
      const finalFeedbacks = (vF[variable.variable_name] || []).filter((fb) => fb?.trim().length > 0);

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
    const nodeData = selectedNode!.data as Record<string, unknown>;
    const stepType = ((nodeData?.step_type as OutreachStepType) || "Email") as OutreachStepType;
    const label = ((nodeData?.label as string) || "Auto email") as string;

    return {
      node_data: {
        id: selectedNode!.id,
        node_type: (nodeData?.node_type as "ACTION" | "CONDITION" | "END") || "ACTION",
        drip_node_id: (nodeData?.drip_node_id as string) || null,
        channel: backendChannel,
        step_type: stepType,
        automation_mode: (nodeData?.automation_mode as "AUTOMATED" | "SEMI_AUTOMATED" | "MANUAL") || "AUTOMATED",
        template_config: { template_id: selectedTemplate.id, variable_overrides: overrides },
        conditions: (nodeData?.conditions as []) || [],
        position: { x: selectedNode!.position?.x || 0, y: selectedNode!.position?.y || 0 },
        label,
        data: null,
      },
      play_id: playId,
      companyId: companyId,
    };
  }, [
    selectedTemplate,
    selectedNode,
    effectiveChannel,
    playId,
    companyId,
    committedVariableVersion,
    variableValues,
    variableGenerationPrompts,
    variableExamples,
    variableFeedbacks,
  ]);

  // Read RTK Query cache for current request without subscribing (no fetch). Used to show cached preview
  // on drawer reopen so user doesn't have to click Generate again. Cast via unknown: app RootState and
  // the API's expected state type differ (e.g. provided.tags); at runtime the cache slice is present.
  const cachedPreviewResult = useAppSelector((state) => {
    if (!previewRequest) return undefined;
    const selectPreview = outreachApi.endpoints.previewDripNode.select(previewRequest);
    return selectPreview(state as unknown as Parameters<typeof selectPreview>[0]);
  });
  const hasCachedPreview = Boolean(cachedPreviewResult?.data);

  const {
    data: previewData,
    isFetching: isPreviewFetching,
    refetch: refetchPreview,
  } = usePreviewDripNodeQuery(previewRequest as PreviewDripNodeRequest, {
    skip: !previewRequest || !previewRequested,
    refetchOnMountOrArgChange: false,
  });

  // When drawer opens and cache already has preview for this request, show it without calling the API.
  React.useEffect(() => {
    if (isOpen && previewRequest && hasCachedPreview && !previewRequested) {
      setPreviewRequested(true);
    }
  }, [isOpen, previewRequest, hasCachedPreview, previewRequested]);

  React.useEffect(() => {
    setPreviewRequested(false);
  }, [selectedTemplate?.id]);

  // Close on Escape when inline layout (no backdrop to click)
  React.useEffect(() => {
    if (!inlineLayout || !isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [inlineLayout, isOpen, onClose]);

  const requiredVariables = useMemo(() => {
    if (!selectedTemplate) return [];
    return selectedTemplate.variables_used.filter((v) => v.source === "drip_variable" && !v.default_value);
  }, [selectedTemplate]);

  const areAllRequiredVariablesFilled = useMemo(() => {
    if (requiredVariables.length === 0) return true;
    return requiredVariables.every((v) => (variableValues[v.variable_name] ?? "").trim().length > 0);
  }, [requiredVariables, variableValues]);

  React.useLayoutEffect(() => {
    if (!isOpen || templates.length === 0) return;
    if (nodeCurrentTemplateId) {
      const current = templates.find((t) => t.id === nodeCurrentTemplateId);
      setSelectedTemplate(current ?? null);
    } else {
      setSelectedTemplate(null);
    }
    setVariableValues({});
  }, [isOpen, templates, nodeCurrentTemplateId]);

  React.useEffect(() => {
    if (selectedTemplate) {
      let existingValues: Record<string, string> = {};
      let existingGenerationPrompts: Record<string, string> = {};
      let existingExamples: Record<string, string[]> = {};

      if (selectedNode) {
        const config = selectedNode?.template_config;
        if (config?.variable_overrides?.length) {
          config.variable_overrides.forEach((override) => {
            const tv = selectedTemplate.variables_used.find((v) => v.variable_name === override.variable_name);
            if (tv?.source === "drip_variable" && override.examples?.length) {
              existingValues[override.variable_name] = override.examples[0];
            } else if (tv?.default_value) {
              existingValues[override.variable_name] = tv.default_value;
            }
            if (override.generation_prompt)
              existingGenerationPrompts[override.variable_name] = override.generation_prompt;
            if (override.examples?.length) existingExamples[override.variable_name] = [...override.examples];
          });
        }
      }

      const initialValues = { ...existingValues };
      selectedTemplate.variables_used.forEach((v) => {
        if (!initialValues[v.variable_name] && v.default_value) initialValues[v.variable_name] = v.default_value;
      });
      setVariableValues(initialValues);

      const initialGP = { ...existingGenerationPrompts };
      const initialEx = { ...existingExamples };
      const initialFb: Record<string, string[]> = {};
      selectedTemplate.variables_used.forEach((v) => {
        if (!initialGP[v.variable_name] && v.generation_prompt) initialGP[v.variable_name] = v.generation_prompt;
        if (!initialEx[v.variable_name]) initialEx[v.variable_name] = v.examples?.length ? [...v.examples] : [];
        initialFb[v.variable_name] = v.feedbacks?.length ? [...v.feedbacks] : [];
      });
      setVariableGenerationPrompts(initialGP);
      setVariableExamples(initialEx);
      setVariableFeedbacks(initialFb);
    }
  }, [selectedTemplate, selectedNode, mode]);

  React.useEffect(() => {
    if (!isOpen) {
      setSelectedVariableForComment(null);
      setCommentInputText({});
      setSelectedVariableForAdvanced(null);
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (!showAdvancedSettings) setSelectedVariableForAdvanced(null);
  }, [showAdvancedSettings]);

  const handleCommentSave = (variableName: string, textFromForm?: string) => {
    const text = (textFromForm ?? commentInputText[variableName]?.trim()) || "";
    if (text) {
      setVariableFeedbacks((prev) => {
        const cur = prev[variableName] || [];
        if (cur.includes(text)) return prev;
        return { ...prev, [variableName]: [...cur, text] };
      });
      setCommittedVariableVersion((v) => v + 1);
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

  const handleVariableCommentClick = (variableName: string) => {
    if (selectedVariableForComment === variableName) {
      setSelectedVariableForComment(null);
    } else {
      setSelectedVariableForComment(variableName);
      if (!commentInputText[variableName]) setCommentInputText((prev) => ({ ...prev, [variableName]: "" }));
    }
  };

  const buildVariableOverride = (variable: DripTemplateVariable): VariableOverride => {
    const userValue = variableValues[variable.variable_name]?.trim() || "";
    const currentExamples = variableExamples[variable.variable_name] ?? variable.examples ?? [];
    const currentFeedbacks = variableFeedbacks[variable.variable_name] ?? variable.feedbacks ?? [];
    let finalExamples = [...currentExamples];
    if (userValue && !finalExamples.includes(userValue)) finalExamples = [userValue, ...finalExamples];
    finalExamples = finalExamples.filter((ex) => ex?.trim().length > 0);
    const finalFeedbacks = currentFeedbacks.filter((fb) => fb?.trim().length > 0);
    return {
      variable_name: variable.variable_name,
      display_name: variable.display_name,
      variable_definition: variable.variable_definition || "",
      source: variable.source,
      generation_prompt: variableGenerationPrompts[variable.variable_name] ?? variable.generation_prompt ?? "",
      examples: finalExamples,
      feedbacks: finalFeedbacks,
    };
  };

  const handleSaveVariable = (variable: DripTemplateVariable) => {
    if (!selectedTemplate || !selectedNode || mode !== "change") return;

    const currentConfig = selectedNode?.template_config;
    const existingOverrides = currentConfig?.variable_overrides ?? [];
    const existingMap = new Map(existingOverrides.map((o) => [o.variable_name.toLowerCase(), o]));

    const override = buildVariableOverride(variable);
    existingMap.set(variable.variable_name.toLowerCase(), override);

    const mergedOverrides = Array.from(existingMap.values());

    dispatch(
      updateNodeTemplateConfig({
        nodeId: selectedNode.id,
        templateConfig: {
          template_id: selectedTemplate.id,
          variable_overrides: mergedOverrides.length > 0 ? mergedOverrides : undefined,
        },
      })
    );
    showToast.success("Variable saved", "Variable configuration saved");
    void onPersistDrip?.();
  };

  const handleConfirm = () => {
    if (!selectedTemplate || !areAllRequiredVariablesFilled) return;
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

    const final = variableOverrides.length > 0 ? variableOverrides : null;

    if (selectedNode) {
      dispatch(
        updateNodeTemplateConfig({
          nodeId: selectedNode.id,
          templateConfig: {
            template_id: selectedTemplate.id,
            variable_overrides: final ?? undefined,
          },
        })
      );
      dispatch(setOpenTemplateSelectionModal(false));
      onClose();
    }
  };

  const getPlatformIcon = (platform: string, size = 16) => {
    switch (platform.toLowerCase()) {
      case "email":
        return <Mail size={size} />;
      case "linkedin_connection":
      case "linkedin_message":
      case "linkedin_inmail":
      case "linkedin":
        return <MessageSquare size={size} />;
      case "whatsapp":
        return <Send size={size} />;
      case "call_script":
      case "call":
        return <Phone size={size} />;
      default:
        return <Mail size={size} />;
    }
  };

  const getChannelIconImg = (channelOrPlatform: string | undefined) => {
    if (!channelOrPlatform) return <img src={IconMail} alt="Email" className={Styles.sliderTitleIconImg} />;
    const c = channelOrPlatform.toUpperCase();
    if (c === "EMAIL") return <img src={IconMail} alt="Email" className={Styles.sliderTitleIconImg} />;
    if (c === "LINKEDIN" || c.startsWith("LINKEDIN_") || channelOrPlatform.toLowerCase().includes("linkedin"))
      return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.sliderTitleIconImg} />;
    if (c === "CALL" || channelOrPlatform.toLowerCase().includes("call"))
      return <img src={IconPhone} alt="Call" className={Styles.sliderTitleIconImg} />;
    if (c === "WHATSAPP" || channelOrPlatform.toLowerCase().includes("whatsapp"))
      return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.sliderTitleIconImg} />;
    return <img src={IconMail} alt="Email" className={Styles.sliderTitleIconImg} />;
  };

  const getChannelLabel = (channelOrPlatform: string | undefined): string => {
    if (!channelOrPlatform) return "Email";
    const c = channelOrPlatform.toUpperCase();
    if (c === "EMAIL") return "Email";
    if (c === "LINKEDIN" || c.startsWith("LINKEDIN_")) return "LinkedIn";
    if (c === "CALL") return "Call";
    if (c === "WHATSAPP") return "WhatsApp";
    if (channelOrPlatform.toLowerCase().includes("linkedin")) return "LinkedIn";
    if (channelOrPlatform.toLowerCase().includes("call")) return "Call";
    if (channelOrPlatform.toLowerCase().includes("whatsapp")) return "WhatsApp";
    return "Email";
  };

  const getChannelBadge = (channelOrPlatform: string | undefined): string => {
    if (!channelOrPlatform) return "email";
    const c = channelOrPlatform.toUpperCase();
    if (c === "EMAIL") return "email";
    if (c === "CALL" || channelOrPlatform.toLowerCase().includes("call")) return "callTask";
    if (c === "LINKEDIN" || c.startsWith("LINKEDIN_") || channelOrPlatform.toLowerCase().includes("linkedin"))
      return "linkedinMessage";
    return "default";
  };

  const getPreviewTitle = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "email":
        return "Email Example";
      case "linkedin_connection":
        return "LinkedIn Connection Example";
      case "linkedin_message":
        return "LinkedIn Message Example";
      case "linkedin_inmail":
        return "LinkedIn InMail Example";
      case "whatsapp":
        return "WhatsApp Example";
      case "call_script":
        return "Call Script Example";
      default:
        return "Message Example";
    }
  };

  const renderEmailDraftPreview = (template: DripTemplate | null) => {
    const showPlaceholder = !previewRequested || isPreviewFetching || !previewData;
    const showGenerateButton = showPlaceholder && !isPreviewFetching;
    if (showPlaceholder) {
      return renderPreviewPlaceholder(template, showGenerateButton);
    }
    const generated = previewData;
    if (!template || !generated) return renderDefaultEmailPreview();

    const structure = generated.template_structure;
    const mapping = generated.template_response_mapping;
    let effectiveTemplateResponse: { key: string; template: string }[] | undefined;
    let variableValueMap = new Map<string, string>();
    let bodySegments: Array<
      { type: "static"; content: string } | { type: "variable"; variableName: string; value: string }
    > | null = null;

    if (structure?.length && mapping?.length) {
      variableValueMap = new Map(mapping.map((m) => [m.variable_name.toLowerCase().trim(), m.value]));
      const replaceVars = (tpl: string) =>
        tpl.replace(/\{\{([^}]+)\}\}/g, (_, v) => variableValueMap.get(v.trim().toLowerCase()) ?? "");
      effectiveTemplateResponse = structure.map((item) => ({ key: item.key, template: replaceVars(item.template) }));

      const platformLower = template.template_platform.toLowerCase();
      const bodyKey = platformLower === "email" ? "full_email" : "body";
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
    } else if (generated.template_response?.length) {
      effectiveTemplateResponse = generated.template_response;
    }

    if (!effectiveTemplateResponse?.length) return renderDefaultEmailPreview();

    const platformLower = template.template_platform.toLowerCase();
    const isEmail = platformLower === "email";
    const bodyKey = isEmail ? "full_email" : "body";
    let contentItem = effectiveTemplateResponse.find((i) => i.key === bodyKey);
    if (!contentItem)
      contentItem = effectiveTemplateResponse.find((i) => ["full_email", "body", "message"].includes(i.key));
    const generatedBody = contentItem?.template || "";

    const variableBlockProps = {
      variableFeedbacks,
      selectedVariableForComment,
      variableColorStyles,
      onVariableCommentClick: handleVariableCommentClick,
      currentUser: currentUser ?? undefined,
      commentInputText,
      onCommentSave: handleCommentSave,
      onCommentCancel: handleCommentCancel,
    };

    const subjectItem = effectiveTemplateResponse.find((i) => i.key === "subject");
    const subject = subjectItem?.template || "";
    const variableMap = new Map(selectedTemplate?.variables_used.map((v) => [v.variable_name.toLowerCase(), v]) || []);
    const templateSubjectItem = selectedTemplate?.output_format.find((i) => i.key === "subject");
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
              <span> Example {getPreviewTitle(template.template_platform)}</span>
            </div>
          </div>
          {hasSubject && (
            <div className={Styles.emailSubjectRow}>
              <span className={Styles.emailSubjectLabel}>Subject:</span>
              <span className={Styles.emailSubject}>
                <VariableBlock text={subject} variable={subjectVariable} {...variableBlockProps} />
              </span>
            </div>
          )}
        </div>
        <div className={Styles.emailBody}>
          {bodySegments ? (
            <p>
              {bodySegments.map((seg, idx) =>
                seg.type === "static" ? (
                  <span key={idx} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(seg.content) }} />
                ) : (
                  <VariableBlock
                    key={idx}
                    text={seg.value}
                    variable={variableMap.get(seg.variableName)}
                    {...variableBlockProps}
                  />
                )
              )}
            </p>
          ) : (
            <div
              className={Styles.emailBodyPreWrap}
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(generatedBody) }}
            />
          )}
        </div>
        <div className={Styles.emailFooter}>
          <div className={Styles.footerLeft}>
            <span className={Styles.previewHint}>Click highlighted variables to add feedback</span>
          </div>
          <div className={Styles.footerRight}>
            <button
              type="button"
              className={Styles.regeneratePreviewButton}
              onClick={() => void refetchPreview()}
              disabled={isPreviewFetching}
              aria-label="Re-generate preview with feedback"
            >
              <RefreshCw size={14} className={isPreviewFetching ? Styles.regeneratePreviewButtonIconSpinning : ""} />
              Re-generate
            </button>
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
    const bodyKey = platformLower === "email" ? "full_email" : "body";
    const bodyItem =
      outputFormat.find((i) => i.key === bodyKey) ||
      outputFormat.find((i) => ["full_email", "body", "message"].includes(i.key));
    const body = bodyItem?.template || "";
    const paragraphs = body.split("\n").filter((p) => p.trim().length > 0);

    const parseSegments = (line: string) => {
      const segs: { type: "static" | "variable"; content: string; variableName?: string }[] = [];
      const re = /\{\{([^}]+)\}\}/g;
      let m;
      let last = 0;
      while ((m = re.exec(line)) !== null) {
        if (m.index > last) segs.push({ type: "static", content: line.substring(last, m.index) });
        segs.push({ type: "variable", content: m[0], variableName: m[1].trim().toLowerCase() });
        last = m.index + m[0].length;
      }
      if (last < line.length) segs.push({ type: "static", content: line.substring(last) });
      return segs;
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

    const handlePreviewVariableClick = (variableName: string) => {
      setShowAdvancedSettings(true);
      setSelectedVariableForAdvanced(variableName);
    };

    const renderClickableVariableBlock = (variableName: string, displayName: string) => (
      <span className={Styles.clickableVariableWrapper}>
        <span
          className={[Styles.clickableVariable, getVariableColorStyle(variableName, variableColorStyles)].join(" ")}
          onClick={(e) => {
            e.stopPropagation();
            handlePreviewVariableClick(variableName);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handlePreviewVariableClick(variableName);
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

    const renderBodyContent = () => {
      if (!template || paragraphs.length === 0) {
        return (
          <div className={Styles.emailShimmerBody}>
            <p>
              <span>Hi </span>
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
                <span className={[Styles.emailShimmerVariableBlock, Styles.emailShimmerVariableHighlight].join(" ")} />
              )}
            </p>
            <p>
              {showGenerateButton ? (
                renderClickableVariableBlock("var", getVariablePlaceholder("var"))
              ) : (
                <span className={[Styles.emailShimmerVariableBlock, Styles.emailShimmerVariableAction].join(" ")} />
              )}
            </p>
            <p>
              {showGenerateButton ? (
                renderClickableVariableBlock("var2", getVariablePlaceholder("var2"))
              ) : (
                <span className={[Styles.emailShimmerVariableBlock, Styles.emailShimmerVariableHighlight].join(" ")} />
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

    const subjectContent = showSubject && (
      <div className={Styles.emailSubjectRow}>
        <span className={Styles.emailSubjectLabel}>Subject:</span>
        <span className={Styles.emailSubject}>
          {showGenerateButton ? (
            renderClickableVariableBlock(getSubjectVariableName(), getVariablePlaceholder(getSubjectVariableName()))
          ) : (
            <span className={Styles.emailShimmerSubject} />
          )}
        </span>
      </div>
    );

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
          {subjectContent}
        </div>
        <div className={Styles.emailBody}>{renderBodyContent()}</div>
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
            <FileText size={32} strokeWidth={1.5} />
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

  if (!isOpen || !selectedTemplate || selectedActionDoesNotRequireTemplate) return null;

  const panelTitle = selectedTemplate.title || "Template";
  const templateDescription = selectedTemplate?.description?.trim();
  const subtitleText = templateDescription || getChannelLabel(selectedTemplate?.template_platform || effectiveChannel);
  const subtitleClassName = templateDescription ? Styles.sliderTitleDescription : Styles.sliderTitleLabel;
  const isInCanvas = Boolean(containerRef);
  const rootClassName = [
    Styles.sliderPanel,
    inlineLayout ? Styles.sliderPanelInline : isInCanvas ? Styles.sliderPanelInCanvas : "",
  ]
    .filter(Boolean)
    .join(" ");

  const backdropClassName = [Styles.sliderPanelBackdrop, !isInCanvas && Styles.sliderPanelBackdropFixed]
    .filter(Boolean)
    .join(" ");

  const portalContent = (
    <>
      {!inlineLayout && (
        <div
          className={backdropClassName}
          onClick={onClose}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onClose();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Close drawer"
        />
      )}
      <motion.div
        className={rootClassName}
        initial={inlineLayout ? false : { x: "100%" }}
        animate={{ x: 0 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        onWheel={(e) => e.stopPropagation()}
      >
        {/* Title section */}
        <div className={Styles.sliderTitleSection}>
          <div className={Styles.sliderTitleLeft}>
            <div
              className={Styles.sliderTitleIcon}
              data-badge={getChannelBadge(selectedTemplate?.template_platform || effectiveChannel)}
            >
              {getChannelIconImg(selectedTemplate?.template_platform || effectiveChannel)}
            </div>
            <div className={Styles.sliderTitleText}>
              <div className={Styles.sliderTitleRow}>
                <h2 className={Styles.sliderTitleName} title={panelTitle}>
                  {panelTitle}
                </h2>
                {isStaticTemplate(selectedTemplate) && <span className={Styles.sliderTitleStaticBadge}>Static</span>}
              </div>
              <span className={subtitleClassName} title={templateDescription ? subtitleText : undefined}>
                {subtitleText}
              </span>
            </div>
          </div>
          <div className={Styles.sliderTitleRight}>
            <div className={Styles.sliderTitleToggle}>
              <button
                type="button"
                className={[Styles.sliderTitleTogglePill, !showAdvancedSettings && Styles.sliderTitleTogglePillActive]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setShowAdvancedSettings(false)}
              >
                <Eye size={12} className={Styles.sliderTitleTogglePillIcon} />
                Preview
              </button>
              <button
                type="button"
                className={[Styles.sliderTitleTogglePill, showAdvancedSettings && Styles.sliderTitleTogglePillActive]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setShowAdvancedSettings(true)}
              >
                <Settings size={12} className={Styles.sliderTitleTogglePillIcon} />
                Advanced
              </button>
            </div>
            <button type="button" className={Styles.sliderTitleClose} onClick={onClose} aria-label="Close">
              <X size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Content - mutually exclusive: Preview OR Advanced */}
        <div className={Styles.sliderContent}>
          <div
            className={[Styles.sliderContentScroll, showAdvancedSettings && Styles.sliderContentScrollAdvanced]
              .filter(Boolean)
              .join(" ")}
            onWheel={(e) => e.stopPropagation()}
          >
            {showAdvancedSettings ? (
              selectedTemplate && (
                <div className={Styles.templateDetails}>
                  <div className={Styles.templateDetailsBody}>
                    <div className={Styles.templateDocument}>
                      <div className={Styles.documentContent}>
                        <div className={Styles.templateSections}>
                          {(() => {
                            const outputFormat = selectedTemplate.output_format || [];
                            const platformLower = selectedTemplate.template_platform?.toLowerCase() || "email";
                            const bodyKey = platformLower === "email" ? "full_email" : "body";
                            const showSubject = platformLower === "email" || platformLower === "linkedin_inmail";
                            const variableMap = new Map(
                              selectedTemplate.variables_used.map((v) => [v.variable_name.toLowerCase(), v])
                            );

                            const useStaticVarParsing = isStaticTemplate(selectedTemplate);
                            const renderTemplateWithVariables = (templateStr: string) => {
                              const segments: Array<
                                { type: "static"; content: string } | { type: "variable"; variableName: string }
                              > = [];
                              if (useStaticVarParsing) {
                                const positions = getVariablePositions(templateStr);
                                let last = 0;
                                positions.forEach((pos) => {
                                  if (pos.start > last)
                                    segments.push({ type: "static", content: templateStr.slice(last, pos.start) });
                                  segments.push({
                                    type: "variable",
                                    variableName: pos.variableName.trim().toLowerCase(),
                                  });
                                  last = pos.end;
                                });
                                if (last < templateStr.length)
                                  segments.push({ type: "static", content: templateStr.slice(last) });
                              } else {
                                const regex = /\{\{([^}]+)\}\}/g;
                                let m: RegExpExecArray | null;
                                let last = 0;
                                while ((m = regex.exec(templateStr)) !== null) {
                                  if (m.index > last)
                                    segments.push({ type: "static", content: templateStr.slice(last, m.index) });
                                  segments.push({ type: "variable", variableName: m[1].trim().toLowerCase() });
                                  last = regex.lastIndex;
                                }
                                if (last < templateStr.length)
                                  segments.push({ type: "static", content: templateStr.slice(last) });
                              }

                              return segments.map((seg, idx) =>
                                seg.type === "static" ? (
                                  <span
                                    key={idx}
                                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(seg.content) }}
                                  />
                                ) : (
                                  <span key={idx} className={Styles.clickableVariableWrapper}>
                                    <span
                                      className={[
                                        Styles.clickableVariable,
                                        getVariableColorStyle(seg.variableName, variableColorStyles),
                                        selectedVariableForAdvanced?.toLowerCase() === seg.variableName
                                          ? Styles.clickableVariableSelected
                                          : "",
                                      ]
                                        .filter(Boolean)
                                        .join(" ")}
                                      data-variable-name={seg.variableName}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedVariableForAdvanced(seg.variableName);
                                      }}
                                      role="button"
                                      tabIndex={0}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                          e.preventDefault();
                                          setSelectedVariableForAdvanced(seg.variableName);
                                        }
                                      }}
                                    >
                                      <Sparkles size={12} className={Styles.clickableVariableIcon} />[
                                      {variableMap.get(seg.variableName)?.display_name || seg.variableName}]
                                      <span className={Styles.clickableVariableNudge}>
                                        <Settings size={10} className={Styles.clickableVariableNudgeIcon} />
                                        Configure
                                      </span>
                                    </span>
                                  </span>
                                )
                              );
                            };

                            return (
                              <>
                                {showSubject &&
                                  (() => {
                                    const subjectItem = outputFormat.find((i) => i.key === "subject");
                                    const subjectTemplate = subjectItem?.template || "";
                                    if (!subjectTemplate) return null;
                                    return (
                                      <div key="subject" className={Styles.previewSection}>
                                        <div className={Styles.previewSectionHeader}>
                                          <span className={Styles.previewSectionKey}>subject</span>
                                        </div>
                                        <div className={Styles.previewSectionContent}>
                                          {renderTemplateWithVariables(subjectTemplate)}
                                        </div>
                                        {subjectItem?.comments && (
                                          <div className={Styles.previewSectionComments}>
                                            <div className={Styles.commentsInfoWrapper}>{subjectItem.comments}</div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                {(() => {
                                  const bodyItem =
                                    outputFormat.find((i) => i.key === bodyKey) ||
                                    outputFormat.find((i) => ["full_email", "body", "message"].includes(i.key));
                                  const bodyTemplateStr = bodyItem?.template || "";
                                  if (!bodyTemplateStr) return null;
                                  const bodyComments = bodyItem?.comments;
                                  return (
                                    <div key={bodyKey} className={Styles.previewSection}>
                                      <div className={Styles.previewSectionHeader}>
                                        <span className={Styles.previewSectionKey}>{bodyKey}</span>
                                      </div>
                                      <div className={Styles.previewSectionContent}>
                                        {renderTemplateWithVariables(bodyTemplateStr)}
                                      </div>
                                      {bodyComments && (
                                        <div className={Styles.previewSectionComments}>
                                          <div className={Styles.commentsInfoWrapper}>{bodyComments}</div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })()}
                                {selectedTemplate.prompt && (
                                  <div
                                    role="button"
                                    tabIndex={0}
                                    className={[
                                      Styles.promptSection,
                                      promptSectionExpanded ? Styles.promptSectionExpanded : "",
                                    ]
                                      .filter(Boolean)
                                      .join(" ")}
                                    onClick={() => setPromptSectionExpanded((prev) => !prev)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        setPromptSectionExpanded((prev) => !prev);
                                      }
                                    }}
                                    aria-expanded={promptSectionExpanded}
                                  >
                                    <div className={Styles.promptSectionHeader}>
                                      <Sparkles size={16} className={Styles.promptIcon} />
                                      <span className={Styles.promptSectionTitle}>Strategy Guide</span>
                                    </div>
                                    <div className={Styles.promptSectionContent}>
                                      <span
                                        className={[
                                          Styles.promptSectionContentText,
                                          promptSectionExpanded ? Styles.promptSectionContentTextExpanded : "",
                                        ]
                                          .filter(Boolean)
                                          .join(" ")}
                                      >
                                        {selectedTemplate.prompt}
                                      </span>
                                      <span className={Styles.promptSectionSeeMore}>
                                        {promptSectionExpanded ? "See less" : "See more"}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                    <div className={Styles.editPanel}>
                      <div className={Styles.editPanelContent}>
                        {selectedVariableForAdvanced ? (
                          (() => {
                            const variable = selectedTemplate.variables_used.find(
                              (v) => v.variable_name.toLowerCase() === selectedVariableForAdvanced
                            );
                            if (!variable) return null;
                            return (
                              <div className={Styles.editVariableSection}>
                                <div className={Styles.editVariableHeaderRow}>
                                  <div className={Styles.editVariableHeaderSticky}>
                                    <div className={Styles.editVariableHeaderTop}>
                                      <div className={Styles.editVariableHeaderTitle}>
                                        <Settings size={16} className={Styles.editVariableHeaderIcon} />
                                        <span
                                          className={Styles.editVariableHeaderTitleText}
                                          title={`Configure ${variable.display_name}`}
                                        >
                                          Configure {variable.display_name}
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        className={Styles.editVariableCloseButton}
                                        onClick={() => setSelectedVariableForAdvanced(null)}
                                        aria-label="Close"
                                      >
                                        <X size={16} />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                                <div className={Styles.editVariableInfoBanner}>
                                  <Info size={16} className={Styles.editVariableInfoBannerIcon} />
                                  <span className={Styles.editVariableInfoBannerText}>
                                    {variable.variable_definition || "No description"}
                                  </span>
                                </div>
                                <div className={Styles.editVariableScrollArea}>
                                  <div className={Styles.editField}>
                                    <label className={Styles.editFieldLabel}>Generation Prompt</label>
                                    <textarea
                                      className={Styles.editTextarea}
                                      value={
                                        variableGenerationPrompts[variable.variable_name] ??
                                        variable.generation_prompt ??
                                        ""
                                      }
                                      onChange={(e) =>
                                        setVariableGenerationPrompts((prev) => ({
                                          ...prev,
                                          [variable.variable_name]: e.target.value,
                                        }))
                                      }
                                      placeholder="Enter the generation prompt for this variable..."
                                      rows={6}
                                    />
                                  </div>
                                  <div className={Styles.editField}>
                                    <div className={Styles.editFieldHeader}>
                                      <label className={Styles.editFieldLabel}>Examples</label>
                                    </div>
                                    <div className={Styles.editExamplesList}>
                                      {(variableExamples[variable.variable_name] ?? variable.examples ?? []).map(
                                        (ex, idx) => (
                                          <div key={idx} className={Styles.editExampleItem}>
                                            <input
                                              type="text"
                                              className={Styles.editExampleInput}
                                              value={ex}
                                              onChange={(e) => {
                                                const arr =
                                                  variableExamples[variable.variable_name] ?? variable.examples ?? [];
                                                const next = [...arr];
                                                next[idx] = e.target.value;
                                                setVariableExamples((prev) => ({
                                                  ...prev,
                                                  [variable.variable_name]: next,
                                                }));
                                              }}
                                              placeholder="Example value"
                                            />
                                            <button
                                              type="button"
                                              className={Styles.removeExampleButton}
                                              onClick={() => {
                                                const arr =
                                                  variableExamples[variable.variable_name] ?? variable.examples ?? [];
                                                const next = arr.filter((_, i) => i !== idx);
                                                setVariableExamples((prev) => ({
                                                  ...prev,
                                                  [variable.variable_name]: next,
                                                }));
                                              }}
                                              aria-label="Remove example"
                                            >
                                              <X size={14} />
                                            </button>
                                          </div>
                                        )
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      className={Styles.addExampleButton}
                                      onClick={() => {
                                        const arr = variableExamples[variable.variable_name] ?? variable.examples ?? [];
                                        setVariableExamples((prev) => ({
                                          ...prev,
                                          [variable.variable_name]: [...arr, ""],
                                        }));
                                      }}
                                    >
                                      <Plus size={16} />
                                      Add Example
                                    </button>
                                  </div>
                                </div>
                                <div className={Styles.editVariableFooter}>
                                  <button
                                    type="button"
                                    className={Styles.editVariableCancelButton}
                                    onClick={() => setSelectedVariableForAdvanced(null)}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    className={Styles.editVariableSaveButton}
                                    onClick={() => handleSaveVariable(variable)}
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            );
                          })()
                        ) : (
                          <div className={Styles.editPanelEmptyState}>
                            <Settings size={48} strokeWidth={1.5} />
                            <p className={Styles.emptyStateTitle}>Configure Variable</p>
                            <p className={Styles.emptyStateDescription}>
                              Click on a highlighted variable in the template to configure its generation prompt and
                              examples.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <>
                {/* <div className={Styles.sliderInfoBanner}>
                  <span className={Styles.sliderInfoBannerText}>
                    Click on the variables to edit and add feedback to improve template generation.
                  </span>
                </div> */}
                <div className={Styles.sliderSectionContent}>{renderEmailDraftPreview(selectedTemplate)}</div>
              </>
            )}
          </div>
        </div>

        {/* Footer - hide when configuring a variable to avoid duplicate save actions */}
        {!(showAdvancedSettings && selectedVariableForAdvanced) && (
          <div className={Styles.sliderFooter}>
            <button type="button" className={Styles.sliderCancel} onClick={onClose}>
              Cancel
            </button>
            {!areAllRequiredVariablesFilled ? (
              <Tooltip content="Fill all required variables before saving.">
                <span className={Styles.disabledButtonWrapper}>
                  <button type="button" className={Styles.sliderPublish} onClick={handleConfirm} disabled>
                    Save Changes
                  </button>
                </span>
              </Tooltip>
            ) : (
              <button type="button" className={Styles.sliderPublish} onClick={handleConfirm}>
                Save Changes
              </button>
            )}
          </div>
        )}
      </motion.div>
    </>
  );

  return createPortal(portalContent, containerRef?.current ?? document.body);
};

export default TemplateSelectEditModal;
