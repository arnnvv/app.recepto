import { Position, type NodeProps, type Node, useEdges } from "@xyflow/react";
import { BaseNode } from "../BaseNode";
import { BaseHandle } from "../../Handler";
import { ButtonHandle } from "../../Handler/ButtonHandler";
import Styles from "./index.module.scss";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";
import Tooltip from "@components/Tooltip";
import { useFetchDripTemplateQuery, DripTemplate } from "@services/api";
import StepPreview from "../../../StepPreview";
import { capitalizeFirstLetter } from "@utils/pretty-functions";
import { isActionWithoutTemplate } from "@utils/constants";
import { useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@store";
import {
  setClickedAddButtonSourceId,
  setIsActionSelectionModalOpen,
  setOpenTemplateSelectionModal,
  setSelectedNode,
} from "@store/slices/template-node";
import { Plus, Edit2 } from "lucide-react";
import { usePlayPreviewContext } from "../../PlayPreviewContext";
import {
  ApiNode,
  usePreviewDripNodeQuery,
  type OutreachChannel,
  type OutreachStepType,
  type PreviewDripNodeRequest,
  type PreviewNodeVariableOverride,
} from "@app/services/api/backend/outreach";

interface ActionNodeData {
  label?: string;
  description?: string;
  channel?: string;
  step_type?: string;
  automation_mode?: string;
  template_config?: {
    template_id: string | null;
    variable_overrides?: PreviewNodeVariableOverride[] | null;
  } | null;
  conditions?: unknown[];
  stepNumber?: string;
  editInfo?: {
    type: "added" | "removed" | "modified" | null;
    changes: string[];
  };
  [key: string]: unknown;
}

type ActionNodeType = Node<ActionNodeData>;

const getChannelIcon = (channel?: string) => {
  if (!channel) return null;

  const channelUpper = channel.toUpperCase();
  switch (channelUpper) {
    case "EMAIL":
      return <img src={IconMail} alt="Email" className={Styles.actionNodeIcon} />;
    case "LINKEDIN":
      return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.actionNodeIcon} />;
    case "CALL":
      return <img src={IconPhone} alt="Phone" className={Styles.actionNodeIcon} />;
    case "WHATSAPP":
      return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.actionNodeIcon} />;
    default:
      return null;
  }
};

/** Badge variant for color-coding the top strip by step_type */
function getStepTypeBadgeVariant(stepType?: string): string {
  if (!stepType) return "default";
  const t = stepType.toLowerCase();
  if (t === "email") return "email";
  if (t === "call task") return "callTask";
  if (t === "linkedin message" || t === "linkedin inmail") return "linkedinMessage";
  if (t === "linkedin connection request") return "linkedinConnectionRequest";
  if (t === "linkedin view profile") return "linkedinViewProfile";
  if (t === "end") return "end";
  if (t.includes("linkedin")) return "linkedinMessage";
  if (t.includes("email")) return "email";
  if (t.includes("call")) return "callTask";
  return "default";
}

/** Uppercase label for the top badge (e.g. "LINKEDIN MESSAGE", "EMAIL") */
function getStepTypeDisplayLabel(stepType?: string, channel?: string): string {
  if (stepType) return stepType.toUpperCase();
  if (channel) return channel.toUpperCase();
  return "ACTION";
}

// Map template_platform to channel names
const mapPlatformToChannel = (platform: string): string => {
  const platformLower = platform.toLowerCase();
  if (platformLower.includes("email")) return "Email";
  if (platformLower.includes("linkedin")) {
    if (platformLower.includes("connection")) return "LinkedIn";
    if (platformLower.includes("inmail")) return "LinkedIn";
    if (platformLower.includes("message")) return "LinkedIn";
    return "LinkedIn";
  }
  if (platformLower.includes("whatsapp")) return "WhatsApp";
  if (platformLower.includes("call") || platformLower.includes("phone")) return "Call";
  return capitalizeFirstLetter(platform);
};

/** Map channel label (e.g. "Email") to backend OutreachChannel so cache key matches the API. */
const mapChannelToBackend = (ch: string | undefined | null): OutreachChannel => {
  if (!ch) return "EMAIL";
  const map: Record<string, OutreachChannel> = {
    Email: "EMAIL",
    Call: "CALL",
    LinkedIn: "LINKEDIN",
    NONE: "NONE",
  };
  if (ch === ch.toUpperCase() && (ch === "LINKEDIN" || ch === "EMAIL" || ch === "CALL" || ch === "NONE")) {
    return ch;
  }
  return map[ch] ?? "EMAIL";
};

