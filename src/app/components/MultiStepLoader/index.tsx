import React, { useState, useEffect, useRef } from "react";
import { CheckCircle, Clock, Loader2 } from "lucide-react";
import Styles from "./index.module.scss";

export interface Step {
  text: string; // Display text for the step
  afterText?: string; // Text to show after step completion
  async?: boolean; // If true, waits for external trigger to proceed
  duration?: number; // Duration in ms before proceeding (default: 2000)
  action?: () => void; // Function to execute when step is active
}

interface MultiStepLoaderProps {
  steps: Step[];
  loading: boolean;
  preventClose?: boolean;
  onStateChange?: (state: number) => void;
  onComplete?: () => void;
  onClose?: () => void;
}

const MultiStepLoader: React.FC<MultiStepLoaderProps> = ({
  steps,
  loading,
  preventClose = false,
  onStateChange,
  onComplete,
  onClose,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  const timeoutsRef = useRef<NodeJS.Timeout[]>([]);
  const currentStepRef = useRef(currentStep);

  // Update ref when currentStep changes
  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  // Clear all timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  // Handle step progression
  useEffect(() => {
    if (!loading || currentStep >= steps.length) {
      return;
    }

    const step = steps[currentStep];
    setIsProcessing(true);

    // Execute step action if provided
    if (step.action) {
      step.action();
    }

    // Handle async steps
    if (step.async) {
      // For async steps, we wait for external state change
      // The step will be marked complete when the async condition is met
      return;
    }

    // Handle timed steps
    const duration = step.duration || 2000;

    const timeout = setTimeout(() => {
      // Mark current step as completed
      setCompletedSteps((prev) => new Set([...prev, currentStep]));

      // Move to next step
      if (currentStep < steps.length - 1) {
        const nextStep = currentStep + 1;
        setCurrentStep(nextStep);
        onStateChange?.(nextStep);
      } else {
        // All steps completed
        setIsProcessing(false);
        onComplete?.();
      }
    }, duration);

    timeoutsRef.current.push(timeout);

    return () => {
      clearTimeout(timeout);
      timeoutsRef.current = timeoutsRef.current.filter((t) => t !== timeout);
    };
  }, [loading, currentStep, steps.length]);

  // Handle async step completion
  useEffect(() => {
    if (!loading || currentStep >= steps.length) {
      return;
    }

    const step = steps[currentStep];
    if (step.async && !step.async) {
      // Async condition is now false, step is complete
      setCompletedSteps((prev) => new Set([...prev, currentStep]));

      if (currentStep < steps.length - 1) {
        setCurrentStep((prev) => prev + 1);
        onStateChange?.(currentStep + 1);
      } else {
        setIsProcessing(false);
        onComplete?.();
      }
    }
  }, [loading, currentStep, steps.length]);

  // Reset when loading changes
  useEffect(() => {
    if (!loading) {
      setCurrentStep(0);
      setCompletedSteps(new Set());
      setIsProcessing(false);
      timeoutsRef.current.forEach(clearTimeout);
      timeoutsRef.current = [];
    }
  }, [loading]);

  const getStepStatus = (stepIndex: number): "pending" | "active" | "completed" => {
    if (completedSteps.has(stepIndex)) {
      return "completed";
    }
    if (stepIndex === currentStep) {
      return "active";
    }
    return "pending";
  };

  const handleClose = () => {
    if (!preventClose && onClose) {
      onClose();
    }
  };

  if (!loading) {
    return null;
  }

  return (
    <div className={Styles.multiStepLoader}>
      <div className={Styles.multiStepLoaderContent}>
        {steps.map((step, index) => {
          const status = getStepStatus(index);
          const isActive = status === "active";
          const isCompleted = status === "completed";

          return (
            <div
              key={index}
              className={`${Styles.multiStepLoaderStep} ${
                isActive ? Styles.multiStepLoaderStepActive : ""
              } ${isCompleted ? Styles.multiStepLoaderStepCompleted : ""}`}
            >
              <div className={Styles.multiStepLoaderStepIcon}>
                {isCompleted ? (
                  <CheckCircle size={20} className={Styles.multiStepLoaderStepIconCompleted} />
                ) : isActive ? (
                  <Loader2 size={20} className={Styles.multiStepLoaderStepIconActive} />
                ) : (
                  <Clock size={20} className={Styles.multiStepLoaderStepIconPending} />
                )}
              </div>

              <div className={Styles.multiStepLoaderStepContent}>
                <div className={Styles.multiStepLoaderStepText}>
                  {isCompleted && step.afterText ? step.afterText : step.text}
                </div>

                {isActive && step.async && (
                  <div className={Styles.multiStepLoaderStepAsync}>Waiting for external trigger...</div>
                )}
              </div>

              {index < steps.length - 1 && (
                <div
                  className={`${Styles.multiStepLoaderStepConnector} ${
                    isCompleted ? Styles.multiStepLoaderStepConnectorCompleted : ""
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {!preventClose && onClose && (
        <button className={Styles.multiStepLoaderCloseButton} onClick={handleClose} disabled={isProcessing}>
          Close
        </button>
      )}
    </div>
  );
};

export default MultiStepLoader;
