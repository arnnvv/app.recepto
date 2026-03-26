import Styles from "./index.module.scss";
import { ManualTask } from "@app/types";
import StarIcon from "@assets/icons/new/star-sprinkle.svg";

const AutomatedStep = ({ task }: { task: ManualTask }) => {
  return (
    <div className={Styles.automatedStep}>
      <div className={Styles.automatedStepContent}>
        <h2 className={Styles.automatedStepTitle}>Step {task.sequence}</h2>
        <div className={Styles.automatedStepStats}>
          {/* <div className={Styles.automatedStepStatsBadge}>
            <img src={CheckIcon} alt="Done" className={Styles.automatedStepStatsBadgeIcon} />
            <span className={Styles.automatedStepStatsBadgeText}>{task.counts?.completed || 0} done</span>
          </div>
          <div className={Styles.automatedStepStatsBadge}>
            <img src={skipIcon} alt="Skipped" className={Styles.automatedStepStatsBadgeIcon} />
            <span className={Styles.automatedStepStatsBadgeText}>{task.counts?.skipped || 0} Skipped</span>
          </div> */}
          <div className={Styles.automatedStepAutomated}>
            <img src={StarIcon} alt="Automated" className={Styles.automatedStepAutomatedIcon} />
            <span className={Styles.automatedStepAutomatedText}>Automated</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AutomatedStep;