const OUTREACH_STEP_TYPE_MAP: Record<string, OutreachStepType> = {
  "Call Task": "Call Task",
  Email: "Email",
  "LinkedIn Message": "LinkedIn Message",
  "LinkedIn Connection Request": "LinkedIn Connection Request",
  "LinkedIn View Profile": "LinkedIn View Profile",
  "LinkedIn InMail": "LinkedIn InMail",
  "Condition Check": "Condition Check",
  End: "End",
};

function toOutreachStepType(s: string | undefined): OutreachStepType {
  if (!s) return "Email";
  return OUTREACH_STEP_TYPE_MAP[s] ?? "Email";
}

const PREVIEW_SNIPPET_MAX_LEN = 52;

/**
 * Turns cached preview API response into a short one-line snippet for the node.
 * Uses body/full_email/message from template_structure and fills variables from template_response_mapping.
 */
function getPreviewSnippet(cached: {
  template_structure?: Array<{ key: string; template: string }>;
  template_response_mapping?: Array<{ variable_name: string; value: string }>;
}): string | null {
  const structure = cached.template_structure;
  const mapping = cached.template_response_mapping;
  if (!structure?.length || !mapping?.length) return null;
  const bodyKey = structure.find((s) => s.key === "full_email" || s.key === "body" || s.key === "message");
  const tpl = bodyKey?.template ?? structure[0]?.template;
  if (!tpl) return null;
  const variableMap = new Map(mapping.map((m) => [m.variable_name.toLowerCase().trim(), m.value]));
  const filled = tpl.replace(/\{\{([^}]+)\}\}/g, (_, v) => variableMap.get(v.trim().toLowerCase()) ?? "");
  const oneLine = filled.replace(/\s+/g, " ").trim();
  if (!oneLine) return null;
  return oneLine.length <= PREVIEW_SNIPPET_MAX_LEN ? oneLine : `${oneLine.slice(0, PREVIEW_SNIPPET_MAX_LEN - 1)}…`;
}

// Transform DripTemplate to StepPreview format
const transformDripTemplateToStepPreview = (
  template: DripTemplate,
  channel?: string
): Array<{
  id: number;
  type: string;
  channel: string;
  status: string;
  isAutomated: boolean;
  timing: { delay: number };
  template: { name: string; subject?: string };
  variables: Array<{ name: string; description: string; example: string; source: string }>;
  example: {
    intentSignal: { type: string; description: string; example: string; urgency: string };
    messageExample: string;
    actionDetails: string;
  };
  motivation: string;
  icon: string;
}> => {
  // Check if template platform matches the channel

  if (channel) {
    const templateChannel = mapPlatformToChannel(template.template_platform);
    const channelUpper = channel.toUpperCase();
    const templateChannelUpper = templateChannel.toUpperCase();

    // Handle LinkedIn variations
    const isLinkedInMatch =
      (channelUpper === "LINKEDIN" && templateChannelUpper.includes("LINKEDIN")) ||
      (templateChannelUpper === "LINKEDIN" && channelUpper.includes("LINKEDIN"));

    if (!isLinkedInMatch && templateChannelUpper !== channelUpper) {
      return [];
    }
  }

  // Extract subject and body from output_format
  const subjectFormat = template.output_format.find((format) => format.key === "subject");
  const bodyFormat = template.output_format.find(
    (format) => format.key === "full_email" || format.key === "message" || format.key === "body"
  );

  const subject = subjectFormat?.template || "";
  const messageBody = bodyFormat?.template || "";

  // Transform variables_used to StepPreview format
  const variables = template.variables_used.map((variable) => ({
    name: variable.variable_name,
    description: variable.variable_definition || variable.display_name || "",
    example: variable.examples?.[0] || variable.default_value || "",
    source: variable.source === "llm_generated" ? "llm" : variable.source === "campaign" ? "campaign" : "drip",
  }));

  return [
    {
      id: 1,
      type: template.title,
      channel: mapPlatformToChannel(template.template_platform),
      status: "pending",
      isAutomated: true,
      timing: {
        delay: 0,
      },
      template: {
        name: template.title,
        subject: subject || undefined,
      },
      variables,
      example: {
        intentSignal: {
          type: template.template_platform,
          description: template.description || "",
          example: "",
          urgency: "medium",
        },
        messageExample: messageBody,
        actionDetails: "",
      },
      motivation: "",
      icon: template.template_platform,
    },
  ];
};

