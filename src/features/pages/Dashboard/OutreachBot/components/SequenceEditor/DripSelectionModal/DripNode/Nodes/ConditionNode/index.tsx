import { Position, type NodeProps, type Node } from "@xyflow/react";
import { BaseNode, BaseNodeHeader, BaseNodeHeaderTitle } from "../BaseNode";
import { BaseHandle } from "../../Handler";
import Styles from "./index.module.scss";
import IconMail from "@/app/assets/images/template_module/maillogo.svg";
import IconLinkedIn from "@/app/assets/images/template_module/linkedinlogo.svg";
import IconPhone from "@/app/assets/images/template_module/phonelogo.svg";
import IconWhatsApp from "@/app/assets/images/template_module/whatsapplogo.svg";
import { Edit2 } from "lucide-react";

interface ConditionNodeData {
  label?: string;
  channel?: string;
  editInfo?: {
    type: "added" | "removed" | "modified" | null;
    changes: string[];
  };
  [key: string]: unknown;
}

type ConditionNodeType = Node<ConditionNodeData>;

const getChannelIcon = (channel?: string) => {
  if (!channel) return null;

  const channelUpper = channel.toUpperCase();
  switch (channelUpper) {
    case "EMAIL":
      return <img src={IconMail} alt="Email" className={Styles.conditionNodeChannelIcon} />;
    case "LINKEDIN":
      return <img src={IconLinkedIn} alt="LinkedIn" className={Styles.conditionNodeChannelIcon} />;
    case "CALL":
      return <img src={IconPhone} alt="Phone" className={Styles.conditionNodeChannelIcon} />;
    case "WHATSAPP":
      return <img src={IconWhatsApp} alt="WhatsApp" className={Styles.conditionNodeChannelIcon} />;
    default:
      return null;
  }
};

export default function ConditionNode({ data }: NodeProps<ConditionNodeType>) {
  const channel = typeof data?.channel === "string" ? data.channel : undefined;
  const channelIcon = getChannelIcon(channel);
  const revealDelayMs = typeof data?.revealDelayMs === "number" ? data.revealDelayMs : undefined;

  return (
    <BaseNode className={Styles.conditionNode} revealDelayMs={revealDelayMs}>
      <BaseHandle type="target" position={Position.Top} />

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

      <BaseNodeHeader>
        <div className={Styles.conditionNodeIconGroup}>
          {channelIcon && <div className={Styles.conditionNodeChannelIconWrapper}>{channelIcon}</div>}
        </div>
        <BaseNodeHeaderTitle className={Styles.conditionNodeTitle}>
          {String(data?.label || "Condition")}
        </BaseNodeHeaderTitle>
      </BaseNodeHeader>

      <div className={Styles.conditionNodeHandles}>
        <BaseHandle type="source" position={Position.Bottom} id="success" />
        <BaseHandle type="source" position={Position.Bottom} id="failure" />
      </div>
    </BaseNode>
  );
}
