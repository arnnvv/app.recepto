import React from "react";
import Styles from "./index.module.scss";

interface SequenceStepsProps {
  stepsCompleted: number;
  stepsTotal: number;
  sequenceStep?: number;
}

const SequenceSteps: React.FC<SequenceStepsProps> = ({ stepsCompleted, stepsTotal, sequenceStep }) => {
  let displayText: string;

  if (stepsCompleted !== undefined && stepsTotal !== undefined) {
    displayText = `Step ${stepsCompleted} of ${stepsTotal}`;
  } else if (typeof sequenceStep === "number") {
    displayText = `Step ${sequenceStep}`;
  } else {
    displayText = "Sequence in progress";
  }

  return <span className={Styles.sequenceSteps}>{displayText}</span>;
};

export default SequenceSteps;