export default function ActionNode({ id, data }: NodeProps<ActionNodeType>) {
  const channel = typeof data?.channel === "string" ? data.channel : undefined;
  const stepType = typeof data?.step_type === "string" ? data.step_type : undefined;
  const dispatch = useAppDispatch();
  const { playId, companyId } = usePlayPreviewContext();
  const channelIcon = getChannelIcon(channel);
  const badgeVariant = getStepTypeBadgeVariant(stepType);
  const badgeLabel = getStepTypeDisplayLabel(stepType, channel);
  const { data: templates } = useFetchDripTemplateQuery({ companyId: companyId || undefined }, { skip: !companyId });
  const mode = useAppSelector((state) => state.templateNode.mode);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const edges = useEdges();

  // Resolve template so we can build cache key in the same variable order as the drawer.
  const template = useMemo(() => {
    if (!templates || !data?.template_config?.template_id) return null;
    return templates.find((t) => t.id === data.template_config!.template_id!) ?? null;
  }, [templates, data?.template_config?.template_id]);

  // Build the same request shape the drawer uses so RTK Query cache key matches.
  // Variable overrides are ordered by template.variables_used to match drawer serialization.
  const previewRequestForCache = useMemo((): PreviewDripNodeRequest | null => {
    if (!playId || !companyId || !data?.template_config?.template_id || !channel) return null;
    const templateConfig = data.template_config;
    const nodeOverrides = Array.isArray(templateConfig.variable_overrides) ? templateConfig.variable_overrides : [];
    const overridesByVar = new Map(nodeOverrides.map((o) => [o.variable_name, o]));

    const overrides: PreviewNodeVariableOverride[] = template
      ? template.variables_used.map((variable) => {
          const existing = overridesByVar.get(variable.variable_name);
          return {
            variable_name: variable.variable_name,
            display_name: existing?.display_name ?? variable.display_name,
            variable_definition: existing?.variable_definition ?? variable.variable_definition ?? "",
            source: existing?.source ?? variable.source,
            generation_prompt: existing?.generation_prompt ?? variable.generation_prompt ?? "",
            examples: existing?.examples ?? variable.examples ?? [],
            feedbacks: existing?.feedbacks ?? variable.feedbacks ?? [],
          };
        })
      : nodeOverrides;

    return {
      play_id: playId,
      companyId,
      node_data: {
        id: "",
        node_type: "ACTION",
        drip_node_id: null,
        channel: mapChannelToBackend(channel),
        step_type: toOutreachStepType(stepType),
        automation_mode: "AUTOMATED",
        template_config: { template_id: templateConfig.template_id, variable_overrides: overrides },
        conditions: [],
        position: { x: 0, y: 0 },
        label: "",
        data: null,
      },
    };
  }, [playId, companyId, data?.template_config, channel, stepType, template]);

  // Read preview from RTK Query cache only — do not trigger the API from here. Preview is fetched
  // only when the user clicks a node and uses "Generate Preview" in the drawer. Skip is always true
  // so we never fire the preview API on page load for every node.
  const { data: cachedPreviewData } = usePreviewDripNodeQuery(
    previewRequestForCache ?? ({} as PreviewDripNodeRequest),
    { skip: true }
  );
  const hasCachedPreview = Boolean(cachedPreviewData);
  const previewSnippet = useMemo(
    () => (cachedPreviewData ? getPreviewSnippet(cachedPreviewData) : null),
    [cachedPreviewData]
  );
  // Show snippet when we have it; otherwise "Preview available" when cache exists but snippet is empty.
  const previewDisplayText = previewSnippet ?? (hasCachedPreview ? "Preview available" : null);

  // Check if this is a custom template or we're in create mode (not a library template)
  const isCustomOrCreateMode = mode === "create";
  // Check if this node has an outgoing connection
  const hasOutgoingConnection = edges.some((edge) => edge.source === id);

  // Actions that don't require a template (Call, Send connection request, End, View profile) - don't open template modal on click
  const actionName = (data?.actionName ?? data?.label) as string | undefined;
  const doesNotRequireTemplate = isActionWithoutTemplate(actionName);

  // Transform template to StepPreview format
  const matchingSteps = useMemo(() => {
    if (!template || !channel) {
      return [];
    }
    return transformDripTemplateToStepPreview(template, channel);
  }, [template, channel]);

  const openTemplateSelectionModal = useAppSelector((state) => state.templateNode.openTemplateSelectionModal);
  const selectedNode = useAppSelector((state) => state.templateNode.selectedNode);
  const isSelected = Boolean(openTemplateSelectionModal && selectedNode && selectedNode.id === id);

  const selectedColorVariant = useMemo<"red" | "blue" | null>(() => {
    if (!isSelected || !channel) return null;
    const ch = channel.toUpperCase();
    return ch === "LINKEDIN" ? "blue" : "red";
  }, [isSelected, channel]);

  const rootClassName = [
    Styles.actionNode,
    mode === "edit" && Styles.actionNodeEditable,
    isSelected && Styles.actionNodeSelected,
    selectedColorVariant === "red" && Styles.actionNodeSelectedRed,
    selectedColorVariant === "blue" && Styles.actionNodeSelectedBlue,
  ]
    .filter(Boolean)
    .join(" ");

  const hasTooltipContent = matchingSteps.length > 0 && mode === "preview";
  const revealDelayMs = typeof data?.revealDelayMs === "number" ? data.revealDelayMs : undefined;
  const nodeContent = (
    <BaseNode
      className={rootClassName}
      data-badge={badgeVariant}
      revealDelayMs={revealDelayMs}
      onClick={() => {
        const currentNode = selectedDripTemplate?.nodes.find((node: ApiNode) => node.id === id);
        if (currentNode) {
          dispatch(setSelectedNode(currentNode));
        }
        if (mode === "edit" || mode === "create") {
          if (!doesNotRequireTemplate) {
            dispatch(setOpenTemplateSelectionModal(true));
          }
        }
      }}
    >
      <BaseHandle type="target" position={Position.Top} />

      {mode === "edit" && !doesNotRequireTemplate && (
        <div className={Styles.actionNodeNudgeBar}>
          <span className={Styles.actionNodeNudgeBarIcon}>
            <Edit2 size={12} />
          </span>
          <span className={Styles.actionNodeNudgeBarLabel}>CONFIGURE</span>
        </div>
      )}

      {/* Edit Badge - shown in both edit and preview modes */}
      {data?.editInfo && data.editInfo.type && (
        <div
          className={`${Styles.editBadge} ${Styles[data.editInfo.type]}`}
          title={data.editInfo.changes.length > 0 ? data.editInfo.changes.join("\n") : `${data.editInfo.type} node`}
        >
          <Edit2 size={10} />
          <div className={Styles.editTooltip}>
            <div className={Styles.editTooltipTitle}>
              {data.editInfo.type === "added" && "New Node Added"}
              {data.editInfo.type === "modified" && "Node Modified"}
              {data.editInfo.type === "removed" && "Node Removed"}
            </div>
            {data.editInfo.changes.length > 0 && (
              <div className={Styles.editTooltipChanges}>
                {data.editInfo.changes.map((change, idx) => (
                  <div key={idx} className={Styles.editTooltipChange}>
                    {change}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Color-coded top badge: channel icon + step_type */}
      <div className={Styles.actionNodeTopBadge} data-badge={badgeVariant}>
        {channelIcon && <div className={Styles.actionNodeTopBadgeIcon}>{channelIcon}</div>}
        <span className={Styles.actionNodeTopBadgeLabel}>{badgeLabel}</span>
      </div>

      {/* Main body: title, description, cached preview snippet, step number */}
      <div className={Styles.actionNodeBody}>
        <div className={Styles.actionNodeBodyMain}>
          <div className={Styles.actionNodeTitle} title={template?.title || data?.label || "Action"}>
            {template?.title || data?.label || "Action"}
          </div>
          {data?.description && (
            <div className={Styles.actionNodeDescription} title={data.description}>
              {data.description}
            </div>
          )}
          {/* Cached AI preview: short snippet or "Preview available" when this node has been generated in the drawer. */}
          {previewDisplayText && (
            <div className={Styles.actionNodePreviewSnippet} title={previewSnippet ?? previewDisplayText}>
              {previewDisplayText}
            </div>
          )}
        </div>
        {data?.stepNumber && (
          <span className={Styles.actionNodeStepBadge} title={`Step ${data.stepNumber}`}>
            {data.stepNumber}
          </span>
        )}
      </div>

      <ButtonHandle
        type="source"
        position={Position.Bottom}
        showButton={isCustomOrCreateMode && !hasOutgoingConnection}
      >
        {isCustomOrCreateMode && !hasOutgoingConnection && (
          <button
            className={`${Styles.addButton} nodrag nopan`}
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              dispatch(setClickedAddButtonSourceId(id));
              dispatch(setIsActionSelectionModalOpen(true));
            }}
            type="button"
          >
            <Plus size={10} />
          </button>
        )}
      </ButtonHandle>
    </BaseNode>
  );

  if (hasTooltipContent) {
    return (
      <Tooltip
        content={<StepPreview steps={matchingSteps} />}
        placement="right"
        activated={true}
        customStyles={{ width: "100%", minWidth: "600px" }}
      >
        {nodeContent}
      </Tooltip>
    );
  }
  return nodeContent;
}
