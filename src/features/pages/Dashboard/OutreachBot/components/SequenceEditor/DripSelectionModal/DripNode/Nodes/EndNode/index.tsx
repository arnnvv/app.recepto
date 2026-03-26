import { Position, type NodeProps, type Node } from "@xyflow/react";
import { BaseNode, BaseNodeHeader, BaseNodeHeaderTitle } from "../BaseNode";
import Styles from "./index.module.scss";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";
import Tooltip from "@components/Tooltip";
import { useFetchDripTemplateQuery, DripTemplate, ApiNode } from "@services/api";
import StepPreview from "../../../StepPreview";
import { capitalizeFirstLetter } from "@utils/pretty-functions";
import { useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@store";
import { selectActiveCompany } from "@store/slices/superadmin";
import { setOpenTemplateSelectionModal, setSelectedNode } from "@store/slices/template-node";
import { isActionWithoutTemplate } from "@utils/constants";
import { BaseHandle } from "../../Handler";

interface ActionNodeData {
  label?: string;
  channel?: string;
  step_type?: string;
  automation_mode?: string;
  template_config?: {
    template_id: string | null;
  } | null;
  conditions?: unknown[];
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
  const dispatch = useAppDispatch();
  const activeCompany = useAppSelector(selectActiveCompany);
  const companyId = activeCompany?.id ?? "";
  const channelIcon = getChannelIcon(channel);
  const { data: templates } = useFetchDripTemplateQuery({ companyId: companyId || undefined }, { skip: !companyId });
  const mode = useAppSelector((state) => state.templateNode.mode);
  const selectedDripTemplate = useAppSelector((state) => state.templateNode.dripTemplate);
  const openTemplateSelectionModal = useAppSelector((state) => state.templateNode.openTemplateSelectionModal);
  const selectedNode = useAppSelector((state) => state.templateNode.selectedNode);
  const isSelected = Boolean(openTemplateSelectionModal && selectedNode && selectedNode.id === id);

  // Find template by id matching template_variable_id or template_id from data
  const template = useMemo(() => {
    if (!templates || !data || !data?.template_config) return null;

    const templateId = data.template_config?.template_id || null;
    if (!templateId) return null;

    return templates.find((t) => t.id === templateId);
  }, [templates, data]);

  // Transform template to StepPreview format
  const matchingSteps = useMemo(() => {
    if (!template || !channel) {
      return [];
    }
    return transformDripTemplateToStepPreview(template, channel);
  }, [template, channel]);

  return (
    <Tooltip
      content={
        matchingSteps.length > 0 && (mode === "preview" || mode === "create") ? (
          <StepPreview steps={matchingSteps} />
        ) : mode === "edit" ? (
          <div className={Styles.editTemplateButton}>Click to edit template</div>
        ) : null
      }
      placement="right"
      activated={true}
      customStyles={{ width: "100%", minWidth: mode === "preview" || mode === "create" ? "600px" : "100px" }}
    >
      <BaseNode
        className={[Styles.actionNode, isSelected && Styles.actionNodeSelected].filter(Boolean).join(" ")}
        onClick={() => {
          if (mode === "edit") {
            const currentNode = selectedDripTemplate?.nodes.find((node: ApiNode) => node.id === id);
            if (currentNode) {
              dispatch(setSelectedNode(currentNode));
            }
            const actionName = (data?.label ?? currentNode?.label) as string | undefined;
            if (actionName && !isActionWithoutTemplate(actionName)) {
              dispatch(setOpenTemplateSelectionModal(true));
            }
          }
        }}
      >
        <BaseHandle type="target" position={Position.Top} />

        <BaseNodeHeader style={{ padding: "0.1rem 0.5rem 0.4rem 0.4rem" }}>
          {channelIcon && <div className={Styles.actionNodeIconWrapper}>{channelIcon}</div>}
          <BaseNodeHeaderTitle className={Styles.actionNodeTitle}>{String(data?.label || "End")}</BaseNodeHeaderTitle>
        </BaseNodeHeader>
      </BaseNode>
    </Tooltip>
  );
}
