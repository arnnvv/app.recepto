import { useState, useMemo } from "react";
import type { ChangeEvent } from "react";
import { GitBranch } from "lucide-react";
import Styles from "./index.module.scss";
import {
  useFetchTemplateDripQuery,
  useGetPlayTemplateDripMappingsQuery,
  useFetchDripTemplateQuery,
} from "@services/api/backend/outreach";
import type { ApiNode, ApiEdge, TemplateDrip } from "@services/api/backend/outreach";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";

type SequenceStepsGridProps = {
  companyId: string;
  playId: string;
};

type BranchPath = {
  id: string;
  label: string;
  steps: ApiNode[];
};

const CONDITION_DISPLAY: Record<string, string> = {
  connected_on_linkedin: "Connected on LinkedIn",
  connection_accepted: "Connection Accepted",
  linkedin_replied: "LinkedIn Replied",
  has_linkedin: "Has LinkedIn",
  profile_viewed: "Profile Viewed",
  has_whatsapp: "Has WhatsApp",
  whatsapp_delivered: "WhatsApp Delivered",
  whatsapp_read: "WhatsApp Read",
  email_opened: "Email Opened",
  email_clicked: "Email Clicked",
  email_replied: "Email Replied",
  email_bounced: "Email Bounced",
};

const getConditionLabel = (node: ApiNode): string => {
  if (node.conditions?.length > 0) {
    return CONDITION_DISPLAY[node.conditions[0].condition_type] ?? node.conditions[0].condition_type;
  }
  return node.label || "Condition";
};

const extractBranches = (drip: TemplateDrip): BranchPath[] => {
  const nodeMap = new Map(drip.nodes.map((n) => [n.id, n]));
  const edgesBySource = new Map<string, ApiEdge[]>();
  drip.edges.forEach((e) => {
    const list = edgesBySource.get(e.source) ?? [];
    list.push(e);
    edgesBySource.set(e.source, list);
  });

  const branches: BranchPath[] = [];

  type TraversalState = {
    nodeId: string;
    steps: ApiNode[];
    pathLabels: string[];
    visited: Set<string>;
  };

  const stack: TraversalState[] = [
    { nodeId: drip.entry_node_id, steps: [], pathLabels: [], visited: new Set<string>() },
  ];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current.visited.has(current.nodeId)) continue;

    const node = nodeMap.get(current.nodeId);
    if (!node) continue;

    const nextVisited = new Set(current.visited);
    nextVisited.add(current.nodeId);
    const outEdges = edgesBySource.get(current.nodeId) ?? [];

    if (node.node_type === "END" || outEdges.length === 0) {
      const steps = node.node_type === "ACTION" ? [...current.steps, node] : current.steps;
      if (steps.length > 0) {
        branches.push({
          id: `branch-${branches.length}`,
          label: current.pathLabels.length > 0 ? current.pathLabels.join(" → ") : "Main Sequence",
          steps,
        });
      }
      continue;
    }

    if (node.node_type === "ACTION") {
      const newSteps = [...current.steps, node];
      for (const edge of outEdges) {
        stack.push({ nodeId: edge.target, steps: newSteps, pathLabels: current.pathLabels, visited: nextVisited });
      }
    } else if (node.node_type === "CONDITION") {
      const condLabel = getConditionLabel(node);
      for (const edge of outEdges) {
        const isSuccess = edge.source_handle === "success" || edge.edge_type === "success";
        const outcomeLabel = `${condLabel}: ${isSuccess ? "Yes" : "No"}`;
        stack.push({
          nodeId: edge.target,
          steps: current.steps,
          pathLabels: [...current.pathLabels, outcomeLabel],
          visited: nextVisited,
        });
      }
    } else {
      for (const edge of outEdges) {
        stack.push({ nodeId: edge.target, steps: current.steps, pathLabels: current.pathLabels, visited: nextVisited });
      }
    }
  }

  if (branches.length === 0) {
    const fallback = drip.nodes.filter((n) => n.node_type === "ACTION").sort((a, b) => a.position.y - b.position.y);
    if (fallback.length > 0) {
      branches.push({ id: "fallback", label: "All Steps", steps: fallback });
    }
  }

  return branches;
};

/** Badge variant for channel-based color coding (matches ActionNode in node graph). */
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

const ChannelIcon = ({ channel }: { channel?: string }) => {
  if (!channel) return null;
  const channelUpper = channel.toUpperCase();
  switch (channelUpper) {
    case "EMAIL":
      return <img src={IconMail} alt="Email" className={Styles.sequenceStepsGridStepChannelIcon} />;
    case "LINKEDIN":
      return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.sequenceStepsGridStepChannelIcon} />;
    case "CALL":
      return <img src={IconPhone} alt="Phone" className={Styles.sequenceStepsGridStepChannelIcon} />;
    case "WHATSAPP":
      return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.sequenceStepsGridStepChannelIcon} />;
    default:
      return null;
  }
};

