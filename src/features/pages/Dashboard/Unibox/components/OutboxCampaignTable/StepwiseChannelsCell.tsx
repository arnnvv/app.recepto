import Styles from "./index.module.scss";
import { OutboxChannelStep } from "@app/services/api/backend/outreach";
import { Icon } from "@iconify/react";

interface StepwiseChannelsCellProps {
  steps: OutboxChannelStep[];
}

const channelIconMap: Record<string, string> = {
  email: "lucide:mail",
  linkedin: "mdi:linkedin",
  whatsapp: "mdi:whatsapp",
  phone: "lucide:phone",
};

const StepwiseChannelsCell = ({ steps }: StepwiseChannelsCellProps) => {
  if (!steps || steps.length === 0) {
    return <span className={Styles.metricValue}>—</span>;
  }

  return (
    <div className={Styles.stepwiseChannels}>
      {steps.map((step, index) => {
        const typeInitial = step.type?.[0]?.toUpperCase() ?? "?";

        return (
          <div key={`${step.channel}-${index}`} className={Styles.stepCompact}>
            <span className={Styles.stepIconWrapper}>
              <span className={Styles.stepIcon}>
                <Icon icon={channelIconMap[step.channel] ?? "lucide:workflow"} width={16} height={16} />
              </span>
              <span
                className={`${Styles.stepInitialBadge} ${
                  step.type === "automated" ? Styles.stepInitialAutomated : Styles.stepInitialManual
                }`}
              >
                {typeInitial}
              </span>
            </span>
            {index < steps.length - 1 && <span className={Styles.stepConnector} />}
          </div>
        );
      })}
    </div>
  );
};

export default StepwiseChannelsCell;
