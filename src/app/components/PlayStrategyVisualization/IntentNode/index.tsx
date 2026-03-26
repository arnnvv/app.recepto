import { forwardRef } from "react";
import Styles from "./index.module.scss";

interface Parameter {
  label: string;
  value: string;
}

interface IntentNodeProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  parameters?: Parameter[];
  variant?: "input" | "intent" | "filter" | "output";
  className?: string;
  showDescription?: boolean;
  iconBackgroundColor?: string;
  thinkingSteps?: string[];
}

export const IntentNode = forwardRef<HTMLDivElement, IntentNodeProps>(
  (
    {
      icon,
      title,
      description,
      parameters,
      variant = "intent",
      className,
      showDescription = true,
      iconBackgroundColor,
      thinkingSteps,
    },
    ref
  ) => {
    const visibleThinkingSteps = thinkingSteps?.filter(Boolean).slice(0, 3) ?? [];

    return (
      <div
        ref={ref}
        className={[
          Styles.intentNode,
          Styles.tooltipWrapper,
          variant === "input" && Styles.intentNodeInput,
          variant === "intent" && Styles.intentNodeIntent,
          variant === "filter" && Styles.intentNodeFilter,
          variant === "output" && Styles.intentNodeOutput,
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        data-tooltip={description}
      >
        <div className={Styles.intentNodeContent}>
          <div
            className={[
              Styles.intentNodeIcon,
              variant === "input" && Styles.intentNodeIconInput,
              variant === "intent" && Styles.intentNodeIconIntent,
              variant === "filter" && Styles.intentNodeIconFilter,
              variant === "output" && Styles.intentNodeIconOutput,
            ]
              .filter(Boolean)
              .join(" ")}
            style={iconBackgroundColor ? { backgroundColor: iconBackgroundColor } : undefined}
          >
            {icon}
          </div>
          <div className={Styles.intentNodeText}>
            <h3 className={Styles.intentNodeTitle}>{title}</h3>
            {showDescription && description && <p className={Styles.intentNodeDescription}>{description}</p>}
            {visibleThinkingSteps.length > 0 && (
              <div className={Styles.intentNodeThinking}>
                {visibleThinkingSteps.map((step, index) => (
                  <span key={`${index}-${step}`} className={Styles.intentNodeThinkingChip}>
                    {step}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        {parameters && parameters.length > 0 && (
          <div className={Styles.intentNodeParameters}>
            {parameters.map((param, index) => (
              <div key={index} className={Styles.intentNodeParameter}>
                <span className={Styles.intentNodeParameterLabel}>{param.label}</span>
                <span
                  className={[
                    Styles.intentNodeParameterValue,
                    variant === "input" && Styles.intentNodeParameterValueInput,
                    variant === "intent" && Styles.intentNodeParameterValueIntent,
                    variant === "filter" && Styles.intentNodeParameterValueFilter,
                    variant === "output" && Styles.intentNodeParameterValueOutput,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                >
                  {param.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);

IntentNode.displayName = "IntentNode";
