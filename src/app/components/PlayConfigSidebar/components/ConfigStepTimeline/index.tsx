import { Fragment } from "react";
import Styles from "./index.module.scss";

export type ConfigStepTimelineProps = {
  configStep: 0 | 1 | 2;
  onStepChange: (step: 0 | 1 | 2) => void;
};

const STEPS = [
  { step: 0 as const, label: "Configuration" },
  { step: 1 as const, label: "Target Market" },
  { step: 2 as const, label: "Data & Pipeline" },
] as const;

const ConfigStepTimeline: React.FC<ConfigStepTimelineProps> = ({ configStep, onStepChange }) => {
  const rootClassName = Styles.configStepTimeline;

  return (
    <div className={rootClassName}>
      {STEPS.map((item, index) => {
        const itemClassName = [
          Styles.configStepTimelineItem,
          configStep === item.step && Styles.configStepTimelineItemActive,
          configStep > item.step && Styles.configStepTimelineItemCompleted,
        ]
          .filter(Boolean)
          .join(" ");

        const connectorClassName = [
          Styles.configStepTimelineConnector,
          configStep > item.step && Styles.configStepTimelineConnectorCompleted,
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <Fragment key={item.step}>
            <div
              className={itemClassName}
              onClick={() => onStepChange(item.step)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onStepChange(item.step);
                }
              }}
            >
              <div className={Styles.configStepTimelineItemCircle}>
                <span>{item.step + 1}</span>
              </div>
              <span className={Styles.configStepTimelineItemLabel}>{item.label}</span>
            </div>
            {index < 2 && <div className={connectorClassName} />}
          </Fragment>
        );
      })}
    </div>
  );
};

export default ConfigStepTimeline;