const CHANNEL_LABELS: Record<string, string> = {
  EMAIL: "Email",
  LINKEDIN: "LinkedIn",
  CALL: "Call",
  WHATSAPP: "WhatsApp",
};

const SequenceStepsGrid = ({ companyId, playId }: SequenceStepsGridProps) => {
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);

  const { data: drips = [], isLoading: isDripsLoading } = useFetchTemplateDripQuery(
    { companyId },
    { skip: !companyId }
  );

  const { data: dripMappings = [], isLoading: isMappingsLoading } = useGetPlayTemplateDripMappingsQuery(
    { companyId },
    { skip: !companyId }
  );

  const { data: dripTemplates = [] } = useFetchDripTemplateQuery({ companyId }, { skip: !companyId });

  const matchedDrip = useMemo(() => {
    if (!playId || dripMappings.length === 0 || drips.length === 0) return null;
    const mapping = dripMappings.find((m) => m.play?.id === playId);
    if (!mapping?.drip_id) return null;
    const drip = drips.find((d) => d.id === mapping.drip_id);
    if (!drip) return null;
    return { drip, displayName: mapping.drip_name ?? drip.name };
  }, [playId, dripMappings, drips]);

  const branches = useMemo(() => {
    if (!matchedDrip) return [];
    return extractBranches(matchedDrip.drip);
  }, [matchedDrip]);

  const activeBranch = useMemo(() => {
    if (branches.length === 0) return null;
    return branches.find((b) => b.id === selectedBranchId) ?? branches[0];
  }, [branches, selectedBranchId]);

  const getTemplateTitleForNode = useMemo(() => {
    return (node: ApiNode): string => {
      const dataTitle =
        node.data &&
        typeof node.data === "object" &&
        typeof (node.data as { template_title?: string }).template_title === "string"
          ? (node.data as { template_title: string }).template_title
          : null;
      if (dataTitle) return dataTitle;
      const templateId = node.template_config?.template_id;
      if (templateId && dripTemplates.length > 0) {
        const t = dripTemplates.find((d) => d.id === templateId);
        if (t?.title) return t.title;
      }
      return node.label || node.step_type || "Action";
    };
  }, [dripTemplates]);

  const isLoading = isDripsLoading || isMappingsLoading;
  const showBranchSelector = branches.length > 1;

  const handleBranchChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedBranchId(e.target.value);
  };

  if (isLoading) {
    return (
      <div className={Styles.sequenceStepsGrid}>
        <p className={Styles.sequenceStepsGridEmpty}>Loading sequence steps…</p>
      </div>
    );
  }

  if (!matchedDrip || !activeBranch) {
    return (
      <div className={Styles.sequenceStepsGrid}>
        <p className={Styles.sequenceStepsGridEmpty}>No sequence assigned to this play.</p>
      </div>
    );
  }

  return (
    <div className={Styles.sequenceStepsGrid}>
      <div className={Styles.sequenceStepsGridSequence}>
        <h3 className={Styles.sequenceStepsGridTitle}>{matchedDrip.displayName}</h3>

        {showBranchSelector && (
          <div className={Styles.sequenceStepsGridBranchSelector}>
            <GitBranch size={16} className={Styles.sequenceStepsGridBranchIcon} />
            <label className={Styles.sequenceStepsGridBranchLabel} htmlFor="seq-branch-select">
              Branch
            </label>
            <div className={Styles.sequenceStepsGridBranchDropdownWrap}>
              <select
                id="seq-branch-select"
                className={Styles.sequenceStepsGridBranchDropdown}
                value={activeBranch.id}
                onChange={handleBranchChange}
              >
                {branches.map((branch, idx) => (
                  <option key={branch.id} value={branch.id}>
                    Path {String.fromCharCode(65 + idx)}: {branch.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className={Styles.sequenceStepsGridTimeline}>
          {activeBranch.steps.map((node, index) => {
            const isLast = index === activeBranch.steps.length - 1;
            const channelLabel = CHANNEL_LABELS[node.channel] ?? node.channel;
            const templateName = getTemplateTitleForNode(node);
            const badgeVariant = getStepTypeBadgeVariant(node.step_type);

            return (
              <div key={node.id} className={Styles.sequenceStepsGridStep}>
                {!isLast && <div className={Styles.sequenceStepsGridStepBorder} />}
                <div className={Styles.sequenceStepsGridStepIconCircle} data-badge={badgeVariant}>
                  <ChannelIcon channel={node.channel} />
                </div>
                <div className={Styles.sequenceStepsGridStepContent}>
                  <div className={Styles.sequenceStepsGridStepHeader}>
                    <span className={Styles.sequenceStepsGridStepNumber}>Step {index + 1}</span>
                    <div className={Styles.sequenceStepsGridStepChannel} data-badge={badgeVariant}>
                      {channelLabel}
                    </div>
                  </div>
                  <p className={Styles.sequenceStepsGridStepTitle}>{templateName}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SequenceStepsGrid;
