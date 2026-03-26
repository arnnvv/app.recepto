import React from "react";
import { Check } from "lucide-react";
import Styles from "./StepIndicator.module.scss";

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
  steps: {
    title: string;
    description: string;
  }[];
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, totalSteps, steps }) => {
  return (
    <div className={Styles.stepIndicator}>
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isCompleted = stepNumber < currentStep;
        const isCurrent = stepNumber === currentStep;
        const isUpcoming = stepNumber > currentStep;

        return (
          <div key={stepNumber} className={Styles.step}>
            {/* Step Circle */}
            <div className={Styles.stepCircleContainer}>
              {isCompleted ? (
                <div className={Styles.stepCircleCompleted}>
                  <Check size={16} strokeWidth={3} />
                </div>
              ) : (
                <div
                  className={`${Styles.stepCircle} ${isCurrent ? Styles.stepCircleCurrent : Styles.stepCircleUpcoming}`}
                >
                  <span className={Styles.stepNumber}>{stepNumber}</span>
                </div>
              )}

              {/* Connecting Line */}
              {stepNumber < totalSteps && (
                <div className={Styles.connectingLine}>
                  <div
                    className={`${Styles.connectingLineFill} ${
                      isCompleted
                        ? Styles.connectingLineCompleted
                        : isCurrent
                          ? Styles.connectingLinePartial
                          : Styles.connectingLineUpcoming
                    }`}
                  />
                </div>
              )}
            </div>

            {/* Step Content */}
            <div className={Styles.stepContent}>
              <h3 className={`${Styles.stepTitle} ${isUpcoming ? Styles.stepTitleUpcoming : ""}`}>{step.title}</h3>
              <p className={`${Styles.stepDescription} ${isUpcoming ? Styles.stepDescriptionUpcoming : ""}`}>
                {step.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StepIndicator;
